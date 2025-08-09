import { FastifyBaseLogger } from "fastify";
import { mkdir } from "fs/promises";
import os from "os";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { env } from "../env.js";
import { CredentialsOptions, SessionDetails } from "../modules/sessions/sessions.schema.js";
import { BrowserLauncherOptions } from "../types/index.js";
import { IProxyServer, ProxyServer } from "../utils/proxy.js";
import { getBaseUrl, getUrl } from "../utils/url.js";
import { CDPService } from "./cdp/cdp.service.js";
import { CookieData } from "./context/types.js";
import { FileService } from "./file.service.js";
import { SeleniumService } from "./selenium.service.js";
import { TimezoneFetcher } from "./timezone-fetcher.service.js";
import { steel_sessions_started_total } from "../telemetry/prometheus.js";
import { deepMerge } from "../utils/context.js";
import { redisClient } from "./redis.service.js";
import { CryptoService } from "./crypto.service.js";

// As per user feedback
interface ComplianceContext {
    country: 'RW';
    requiresAttestation: boolean;
}

interface SessionExtra {
    deviceProfile?: {
      userAgent: string;
      fingerprint: string;
      salt: string; // The salt used for key derivation
      userContext?: ComplianceContext;
    };
    // other extra fields
}

// Session data stored in Redis (in encrypted form)
type StoredSession = Omit<SessionDetails, 'completion' | 'complete' | 'proxyServer'>;

const SESSION_TTL = 1800; // 30 minutes

export class SessionService {
  private logger: FastifyBaseLogger;
  private cdpService: CDPService;
  private seleniumService: SeleniumService;
  private cryptoService: CryptoService;
  private fileService: FileService;
  private timezoneFetcher: TimezoneFetcher;
  public proxyFactory: (proxyUrl: string) => Promise<IProxyServer> | IProxyServer = (proxyUrl) => new ProxyServer(proxyUrl);

  constructor(config: {
    cdpService: CDPService;
    seleniumService: SeleniumService;
    fileService: FileService;
    logger: FastifyBaseLogger;
  }) {
    this.cdpService = config.cdpService;
    this.seleniumService = config.seleniumService;
    this.fileService = config.fileService;
    this.logger = config.logger;
    this.cryptoService = new CryptoService();
    this.timezoneFetcher = new TimezoneFetcher(config.logger);
  }

  public async startSession(options: {
    sessionId?: string;
    proxyUrl?: string;
    userAgent?: string;
    sessionContext?: {
      cookies?: CookieData[];
      localStorage?: Record<string, Record<string, any>>;
    };
    isSelenium?: boolean;
    logSinkUrl?: string;
    blockAds?: boolean;
    extensions?: string[];
    timezone?: string;
    dimensions?: { width: number; height: number };
    extra?: SessionExtra;
    credentials?: CredentialsOptions;
    skipFingerprintInjection?: boolean;
    userPreferences?: Record<string, any>;
  }): Promise<SessionDetails> {
    steel_sessions_started_total.inc();
    const {
      sessionId: requestedSessionId,
      proxyUrl,
      userAgent,
      sessionContext,
      extensions,
      logSinkUrl,
      dimensions,
      isSelenium,
      blockAds,
      extra,
      credentials,
      skipFingerprintInjection,
      userPreferences,
    } = options;

    const sessionId = requestedSessionId || uuidv4();

    if (!extra?.deviceProfile?.salt) {
        throw new Error("Device profile salt is required to start a session.");
    }
    const deviceProfileSalt = extra.deviceProfile.salt;

    // The rest of the browser launching logic remains, but it operates on a local session object
    // rather than a class-level `this.activeSession`.

    const sessionInfo: StoredSession = {
        id: sessionId,
        status: 'live',
        proxy: proxyUrl,
        solveCaptcha: false,
        dimensions: dimensions || { width: 1920, height: 1080 },
        isSelenium: !!isSelenium,
        createdAt: new Date().toISOString(),
        duration: 0,
        eventCount: 0,
        timeout: 0,
        creditsUsed: 0,
        proxyTxBytes: 0,
        proxyRxBytes: 0,
        // These URLs are for client-side reference
        websocketUrl: getBaseUrl("ws"),
        debugUrl: getUrl(`v1/sessions/${sessionId}/debug`),
        debuggerUrl: getUrl("v1/devtools/inspector.html"),
        sessionViewerUrl: getBaseUrl(),
        userAgent: userAgent || this.cdpService.getUserAgent() || "",
    };

    await this.updateSession(sessionId, deviceProfileSalt, sessionInfo);

    const userDataDir = path.join(os.tmpdir(), sessionId);
    await mkdir(userDataDir, { recursive: true });

    let proxyServer: IProxyServer | undefined;
    if (proxyUrl) {
      proxyServer = await this.proxyFactory(proxyUrl);
      await proxyServer.listen();
    }

    const timezonePromise = options.timezone
      ? Promise.resolve(options.timezone)
      : proxyUrl
      ? this.timezoneFetcher.getTimezone(proxyUrl, env.DEFAULT_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone)
      : Promise.resolve(env.DEFAULT_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone);

    const browserLauncherOptions: BrowserLauncherOptions = {
      options: { headless: env.CHROME_HEADLESS, proxyUrl: proxyServer?.url },
      sessionContext,
      userAgent,
      blockAds,
      extensions: extensions || [],
      logSinkUrl,
      timezone: timezonePromise,
      dimensions: sessionInfo.dimensions,
      userDataDir,
      userPreferences: deepMerge({ plugins: { always_open_pdf_externally: true, plugins_disabled: ["Chrome PDF Viewer"] } }, userPreferences || {}),
      extra: extra as Record<string, Record<string, string>> | undefined, // Cast needed for compatibility
      credentials,
      skipFingerprintInjection,
    };

    if (isSelenium) {
        await this.cdpService.shutdown();
        await this.seleniumService.launch(browserLauncherOptions);
    } else {
        await this.cdpService.startNewSession(browserLauncherOptions);
    }

    return sessionInfo as SessionDetails;
  }

  public async endSession(sessionId: string, deviceProfileSalt: string): Promise<StoredSession> {
    const session = await this.getSession(sessionId, deviceProfileSalt);
    if (!session) {
        throw new Error(`Session with ID ${sessionId} not found.`);
    }

    session.status = "released";
    session.duration = new Date().getTime() - new Date(session.createdAt).getTime();

    if (session.isSelenium) {
      this.seleniumService.close();
      await this.cdpService.launch();
    } else {
      await this.cdpService.endSession();
    }

    await this.updateSession(sessionId, deviceProfileSalt, session);
    return session;
  }

  public async getSession(sessionId: string, deviceProfileSalt: string): Promise<StoredSession | null> {
    const redisKey = `steel:session:${sessionId}`;
    const encryptedData = await redisClient.get(redisKey);

    if (!encryptedData) {
      return null;
    }

    const payload = JSON.parse(encryptedData);
    const decryptedData = await this.cryptoService.decrypt(payload, deviceProfileSalt);

    return JSON.parse(decryptedData) as StoredSession;
  }

  private async updateSession(sessionId: string, deviceProfileSalt: string, sessionData: StoredSession): Promise<void> {
    const redisKey = `steel:session:${sessionId}`;
    const encryptedPayload = await this.cryptoService.encrypt(JSON.stringify(sessionData), deviceProfileSalt);

    await redisClient.set(redisKey, JSON.stringify(encryptedPayload), 'EX', SESSION_TTL);

    // Post-set TTL verification
    const ttl = await redisClient.ttl(redisKey);
    if (ttl <= 0) {
        this.logger.error(`Failed to set TTL for session ${sessionId}.`);
        // You might want to add a retry or a cleanup mechanism here.
        throw new Error('Redis TTL not set');
    }
  }

  public getCryptoService(): CryptoService {
    return this.cryptoService;
  }
}

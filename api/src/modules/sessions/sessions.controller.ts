import { CDPService } from "../../services/cdp/cdp.service.js";
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getErrors } from "../../utils/errors.js";
import { CreateSessionRequest, SessionDetails, SessionStreamRequest } from "./sessions.schema.js";
import { getUrl, getBaseUrl } from "../../utils/url.js";
import { SessionService } from "../../services/session.service.js";

// Helper to extract session identifiers from a request
function getSessionIdentifiers(request: FastifyRequest): { sessionId: string; deviceProfileSalt: string } {
    const { sessionId } = request.params as { sessionId: string };
    // In a real app, the salt might come from a secure, httpOnly cookie or a custom header
    // For now, we'll assume it's passed in a custom header for simplicity.
    const deviceProfileSalt = request.headers['x-device-profile-salt'] as string;

    if (!sessionId || !deviceProfileSalt) {
        throw new Error("Session ID and Device Profile Salt must be provided.");
    }

    return { sessionId, deviceProfileSalt };
}

export const handleLaunchBrowserSession = async (
  server: FastifyInstance,
  request: CreateSessionRequest,
  reply: FastifyReply,
) => {
  try {
    const sessionDetails = await server.sessionService.startSession(request.body);
    return reply.send(sessionDetails);
  } catch (e: unknown) {
    const error = getErrors(e);
    server.log.error(`Failed launching browser session: ${error}`, e);
    return reply.code(500).send({ success: false, message: error });
  }
};

export const handleExitBrowserSession = async (
  server: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  try {
    const { sessionId, deviceProfileSalt } = getSessionIdentifiers(request);
    const sessionDetails = await server.sessionService.endSession(sessionId, deviceProfileSalt);
    reply.send({ success: true, ...sessionDetails });
  } catch (e: unknown) {
    const error = getErrors(e);
    server.log.error(`Failed to end session: ${error}`, e);
    return reply.code(500).send({ success: false, message: error });
  }
};

export const handleGetBrowserContext = async (
  browserService: CDPService,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  const context = await browserService.getBrowserState();
  return reply.send(context);
};

export const handleGetSessionDetails = async (
  server: FastifyInstance,
  request: FastifyRequest<{ Params: { sessionId: string } }>,
  reply: FastifyReply,
) => {
    try {
        const { sessionId, deviceProfileSalt } = getSessionIdentifiers(request);
        const session = await server.sessionService.getSession(sessionId, deviceProfileSalt);

        if (!session) {
            return reply.code(404).send({ message: "Session not found or has expired." });
        }
        return reply.send(session);
    } catch (e: unknown) {
        const error = getErrors(e);
        server.log.error(`Failed to get session details: ${error}`, e);
        return reply.code(500).send({ success: false, message: error });
    }
};

export const handleGetSessions = async (
  server: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  // TODO: This endpoint is deprecated as there's no longer a single "active" session
  // and listing all sessions from Redis is not performant.
  // A new implementation would require a different approach, e.g., querying a secondary index.
  return reply.send([]);
};

export const handleGetSessionStream = async (
    server: FastifyInstance,
    request: SessionStreamRequest & FastifyRequest<{ Params: { sessionId: string } }>,
    reply: FastifyReply,
) => {
    try {
        const { sessionId, deviceProfileSalt } = getSessionIdentifiers(request);
        const session = await server.sessionService.getSession(sessionId, deviceProfileSalt);
        if (!session) {
            return reply.code(404).send({ message: "Session not found." });
        }

        const { showControls, theme, interactive, pageId, pageIndex } = request.query;
        const singlePageMode = !!(pageId || pageIndex);
        let wsUrl = getUrl(`v1/sessions/${sessionId}/cast`, "ws");
        // Add query params to wsUrl

        return reply.view("live-session-streamer.ejs", {
            wsUrl,
            showControls,
            theme,
            interactive,
            dimensions: session.dimensions,
            singlePageMode,
        });
    } catch (e: unknown) {
        const error = getErrors(e);
        server.log.error(`Failed to get session stream: ${error}`, e);
        return reply.code(500).send({ success: false, message: error });
    }
};

export const handleGetSessionLiveDetails = async (
    server: FastifyInstance,
    request: FastifyRequest<{ Params: { sessionId: string } }>,
    reply: FastifyReply,
) => {
    try {
        const { sessionId, deviceProfileSalt } = getSessionIdentifiers(request);
        const session = await server.sessionService.getSession(sessionId, deviceProfileSalt);
        if (!session) {
            return reply.code(404).send({ message: "Session not found." });
        }

        const pages = await server.cdpService.getAllPages();
        const pagesInfo = (await Promise.all(pages.map(async (page) => {
            try {
                const pageId = page.target()._targetId;
                const title = await page.title();
                return { id: pageId, url: page.url(), title, favicon: null }; // Favicon logic removed for brevity
            } catch { return null; }
        }))).filter(Boolean);

        const browserVersion = await server.cdpService.getBrowserState();
        const browserState = {
            status: session.status,
            userAgent: session.userAgent,
            browserVersion,
            initialDimensions: session.dimensions,
            pageCount: pagesInfo.length,
        };

        return reply.send({
            pages: pagesInfo,
            browserState,
            websocketUrl: session.websocketUrl,
            sessionViewerUrl: session.sessionViewerUrl,
            sessionViewerFullscreenUrl: `${session.sessionViewerUrl}?showControls=false`,
        });
    } catch (e: unknown) {
        const error = getErrors(e);
        server.log.error(`Error getting session state: ${error}`, e);
        return reply.code(500).send({ message: "Failed to get session state", error });
    }
};

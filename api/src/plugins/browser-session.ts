import { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { CDPService } from "../services/cdp/cdp.service.js";
import { SessionService } from "../services/session.service.js";

const browserSessionPlugin: FastifyPluginAsync = async (fastify, _options) => {
  const cdpService = new CDPService({}, fastify.log);
  fastify.decorate("cdpService", cdpService);

  const sessionService = new SessionService({
    cdpService: fastify.cdpService,
    seleniumService: fastify.seleniumService,
    fileService: fastify.fileService,
    logger: fastify.log,
  });
  fastify.decorate("sessionService", sessionService);
};

export default fp(browserSessionPlugin, "5.x");

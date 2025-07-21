import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { $ref } from "../../plugins/schemas.js";
import cdpSchemas from "./cdp.schemas.js";
import { CDPService } from "../../services/cdp/cdp.service.js";

async function routes(server: FastifyInstance) {
  server.get(
    "/devtools/inspector.html",
    {
      schema: {
        operationId: "getDevtoolsUrl",
        description: "Get the URL for the DevTools inspector",
        tags: ["CDP"],
        summary: "Get the URL for the DevTools inspector",
        querystring: $ref("GetDevtoolsUrlSchema"),
      },
    },
    async (
      request: FastifyRequest<{ Querystring: z.infer<typeof cdpSchemas.GetDevtoolsUrlSchema> }>,
      reply: FastifyReply,
    ) => {
      return reply.redirect(
        `${server.cdpService.getDebuggerUrl()}?ws=${server.cdpService
          .getDebuggerWsUrl(request.query.pageId)
          .replace("ws:", "")}`,
      );
    },
  );

  server.post(
    "/wcag/validate",
    {
      schema: {
        operationId: "validateWcag",
        description: "Validate a URL against WCAG standards",
        tags: ["CDP"],
        summary: "Validate a URL against WCAG standards",
        body: $ref("ValidateWcagSchema"),
      },
    },
    async (
      request: FastifyRequest<{ Body: z.infer<typeof cdpSchemas.ValidateWcagSchema> }>,
      reply: FastifyReply,
    ) => {
      const { url } = request.body;
      const results = await (server.cdpService as any).validateWCAG(url);
      return reply.send(results);
    },
  );
}

export default routes;

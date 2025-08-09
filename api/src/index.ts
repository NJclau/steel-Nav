import fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifySensible from "@fastify/sensible";
import steelBrowserPlugin from "./steel-browser-plugin.js";
import { loggingConfig } from "./config.js";
import { MB } from "./utils/size.js";

const HOST = process.env.HOST ?? "0.0.0.0";
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

export const server = fastify({
  logger: loggingConfig[process.env.NODE_ENV ?? "development"] ?? true,
  trustProxy: true,
  bodyLimit: 100 * MB,
  disableRequestLogging: true,
});

import { prometheusRegistry } from "./telemetry/prometheus.js";

const setupServer = async () => {
  server.get("/metrics", async (_req, reply) => {
    reply.header("Content-Type", prometheusRegistry.contentType);
    return prometheusRegistry.metrics();
  });

  await server.register(fastifySensible);
  await server.register(fastifyCors, { origin: true });
  await server.register(steelBrowserPlugin, {
    fileStorage: {
      maxSizePerSession: 100 * MB,
    },
  });
};

const startServer = async () => {
  try {
    await setupServer();
    await server.listen({ port: PORT, host: HOST });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

startServer();
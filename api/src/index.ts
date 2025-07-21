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

export const setupServer = async () => {
  await server.register(fastifySensible);
  await server.register(fastifyCors, { origin: true });
  await server.register(steelBrowserPlugin, {
    fileStorage: {
      maxSizePerSession: 100 * MB,
    }
  });
};

if (import.meta.url.startsWith('file:')) { // (A)
  const modulePath = new URL(import.meta.url).pathname;
  if (process.argv[1] === modulePath) { // (B)
    setupServer().then(() => {
      server.listen({ port: PORT, host: HOST }, (err, address) => {
        if (err) {
          console.error(err);
          process.exit(1);
        }
        console.log(`Server listening at ${address}`);
      });
    });
  }
}
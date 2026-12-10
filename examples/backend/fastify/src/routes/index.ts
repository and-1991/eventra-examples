import { FastifyInstance } from "fastify";
import { trackFeature } from "../services/tracker.js";
import { trackPatterns } from "../services/patterns.js";

export default async function routes(app: FastifyInstance) {
  app.get("/", async () => {
    try {
      trackFeature("fastify_home", {
        userId: "fastify_user"
      });
    } catch {}
    trackPatterns();

    return { message: "OK" };
  });

  app.get("/health", async () => {
    return { status: "ok" };
  });
}

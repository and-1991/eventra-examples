import Fastify from "fastify";
import trackerPlugin from "./plugins/tracker.plugin.js";
import trackingPlugin from "./plugins/tracking.plugin.js";
import routes from "./routes/index.js";
import { tracker } from "./services/tracker.js";

export async function buildApp() {
  const app = Fastify({
    logger: true
  });

  await app.register(trackerPlugin);

  await app.register(trackingPlugin);

  await app.register(routes);

  app.addHook("onClose", async () => {
    app.log.info("Shutting down Fastify...");
    // flush() resolves with what the API accepted and what is still queued (sdk 2.3.0); it never rejects.
    const { delivered, pending } = await tracker.flush();
    app.log.info({ delivered, pending }, "Eventra flushed");
  });

  return app;
}

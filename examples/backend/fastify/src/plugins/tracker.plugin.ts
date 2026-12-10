import fp from "fastify-plugin";
import { tracker } from "../services/tracker.js";

export default fp(async (app) => {
  app.decorate("tracker", tracker);
  // setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
  tracker.setDefaultProperties({ example: "fastify", runtime: `node ${process.version}` });

  app.log.info("Tracker initialized");
}, {
  name: "tracker"
});

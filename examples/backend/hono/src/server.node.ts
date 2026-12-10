import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { tracker } from "../services/tracker";

// setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
tracker.setDefaultProperties({ example: "hono", runtime: `node ${process.version}` });

const app = createApp();

serve({
  fetch: app.fetch,
  port: Number(process.env.PORT) || 3000
});

console.log("Hono (Node) running on http://localhost:3000");

import { Hono } from "hono";
import { trackFeature } from "../services/tracker";
import { trackPatterns } from "../services/patterns";

const app = new Hono();

app.get("/", (c) => {
  trackFeature("hono_home");
  trackPatterns();
  return c.text("OK");
});

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

export default app;

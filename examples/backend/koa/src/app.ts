import Koa, { type Context, type Next } from "koa";
import Router from "@koa/router";
import { tracker, trackFeature } from "./tracker";

// Koa state typed per app: the user id a real auth middleware would set.
type State = { userId: string };

export function createApp() {
  const app = new Koa<State>();
  const router = new Router<State>();

  // Middleware: one event per request, sent after the downstream handlers ran.
  app.use(async (ctx: Context, next: Next) => {
    ctx.state.userId = ctx.get("x-user-id") || "koa_user";
    await next();
    trackFeature("koa_request", ctx.state.userId, { path: ctx.path, status: ctx.status });
  });

  router.get("/", (ctx) => {
    trackFeature("koa_home", ctx.state.userId);
    ctx.body = "OK";
  });

  // withUser(): a tracker bound to one user, the server form the docs show.
  router.post("/export", (ctx) => {
    tracker.withUser(ctx.state.userId).track("koa_export_clicked", { properties: { format: "csv" } });
    ctx.body = { ok: true };
  });

  // ctx.throw() goes through Koa's error handling; the error event is sent from app.on("error").
  router.get("/fail", (ctx) => {
    ctx.throw(500, "boom");
  });

  app.on("error", (err: Error, ctx?: Context) => {
    trackFeature("koa_error", ctx?.state.userId ?? "koa_user", { message: err.message });
  });

  app.use(router.routes()).use(router.allowedMethods());
  return app;
}

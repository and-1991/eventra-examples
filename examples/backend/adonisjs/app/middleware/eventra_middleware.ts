import type { HttpContext } from "@adonisjs/core/http";
import type { NextFn } from "@adonisjs/core/types/http";
import { tracker } from "#services/tracker";

// Router middleware: one event per matched request, after the handler ran.
// ctx.request.request is Node's IncomingMessage; withRequest() reads the eventra_aid cookie from it.
export default class EventraMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    await next();
    tracker.withRequest(ctx.request.request, ctx.request.header("x-user-id") ?? "adonis_user").track("adonis_request", {
      properties: { route: ctx.route?.pattern, status: ctx.response.getStatus() },
    });
  }
}

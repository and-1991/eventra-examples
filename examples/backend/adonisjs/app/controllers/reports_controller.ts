import type { HttpContext } from "@adonisjs/core/http";
import emitter from "@adonisjs/core/services/emitter";
import { tracker } from "#services/tracker";

export default class ReportsController {
  async export({ request }: HttpContext) {
    const format = request.input("format", "csv");
    tracker.withRequest(request.request, "adonis_user").track("adonis_export_clicked", { properties: { format } });
    // Hand off to the emitter; the listener in start/events.ts sends its own event.
    await emitter.emit("report:exported", { userId: "adonis_user", format });
    return { ok: true };
  }
}

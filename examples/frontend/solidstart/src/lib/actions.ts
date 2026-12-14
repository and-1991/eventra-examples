import { action } from "@solidjs/router";
import { getRequestEvent } from "solid-js/web";
import { tracker } from "./tracker";

// A server function ("use server"): runs only on the server. withRequest() reads the browser's eventra_aid
// cookie from the incoming Request, so this event and the browser's events share one visitor.
export const exportReport = action(async (form: FormData) => {
  "use server";
  const request = getRequestEvent()?.request;
  const server = request ? tracker.withRequest(request, "solid_user") : tracker.withUser("solid_user");
  server.track("solidstart_server_export", { properties: { format: String(form.get("format")) } });
  await tracker.flush();
  return { ok: true };
}, "exportReport");

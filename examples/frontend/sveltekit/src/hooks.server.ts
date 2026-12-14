import type { Handle } from "@sveltejs/kit";
import { tracker } from "$lib/tracker";

// One event per server request. withRequest() reads the browser's eventra_aid cookie.
export const handle: Handle = async ({ event, resolve }) => {
  event.locals.userId = event.cookies.get("uid") ?? "sveltekit_user";
  const response = await resolve(event);
  tracker.withRequest(event.request, event.locals.userId).track("sveltekit_server_request", {
    properties: { route: event.route.id, status: response.status },
  });
  return response;
};

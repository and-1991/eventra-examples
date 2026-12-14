import type { Actions, PageServerLoad } from "./$types";
import { tracker } from "$lib/tracker";

export const load: PageServerLoad = async ({ request, locals }) => {
  tracker.withRequest(request, locals.userId).track("sveltekit_load_view");
  return { at: new Date().toISOString() };
};

// Form action: works without JavaScript (progressive enhancement), so the event is sent on the server.
export const actions: Actions = {
  export: async ({ request, locals }) => {
    const form = await request.formData();
    tracker.withRequest(request, locals.userId).track("sveltekit_action_export", {
      properties: { format: String(form.get("format")) },
    });
    await tracker.flush();
    return { exported: true };
  },
};

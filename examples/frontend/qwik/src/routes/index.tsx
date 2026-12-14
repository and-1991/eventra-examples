import { $, component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { routeAction$, routeLoader$, server$, Form } from "@builder.io/qwik-city";
import { tracker, trackFeature } from "../lib/tracker";

// routeLoader$: server, on every page request. withRequest() reads the eventra_aid cookie the browser set.
export const useVisit = routeLoader$(async ({ request }) => {
  tracker.withRequest(request, "qwik_user").track("qwik_loader_view");
  await tracker.flush();
  return { at: new Date().toISOString() };
});

// routeAction$: the form POST below, on the server.
export const useExport = routeAction$(async (data, { request }) => {
  tracker.withRequest(request, "qwik_user").track("qwik_action_export", { properties: { format: String(data.format) } });
  await tracker.flush();
  return { ok: true };
});

// server$: an RPC the browser calls; runs on the server.
const pingServer = server$(async function () {
  tracker.withRequest(this.request, "qwik_user").track("qwik_server_rpc");
  await tracker.flush();
});

const QWIK_DYNAMIC_ATTR = "qwik_dynamic_attr_click";

export default component$(() => {
  const visit = useVisit();
  const exported = useExport();
  const count = useSignal(0);

  // useVisibleTask$: browser only, when the component becomes visible.
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    trackFeature("qwik_page_view");
  });

  // Sends the value of an `event="..."` attribute; the CLI reads the attribute statically.
  const onAttributeClick = $((e: MouseEvent) => {
    const name = (e.target as HTMLElement).closest("[event]")?.getAttribute("event");
    if (name) trackFeature(name);
  });

  return (
    <main style={{ padding: "40px" }} onClick$={onAttributeClick}>
      <h1>Qwik Eventra</h1>
      <p>Loaded at {visit.value.at}</p>
      <button
        onClick$={() => {
          count.value++;
          trackFeature("qwik_signal_click", { count: count.value });
        }}
      >
        Clicked {count.value} times
      </button>
      <button onClick$={() => pingServer()}>Call server$</button>
      <Form action={exported}>
        <input type="hidden" name="format" value="csv" />
        <button type="submit">Export (routeAction$)</button>
      </Form>
      <button event="qwik_attr_click">JSX event attribute</button>
      <button event={QWIK_DYNAMIC_ATTR}>Dynamic JSX event attribute</button>
    </main>
  );
});

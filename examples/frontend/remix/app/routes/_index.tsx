import { useEffect } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import { serverTracker } from "../lib/tracker.server";
import { trackClient } from "../lib/tracker.client";

// loader: runs on the server for every page load. withRequest() reads the browser's eventra_aid cookie
// from the Fetch Request, so this server event and the browser's events share one visitor.
export async function loader({ request }: LoaderFunctionArgs) {
  serverTracker.withRequest(request, "remix_user").track("remix_loader_view");
  await serverTracker.flush();
  return { greeting: "Hello from the loader" };
}

// action: the form POST below. Server-side, so the event is counted even with JavaScript turned off.
export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  serverTracker.withRequest(request, "remix_user").track("remix_action_export", {
    properties: { format: String(form.get("format")) },
  });
  await serverTracker.flush();
  return { exported: true };
}

const REMIX_DYNAMIC_ATTR = "remix_dynamic_attr_click";

export default function Index() {
  const { greeting } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();

  // Effects run only in the browser.
  useEffect(() => {
    trackClient("remix_page_view");
  }, []);

  return (
    <main style={{ padding: 40 }}>
      <h1>Remix Eventra</h1>
      <p>{greeting}</p>
      <button onClick={() => trackClient("remix_client_click")}>Client click</button>
      <Form method="post">
        <input type="hidden" name="format" value="csv" />
        <button type="submit" event="remix_attr_click">Export (server action)</button>
      </Form>
      <button event={REMIX_DYNAMIC_ATTR}>Dynamic JSX event attribute</button>
      {result?.exported && <p>Exported.</p>}
    </main>
  );
}

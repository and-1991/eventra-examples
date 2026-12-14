import { tracker } from "./tracker.ts";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(options: { port: number }, handler: (req: Request) => Response | Promise<Response>): unknown;
  addSignalListener(signal: "SIGINT", handler: () => void): void;
  exit(code: number): never;
};

Deno.serve({ port: Number(Deno.env.get("PORT") ?? 3000) }, (req) => {
  const { pathname } = new URL(req.url);
  if (pathname === "/export" && req.method === "POST") {
    // withRequest() reads the browser's eventra_aid cookie from the Fetch Request.
    tracker.withRequest(req, req.headers.get("x-user-id") ?? "deno_user").track("deno_export_clicked");
    return Response.json({ ok: true });
  }
  tracker.withRequest(req, "deno_user").track("deno_request", { properties: { path: pathname } });
  return new Response("OK");
});

Deno.addSignalListener("SIGINT", async () => {
  const { delivered, pending } = await tracker.flush();
  console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
  Deno.exit(0);
});

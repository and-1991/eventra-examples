import { tracker } from "./tracker";

// Bun.serve: a long-running server, so the SDK's batch timer sends on its own.
const server = Bun.serve({
  port: Number(Bun.env.PORT ?? 3000),
  routes: {
    // withRequest() reads the browser's eventra_aid cookie from the Fetch Request, so the visitor is the same one.
    "/": (req) => {
      tracker.withRequest(req, "bun_user").track("bun_request");
      return new Response("OK");
    },
    "/export": {
      POST: (req) => {
        tracker.withRequest(req, req.headers.get("x-user-id") ?? "bun_user").track("bun_export_clicked");
        return Response.json({ ok: true });
      },
    },
  },
  fetch() {
    tracker.track("bun_not_found", { userId: "bun_user" });
    return new Response("Not found", { status: 404 });
  },
});

console.log(`Bun running on ${server.url}`);

process.once("SIGINT", async () => {
  await server.stop();
  const { delivered, pending } = await tracker.flush();
  console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
  process.exit(0);
});

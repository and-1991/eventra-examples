import { createApp } from "./app";
import { tracker } from "./tracker";

tracker.setDefaultProperties({ example: "koa", runtime: `node ${process.version}` });

const port = Number(process.env.PORT ?? 3000);
const server = createApp().listen(port, () => console.log(`Koa running on http://localhost:${port}`));

// Send what is queued before the process exits on Ctrl+C or a container stop.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    server.close();
    const { delivered, pending } = await tracker.flush();
    console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
    process.exit(0);
  });
}

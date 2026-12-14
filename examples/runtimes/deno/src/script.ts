// A one-off Deno script: track, then flush before it ends.
import { tracker } from "./tracker.ts";

tracker.track("deno_script_ran", { userId: "deno_user" });
const { delivered, pending } = await tracker.flush();
console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);

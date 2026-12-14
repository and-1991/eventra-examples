// A one-off Bun script (a cron job, a CLI): track, then flush before the script ends.
import { tracker } from "./tracker";

tracker.track("bun_script_ran", { userId: "bun_user", properties: { argv: Bun.argv.length } });
const { delivered, pending } = await tracker.flush();
console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);

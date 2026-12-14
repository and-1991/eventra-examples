// Calls the function the way Netlify does, without the Netlify CLI.
import track from "../netlify/functions/track";
import nightly from "../netlify/functions/nightly";

const context = { cookies: { get: () => "user_42" }, geo: { country: { code: "DE" } } } as any;
const res = await track(new Request("http://localhost/api/track", { method: "POST" }), context);
console.log("track ->", res.status, await res.json());
await nightly();
console.log("nightly -> done");

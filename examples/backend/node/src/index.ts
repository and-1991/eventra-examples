import { tracker, trackFeature } from "./tracker";
import { trackPatterns } from "./patterns";

async function main() {
  // setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
  tracker.setDefaultProperties({ example: "node", runtime: `node ${process.version}` });
  await trackFeature("node_started");
  trackPatterns();
  console.log("Node app running");
  // A script that ends sends what is queued itself; flush() says how it went (sdk 2.3.0, never rejects).
  const { delivered, pending } = await tracker.flush();
  console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
}

void main();

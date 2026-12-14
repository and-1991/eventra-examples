// Two bundles: the main process (Node, CommonJS) and the renderer (a browser window).
import { build } from "esbuild";

await build({ entryPoints: ["src/main.ts"], outfile: "dist/main.cjs", bundle: true, platform: "node", format: "cjs", external: ["electron"] });
await build({ entryPoints: ["src/preload.ts"], outfile: "dist/preload.cjs", bundle: true, platform: "node", format: "cjs", external: ["electron"] });
await build({ entryPoints: ["src/renderer.ts"], outfile: "dist/renderer.js", bundle: true, platform: "browser", format: "esm" });

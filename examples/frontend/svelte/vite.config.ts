import { defineConfig } from "vite";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  // vitePreprocess: TypeScript syntax (types, casts) inside <script lang="ts">
  plugins: [svelte({ preprocess: vitePreprocess() })],
  server: {
    port: 3000,
  },
});

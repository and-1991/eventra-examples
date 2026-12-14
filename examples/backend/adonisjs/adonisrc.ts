import { defineConfig } from "@adonisjs/core/app";

export default defineConfig({
  commands: [() => import("@adonisjs/core/commands")],
  providers: [
    () => import("@adonisjs/core/providers/app_provider"),
    // Binds the Eventra tracker in the IoC container and flushes it when the app terminates.
    () => import("#providers/eventra_provider"),
  ],
  preloads: [() => import("#start/routes"), () => import("#start/kernel"), () => import("#start/events")],
});

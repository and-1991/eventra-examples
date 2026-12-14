import env from "#start/env";
import { defineConfig } from "@adonisjs/core/logger";

const loggerConfig = defineConfig({
  default: "app",
  loggers: {
    app: { enabled: true, name: "adonisjs-eventra", level: env.get("LOG_LEVEL") },
  },
});

export default loggerConfig;

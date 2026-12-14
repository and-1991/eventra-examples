import { Env } from "@adonisjs/core/env";

// Defaults so the example runs with no .env file; a real app keeps these in .env.
process.env.NODE_ENV ??= "development";
process.env.PORT ??= "3000";
process.env.HOST ??= "localhost";
process.env.LOG_LEVEL ??= "info";
process.env.APP_KEY ??= "eventra-example-app-key-not-secret";

export default await Env.create(new URL("../", import.meta.url), {
  NODE_ENV: Env.schema.enum(["development", "production", "test"] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: "host" }),
  LOG_LEVEL: Env.schema.string(),
  APP_KEY: Env.schema.string(),
  EVENTRA_API_KEY: Env.schema.string.optional(),
  EVENTRA_ENABLED: Env.schema.string.optional(),
});

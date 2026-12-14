import type { Config } from "@netlify/functions";
import { tracker } from "./tracker";

// Scheduled Function: no response to hold back, so flush is simply awaited.
export default async () => {
  tracker.track("netlify_scheduled_run", { userId: "netlify_cron" });
  await tracker.flush();
};

export const config: Config = { schedule: "@daily" };

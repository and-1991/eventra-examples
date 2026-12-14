import emitter from "@adonisjs/core/services/emitter";
import { tracker } from "#services/tracker";

declare module "@adonisjs/core/types" {
  interface EventsList {
    "report:exported": { userId: string; format: string };
  }
}

// An AdonisJS event listener: the name is written here, so the CLI reads it.
emitter.on("report:exported", ({ userId, format }) => {
  tracker.withUser(userId).track("adonis_report_exported_event", { properties: { format } });
});

import type { ApplicationService } from "@adonisjs/core/types";
import type { Eventra } from "@eventra_dev/eventra-sdk";

declare module "@adonisjs/core/types" {
  interface ContainerBindings {
    eventra: Eventra;
  }
}

// An AdonisJS service provider: makes the tracker available as `await app.container.make("eventra")`
// and sends what is queued when the app terminates (SIGTERM, SIGINT, `node ace` commands ending).
export default class EventraProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton("eventra", async () => {
      const { tracker } = await import("#services/tracker");
      return tracker;
    });
  }

  async shutdown() {
    const tracker = await this.app.container.make("eventra");
    const { delivered, pending } = await tracker.flush();
    console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
  }
}

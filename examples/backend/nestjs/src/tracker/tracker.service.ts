import { Injectable, OnApplicationShutdown, OnModuleInit } from "@nestjs/common";
import { Eventra } from "@eventra_dev/eventra-sdk";

@Injectable()
export class TrackerService implements OnModuleInit, OnApplicationShutdown {
  // One tracker for the app: Nest makes one TrackerService. PatternsService casts it to a typed tracker.
  readonly tracker = new Eventra({
    apiKey: process.env.EVENTRA_API_KEY ?? "test", // mock key for the local mock server — set EVENTRA_API_KEY
    // Optional: override the default API endpoint (useful for local development or self-hosted servers)
    endpoint: "http://localhost:4000/track",
    // eventra-sdk 2.3.0: EVENTRA_ENABLED=false makes a tracker that sends and keeps nothing (tests, local runs).
    enabled: process.env.EVENTRA_ENABLED !== "false",
    // Added to every event; a property of the event itself with the same name wins.
    defaultProperties: { example: "nestjs" },
  });

  onModuleInit() {
    // setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
    this.tracker.setDefaultProperties({ example: "nestjs", runtime: `node ${process.version}` });
  }

  // Called on SIGTERM / SIGINT with app.enableShutdownHooks() (main.ts). flush() resolves with what the API
  // accepted and what is still queued (sdk 2.3.0); it never rejects.
  async onApplicationShutdown() {
    const { delivered, pending } = await this.tracker.flush();
    console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
  }

  track(name: string, data: Record<string, unknown> = {}) {
    try {
      this.tracker.track(name, {
        userId: "nestjs_user",
        properties: data
      })
    } catch {}
  }
}

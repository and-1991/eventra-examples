import { Controller, Get } from "@nestjs/common";
import { TrackerService } from "./tracker/tracker.service";
import { PatternsService } from "./tracker/patterns.service";

@Controller()
export class AppController {
  constructor(
    private tracker: TrackerService,
    private patterns: PatternsService,
  ) {}

  @Get()
  getHello() {
    this.tracker.track("nestjs_home");
    this.patterns.trackPatterns();
    return "OK";
  }

  @Get("/health")
  health() {
    return { status: "ok" };
  }
}

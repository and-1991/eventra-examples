import { Module } from "@nestjs/common";
import { TrackerService } from "./tracker.service";
import { TrackingInterceptor } from "./tracking.interceptor";
import { PatternsService } from "./patterns.service";

@Module({
  providers: [TrackerService, TrackingInterceptor, PatternsService],
  exports: [TrackerService, TrackingInterceptor, PatternsService],
})
export class TrackerModule {}

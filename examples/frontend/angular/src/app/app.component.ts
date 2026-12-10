import { Component, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { trackAngularClick, trackAngularPageView, tracker } from "./events";
import {
  listenForAnalyticsAttributes,
  makeCapture,
  reportAny,
  reportMetric,
  sendArgs,
  sendFirst,
  typed,
  useAnalytics,
  type Capture,
} from "./patterns";
import * as PatternNames from "./pattern-names";
import { TrackedButtonComponent } from "./tracked-button.component";
import { AliasedComponent } from "./aliased.component";

const DYNAMIC_CLICK_EVENT = "angular_dynamic_field_click";

// cli 2.7.12: a constant inside a namespace (a plain string; an object inside one is not read, FINDINGS #23).
namespace PatternEvents {
  export const NAMESPACE = "angular_namespace_const";
}

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, TrackedButtonComponent, AliasedComponent],
  templateUrl: "./app.component.html",
})
export class AppComponent {
  readonly dynamicClickEvent = DYNAMIC_CLICK_EVENT;
  readonly showConditional = true;
  readonly showLegacy = true;

  readonly items = [
    { label: "For item A", event: "angular_for_item_a_click" },
    { label: "For item B", event: "angular_for_item_b_click" },
  ];

  readonly legacyItems = ["angular_legacy_ngfor_click"];

  // cli-plugin-angular 1.3.9: read through attr.event="{{ interpolatedName }}" and attr.event="angular_{{ step }}_step".
  readonly interpolatedName = "angular_interpolated_attr";
  readonly step = "interpolated";

  readonly dynamicClickEventSignal = signal("angular_signal_click");

  get dynamicClickEventGetter(): string {
    return "angular_dynamic_getter_click";
  }

  constructor() {
    console.log("App mounted");
    trackAngularPageView();

    // cli 2.7.10: a tracking function behind a type cast
    const capture = makeCapture() as Capture;
    capture("angular_cast_tracker");
    // cli 2.7.10: the tracker handed to a function that writes the name
    reportMetric(capture, 3);
    // cli 2.7.11: a member of a call result with a declared result type
    const analytics = useAnalytics();
    analytics.trackEvent("angular_hook_member");

    // cli 2.7.12: array pattern, rest index, namespace constant, `import * as`, a tracker through `any`
    sendFirst(["angular_array_param", { via: "array pattern" }]);
    sendArgs("angular_args_index");
    tracker.track(PatternEvents.NAMESPACE);
    tracker.track(PatternNames.STAR);
    typed.track("angular_typed_event");
    const viaAny: any = reportAny;
    viaAny({ send: capture });

    // SDK 2.3.0: replaces the defaults from the constructor for every following event.
    tracker.setDefaultProperties({ example: "angular", appMounted: true });

    listenForAnalyticsAttributes();
  }

  handleClick() {
    console.log("clicked");
    trackAngularClick();
  }

  resolveClickEventFromMethod(): string {
    return "angular_unresolved_method_click";
  }
}

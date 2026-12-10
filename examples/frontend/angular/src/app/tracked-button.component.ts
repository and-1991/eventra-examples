import { Component, Input } from "@angular/core";
import { tracker } from "./events";

// An input of any name that reaches a tracking call: each parent template's literal is an event
// (cli 2.7.x inputs of any name, cli-plugin-angular).
@Component({
  selector: "app-tracked-button",
  standalone: true,
  template: `<button (click)="send()">{{ label }}</button>`,
})
export class TrackedButtonComponent {
  @Input() trackName = "";
  @Input() label = "Input of any name";

  send() {
    tracker.track(this.trackName);
  }
}

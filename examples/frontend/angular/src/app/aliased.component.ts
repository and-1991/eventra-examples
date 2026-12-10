import { Component as NgComponent } from "@angular/core";
import { tracker } from "./events";

// Component imported under another name: cli-plugin-angular 1.3.8 still recognises the decorator
// (componentDecoratorNames), so the template call below is read with the class.
@NgComponent({
  selector: "app-aliased",
  standalone: true,
  template: `<button (click)="send('angular_aliased_component')">Aliased Component import</button>`,
})
export class AliasedComponent {
  send(name: string) {
    tracker.track(name);
  }
}

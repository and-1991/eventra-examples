// Allow `event="..."` on any element for the Eventra CLI.
import "preact";
declare module "preact" {
  namespace JSX {
    interface HTMLAttributes<RefType extends EventTarget = EventTarget> {
      event?: string;
    }
  }
}

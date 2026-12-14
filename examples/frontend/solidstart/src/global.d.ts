/// <reference types="@solidjs/start/env" />
import "solid-js";
declare module "solid-js" {
  namespace JSX {
    interface HTMLAttributes<T> {
      event?: string;
    }
  }
}

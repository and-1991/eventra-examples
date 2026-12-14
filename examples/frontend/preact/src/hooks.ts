import { useEffect } from "preact/hooks";
import { trackFeature } from "./tracker";

// A Preact hook that sends once per mount. The name is written at each call, so the CLI reads it there.
export function useTrackOnMount(name: string) {
  useEffect(() => {
    trackFeature(name);
  }, [name]);
}

// Sends the value of an `event="..."` attribute on click. The CLI reads the attribute statically, as in React JSX;
// this listener is what makes the same attribute send at runtime.
export function installEventAttributeListener(root: HTMLElement) {
  root.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement).closest("[event]");
    const name = el?.getAttribute("event");
    if (name) trackFeature(name);
  });
}

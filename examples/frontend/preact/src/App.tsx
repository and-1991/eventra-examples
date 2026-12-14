import { signal } from "@preact/signals";
import { trackFeature } from "./tracker";
import { useTrackOnMount } from "./hooks";

const count = signal(0);
const PREACT_DYNAMIC_ATTR = "preact_dynamic_attr_click";

function Counter() {
  useTrackOnMount("preact_counter_mounted");
  return (
    <button
      onClick={() => {
        count.value++;
        trackFeature("preact_signal_increment", { count: count.value });
      }}
    >
      Clicked {count} times
    </button>
  );
}

export function App() {
  useTrackOnMount("preact_page_view");
  return (
    <main style={{ padding: 40 }}>
      <h1>Preact Eventra</h1>
      <Counter />
      {/* `class`, not `className`: Preact JSX. The CLI reads `event` the same way it does in React. */}
      <button class="primary" event="preact_attr_click">JSX event attribute</button>
      <button event={PREACT_DYNAMIC_ATTR}>Dynamic JSX event attribute</button>
    </main>
  );
}

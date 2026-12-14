import { createSignal, onMount } from "solid-js";
import { trackFeature } from "~/lib/tracker";
import { exportReport } from "~/lib/actions";

const SOLID_DYNAMIC_ATTR = "solidstart_dynamic_attr_click";

export default function Home() {
  const [count, setCount] = createSignal(0);

  // onMount runs only in the browser, never during SSR.
  onMount(() => trackFeature("solidstart_page_view"));

  // Sends the value of an `event="..."` attribute on click; the CLI reads the attribute statically.
  const onAttributeClick = (e: MouseEvent) => {
    const name = (e.target as HTMLElement).closest("[event]")?.getAttribute("event");
    if (name) trackFeature(name);
  };

  return (
    <main style={{ padding: "40px" }} onClick={onAttributeClick}>
      <h1>SolidStart Eventra</h1>
      <button
        onClick={() => {
          setCount(count() + 1);
          trackFeature("solidstart_signal_click", { count: count() });
        }}
      >
        Clicked {count()} times
      </button>
      <form action={exportReport} method="post">
        <input type="hidden" name="format" value="csv" />
        <button type="submit">Export (server function)</button>
      </form>
      <button event="solidstart_attr_click">JSX event attribute</button>
      <button event={SOLID_DYNAMIC_ATTR}>Dynamic JSX event attribute</button>
    </main>
  );
}

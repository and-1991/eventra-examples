<script lang="ts">
  // Event names written as a `data-analytics` attribute. eventra.json has the sink rule { "attribute": "data-analytics" },
  // so the CLI (2.7.12, cli-plugin-svelte 1.3.6) reads the literal and the bound value as event names.
  // The script has an import and a name no other component uses: in a component script with no import, TypeScript
  // treats the file as a global script, and a bound value can take the value of a same-named variable in another
  // such component and be lost with no message (FINDINGS #24).
  import { onMount } from "svelte";
  import { tracker } from "./tracker";

  const svelteAttributeBoundName = "svelte_attribute_bound";

  // One delegated listener sends the attribute of whatever was clicked.
  function onClick(e: MouseEvent) {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
    if (el?.dataset.analytics) tracker.track(el.dataset.analytics);
  }
  onMount(() => {
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  });
</script>

<section>
  <button data-analytics="svelte_attribute_click">Attribute (literal)</button>
  <button data-analytics={svelteAttributeBoundName}>Attribute (bound)</button>
</section>

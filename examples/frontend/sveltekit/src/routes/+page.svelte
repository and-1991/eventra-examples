<script lang="ts">
  import { onMount } from "svelte";
  import { enhance } from "$app/forms";
  import { trackFeature } from "$lib/tracker";
  import TrackedButton from "$lib/TrackedButton.svelte";

  let { data, form } = $props();
  let count = $state(0);
  const SVELTEKIT_DYNAMIC_ATTR = "sveltekit_dynamic_attr_click";

  // onMount runs only in the browser.
  onMount(() => trackFeature("sveltekit_page_view"));

  // Sends the value of an `event="..."` attribute; the plugin reads the attribute statically.
  function onAttributeClick(e: MouseEvent) {
    const name = (e.target as HTMLElement).closest("[event]")?.getAttribute("event");
    if (name) trackFeature(name);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<main style="padding: 40px" onclick={onAttributeClick}>
  <h1>SvelteKit Eventra</h1>
  <p>Loaded at {data.at}</p>

  <button onclick={() => { count++; trackFeature("sveltekit_rune_click", { count }); }}>
    Clicked {count} times
  </button>

  <form method="POST" action="?/export" use:enhance>
    <input type="hidden" name="format" value="csv" />
    <button type="submit">Export (form action)</button>
  </form>
  {#if form?.exported}<p>Exported.</p>{/if}

  <button event="sveltekit_attr_click">Template event attribute</button>
  <button event={SVELTEKIT_DYNAMIC_ATTR}>Dynamic event attribute</button>
  <TrackedButton event="sveltekit_component_prop_click" label="Component prop" />
</main>

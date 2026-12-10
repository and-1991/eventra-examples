<script lang="ts">
  import { onMount } from "svelte";
  import { trackSvelteClick, trackSveltePageView } from "./lib/events";
  import { trackFeature, tracker } from "./lib/tracker";
  import { makeCapture, reportMetric, useAnalytics, runNewPatterns, type Capture } from "./lib/patterns";
  import TrackedName from "./lib/TrackedName.svelte";
  import AttributeButtons from "./lib/AttributeButtons.svelte";

  // cli 2.7.10: a tracking function behind a type cast
  const capture = makeCapture() as Capture;
  // cli 2.7.11: a member of a call result with a declared result type
  const analytics = useAnalytics();

  onMount(() => {
    trackSveltePageView();
    capture("svelte_cast_tracker");
    // cli 2.7.10: the tracker handed to a function that writes the name
    reportMetric(capture, 3);
    analytics.trackEvent("svelte_hook_member");
    // SDK 2.3.0: replaces the default properties (pass the whole object).
    tracker.setDefaultProperties({ example: "svelte", mounted: true });
    // cli 2.7.12 forms and SDK 2.3.0 typed names
    runNewPatterns(capture);
  });

  function handleClick() {
    trackSvelteClick();
  }

  function handleDirectClick() {
    trackFeature("svelte_direct_click");
  }

  // --- cli-plugin-svelte template `event="..."` attribute coverage ---
  const dynamicResolvable = "svelte_dynamic_attr_resolved";
  const event = "svelte_shorthand_attr_click";
  const b = "y";
  let items = ["a", "b"];
  let asyncValue = Promise.resolve("done");

  function getRuntimeEventName() {
    return Math.random() > 2 ? "never" : "also_never";
  }
</script>

<main>
  <h1>Svelte Eventra</h1>
  <button on:click={handleClick}>
    Click me
  </button>
  <button on:click={handleDirectClick}>
    Direct-tracked click
  </button>
  <button on:click={() => trackFeature("svelte_inline_markup_click")}>
    Inline markup click
  </button>
  <TrackedName trackName="svelte_props_any_name" />
  <AttributeButtons />

  <!-- literal template attribute -->
  <button event="svelte_button_click">Attr click</button>

  <!-- dynamic, resolvable to a script-level const -->
  <button event={dynamicResolvable}>Dynamic attr click (resolvable)</button>

  <!-- dynamic, NOT resolvable to a literal (depends on a function call) -->
  <button event={getRuntimeEventName()}>Dynamic attr click (unresolvable)</button>

  <!-- {event} shorthand, sugar for event={event} -->
  <button {event}>Shorthand attr click</button>

  {#if items.length > 5}
    <button event="svelte_if_click">If branch</button>
  {:else if items.length > 0}
    <button event="svelte_elseif_click">Else-if branch</button>
  {:else}
    <button event="svelte_else_click">Else branch</button>
  {/if}

  {#each items as item}
    <button event="svelte_each_click">{item}</button>
  {/each}

  {#await asyncValue}
    <button event="svelte_await_pending_click">Pending</button>
  {:then value}
    <button event="svelte_await_then_click">{value}</button>
  {:catch error}
    <button event="svelte_await_catch_click">{error}</button>
  {/await}

  {#key items.length}
    <button event="svelte_key_click">Key block</button>
  {/key}

  <slot>
    <button event="svelte_slot_default_click">Slot default</button>
  </slot>

  <!-- edge cases -->
  <button event="">Empty literal event</button>
  <button event>Boolean-shorthand event (bare, no braces)</button>
  <button event="a-{b}">Interpolated event</button>
</main>

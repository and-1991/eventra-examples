<script lang="ts">
  import { trackFeature } from "./tracker";

  // A prop of any name that reaches a tracking call (cli 2.7.x props of any name, Svelte 4 `export let`;
  // in Svelte 5 the plugin reads `let { trackName } = $props()` the same way, plugin 1.3.5 README).
  export let trackName: string;
  export let label = "Prop of any name";
</script>

<button on:click={() => trackFeature(trackName)}>{label}</button>

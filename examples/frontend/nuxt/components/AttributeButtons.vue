<script setup lang="ts">
// Event names written as a `data-analytics` attribute. eventra.json has the sink rule { "attribute": "data-analytics" },
// so the CLI (2.7.12, cli-plugin-vue 1.3.8) reads the literal and the bound value as event names.
// The script has an import and a name no other component uses: in a component script with no import, TypeScript
// treats the file as a global script, and a bound value can take the value of a same-named variable in another
// such component and be lost with no message (FINDINGS #24).
import { onMounted, onBeforeUnmount } from "vue";
import { tracker } from "../utils/tracker";

const nuxtAttributeBoundName = "nuxt_attribute_bound";

// One delegated listener sends the attribute of whatever was clicked.
function onClick(e: MouseEvent) {
  const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-analytics]");
  if (el?.dataset.analytics) tracker.track(el.dataset.analytics);
}
onMounted(() => document.addEventListener("click", onClick));
onBeforeUnmount(() => document.removeEventListener("click", onClick));
</script>

<template>
  <section>
    <button data-analytics="nuxt_attribute_click">Attribute (literal)</button>
    <button :data-analytics="nuxtAttributeBoundName">Attribute (bound)</button>
  </section>
</template>

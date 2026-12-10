<script setup lang="ts">
import { onMounted } from "vue";
import { trackFeature, tracker } from "../utils/tracker";
// Imported explicitly (an explicit import of the same name wins). Since cli-plugin-vue 1.3.8 the components below
// used with no import (PatternsAutoButton, LazyPatternsAutoButton, patterns-auto-button) are followed as well.
import SectionView from "../components/SectionView.vue";
import { useCapture, useAnalytics, reportMetric, runNewPatterns, type Capture } from "../composables/patterns";

const DYNAMIC_FEATURE = "nuxt_dynamic_feature";

// Behind a type cast (read since 2.7.10).
const capture = useCapture() as Capture;
const analytics = useAnalytics();

onMounted(() => {
  console.log("DOM ready");
  trackFeature("nuxt_page_view");
  capture("nuxt_cast_tracker");
  reportMetric(capture, 5);
  analytics.trackEvent("nuxt_hook_member");
  // SDK 2.3.0: replaces the default properties (pass the whole object).
  tracker.setDefaultProperties({ example: "nuxt", mounted: true });
  runNewPatterns(capture);
});
</script>

<template>
  <main style="padding: 40px">
    <h1>Nuxt Eventra</h1>

    <TrackedButton event="nuxt_click">Click me</TrackedButton>
    <TrackedButton :event="DYNAMIC_FEATURE">Dynamic feature</TrackedButton>
    <SectionView view-name="nuxt_props_any_name">A prop of any name</SectionView>

    <!-- No import: Nuxt registers components/patterns/AutoButton.vue under these names. -->
    <PatternsAutoButton name="nuxt_auto_component">PascalCase</PatternsAutoButton>
    <LazyPatternsAutoButton name="nuxt_lazy_component">Lazy prefix</LazyPatternsAutoButton>
    <patterns-auto-button name="nuxt_kebab_component">kebab-case</patterns-auto-button>
    <AttributeButtons />
  </main>
</template>

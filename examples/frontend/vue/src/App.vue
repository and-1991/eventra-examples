<script setup lang="ts">
import { onMounted } from "vue";
import { trackFeature, tracker } from "./tracker";
import TrackedButton from "./components/TrackedButton.vue";
import DynamicEvents from "./fixtures/DynamicEvents.vue";
import StructuralEvents from "./fixtures/StructuralEvents.vue";
import ExternalBlocks from "./fixtures/ExternalBlocks.vue";
import MixedScript from "./fixtures/MixedScript.vue";
import SectionView from "./components/SectionView.vue";
import TsxSection from "./components/TsxSection.vue";
import AttributeButtons from "./components/AttributeButtons.vue";
import { useCapture, useAnalytics, reportMetric, runNewPatterns, type Capture } from "./patterns";

const SECONDARY_CLICK = "vue_secondary_click";

// Behind a type cast (read since 2.7.10).
const capture = useCapture() as Capture;
const analytics = useAnalytics();

onMounted(() => {
  console.log("DOM ready");
  trackFeature("vue_page_view");
  capture("vue_cast_tracker");
  reportMetric(capture, 5);
  analytics.trackEvent("vue_hook_member");
  // SDK 2.3.0: replaces the default properties (pass the whole object).
  tracker.setDefaultProperties({ example: "vue", mounted: true });
  runNewPatterns(capture);
});
</script>

<template>
  <main style="padding: 40px">
    <h1>Vue Eventra</h1>

    <TrackedButton event="vue_click">Click me</TrackedButton>
    <TrackedButton :event="SECONDARY_CLICK">Secondary action</TrackedButton>

    <SectionView view-name="vue_props_any_name">A prop of any name</SectionView>
    <TsxSection seen-as="vue_props_tsx_sfc">lang="tsx" component</TsxSection>
    <AttributeButtons />

    <section>
      <h2>cli-plugin-vue edge cases</h2>
      <DynamicEvents unresolved-event="vue_dynamic_unresolved_runtime" />
      <StructuralEvents />
      <ExternalBlocks />
      <MixedScript />
    </section>
  </main>
</template>

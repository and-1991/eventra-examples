<script setup lang="ts">
// A prop of any name (not `event`) that reaches a tracking call: every literal given to it is an event.
// cli-plugin-vue turns defineProps into the component's parameter (1.3.7 README), so the CLI follows the prop.
import { onMounted } from "vue";
import { trackFeature } from "../utils/tracker";

const props = defineProps<{ viewName: string }>();

onMounted(() => {
  trackFeature(props.viewName);
});
</script>

<template>
  <section><slot /></section>
</template>

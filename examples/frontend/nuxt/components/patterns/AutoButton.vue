<script setup lang="ts">
// Used with no import (Nuxt registers it as PatternsAutoButton). cli-plugin-vue 1.3.8 matches the tag to this file
// the way Nuxt names it (folders and file name in PascalCase, kebab-case, the Lazy prefix), so the CLI follows `name`.
import { onMounted } from "vue";
import { trackFeature } from "../../utils/tracker";

const props = defineProps<{ name: string }>();

onMounted(() => {
  trackFeature(props.name);
});
</script>

<template>
  <span><slot /></span>
</template>

<script setup lang="tsx">
// The same with lang="tsx": cli-plugin-vue reads the file as .vue.tsx (1.3.7 README).
import { onMounted } from "vue";
import { trackFeature } from "../tracker";

const props = defineProps<{ seenAs: string }>();

onMounted(() => {
  trackFeature(props.seenAs);
});
</script>

<template>
  <section><slot /></section>
</template>

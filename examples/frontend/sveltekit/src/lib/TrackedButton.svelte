<script lang="ts">
  let { event, label }: { event: string; label: string } = $props();
</script>

<button {event}>{label}</button>

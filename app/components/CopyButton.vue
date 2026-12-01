<script setup lang="ts">
const props = defineProps<{
  value: string;
  label?: string;
}>();

const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

async function copy(): Promise<void> {
  if (!props.value || !import.meta.client) return;
  try {
    await navigator.clipboard.writeText(props.value);
    copied.value = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 1500);
  } catch {
    copied.value = false;
  }
}

onUnmounted(() => {
  if (timer) clearTimeout(timer);
});
</script>

<template>
  <button
    type="button"
    class="copy-btn"
    :class="{ 'copy-btn_copied': copied }"
    :aria-label="label || 'Copy to clipboard'"
    @click.stop="copy"
  >
    {{ copied ? 'Copied' : 'Copy' }}
  </button>
</template>

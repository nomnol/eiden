<script setup lang="ts">
withDefaults(defineProps<{
  variant?: 'success' | 'error' | 'info' | 'warn' | 'neutral';
  label: string;
  dot?: boolean;
  pulse?: boolean;
}>(), {
  variant: 'neutral',
  dot: false,
  pulse: false
});
</script>

<template>
  <span
    class="status-badge"
    :class="[
      `status-badge_${variant}`,
      { 'status-badge_pulse': pulse }
    ]"
  >
    <span
      v-if="dot"
      class="status-badge__dot"
    />
    {{ label }}
  </span>
</template>

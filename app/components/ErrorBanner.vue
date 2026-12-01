<script setup lang="ts">
withDefaults(defineProps<{
  title?: string;
  message: string;
  retryable?: boolean;
}>(), {
  title: 'Unable to load blockchain data',
  retryable: true
});

const emit = defineEmits<{
  (e: 'retry'): void;
}>();
</script>

<template>
  <div
    class="error-banner"
    role="alert"
  >
    <div>
      <p class="error-banner__title">{{ title }}</p>
      <p class="error-banner__message">{{ message }}</p>
    </div>
    <Btn
      v-if="retryable"
      reset
      text="Retry"
      @click="emit('retry')"
    />
  </div>
</template>

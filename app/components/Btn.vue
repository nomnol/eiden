<script setup lang="ts">
import '~/assets/less/partials/btn.less';

withDefaults(defineProps<{
  className?: string;
  primary?: boolean;
  secondary?: boolean;
  reset?: boolean;
  text?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}>(), {
  className: '',
  primary: false,
  secondary: false,
  reset: false,
  text: '',
  type: 'button',
  disabled: false
});
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="btn"
    :class="[
      className,
      {
        btn_primary: primary,
        btn_secondary: secondary,
        btn_reset: reset
      }
    ]"
  >
    <slot>{{ text }}</slot>
  </button>
</template>

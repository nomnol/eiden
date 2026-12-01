<script setup lang="ts">
import '~/assets/less/partials/splash-screen.less';

const emit = defineEmits<{
  (e: 'removeSplashScreen'): void;
}>();

const onSplashClick = (): void => {
  emit('removeSplashScreen');
};
</script>

<template>
  <section
    class="splash-screen"
    role="button"
    tabindex="0"
    aria-label="Dismiss Eiden Block splash screen"
    @click.stop="onSplashClick"
    @keydown.enter.space.prevent="onSplashClick"
  >
    <div class="splash-screen__inner">
      <dfn class="splash-screen__definition">
        <span class="splash-screen__definition-highlight splash-screen__definition-highlight_top" />
        eiden block
        <span class="splash-screen__definition-highlight" />
      </dfn>
      <span class="splash-screen__skip">Click anywhere to enter</span>
    </div>
  </section>
</template>

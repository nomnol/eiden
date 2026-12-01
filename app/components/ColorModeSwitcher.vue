<script setup lang="ts">
import '~/assets/less/partials/color-mode-switcher.less';

const globalStore = useGlobalStore();
const { isDarkMode } = storeToRefs(globalStore);

const onSwitcherChange = (): void => {
  globalStore.toggleDarkMode();
};
</script>

<template>
  <div class="color-mode-switcher">
    <input
      type="checkbox"
      class="color-mode-switcher__checkbox"
      :class="{ 'color-mode-switcher__checkbox_dark': isDarkMode }"
      :checked="isDarkMode"
      :aria-label="isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'"
      :title="isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'"
      @change="onSwitcherChange"
    >
  </div>
</template>

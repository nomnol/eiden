<script setup lang="ts">
import '~/assets/less/themes.less';
import '~/assets/less/global.less';
import '~/assets/less/partials/app-container.less';
import '~/assets/less/partials/explorer.less';

const globalStore = useGlobalStore();
const { isDarkMode } = storeToRefs(globalStore);

useHead({
  htmlAttrs: {
    'data-theme': computed(() => (isDarkMode.value ? 'dark' : 'light'))
  }
});
</script>

<template>
  <div
    class="app-container"
    :data-theme="isDarkMode ? 'dark' : 'light'"
  >
    <NuxtLayout name="default">
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

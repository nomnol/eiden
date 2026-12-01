<script setup lang="ts">
const globalStore = useGlobalStore();
const { activeNetwork } = storeToRefs(globalStore);
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <NuxtLink
        :to="`/${activeNetwork}`"
        class="app-header__brand"
        aria-label="Eiden Block Home"
      >
        <span class="main-logo">eiden<ins class="main-logo__sec-word">block</ins></span>
      </NuxtLink>

      <div class="app-header__search">
        <SearchBar :network="activeNetwork" />
      </div>

      <NetworkSwitcher :network="activeNetwork" />

      <ColorModeSwitcher />
    </div>
  </header>
</template>

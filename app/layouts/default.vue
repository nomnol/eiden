<script setup lang="ts">
import { resolveChain } from '#shared/utils/chains';

const globalStore = useGlobalStore();
const { activeNetwork } = storeToRefs(globalStore);
const currentChain = computed(() => resolveChain(activeNetwork.value));
</script>

<template>
  <div class="app-shell">
    <AppHeader />
    <main class="app-shell__content">
      <slot />
    </main>
    <footer class="app-shell__footer">
      <div class="app-shell__footer-inner">
        <span>EIDEN BLOCK · Exploring {{ currentChain.name }} ({{ currentChain.nativeSymbol }})</span>
        <div class="app-shell__footer-links">
          <NuxtLink :to="`/${currentChain.slug}`">Live Feed</NuxtLink>
          <NuxtLink to="/about">About</NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import type { ChainSlug } from '#shared/types/explorer';

const props = defineProps<{
  network: ChainSlug;
}>();

const globalStore = useGlobalStore();
const { isSplashing } = storeToRefs(globalStore);

const networkRef = toRef(props, 'network');
watch(networkRef, (next) => {
  globalStore.setActiveNetwork(next);
}, { immediate: true });

const {
  chain,
  data: feed,
  pending,
  error,
  refresh,
  isLive,
  freshBlocks,
  freshTxs
} = useLiveFeed(networkRef);

const errorMessage = computed(() => {
  if (!error.value) return '';
  return error.value.statusMessage || error.value.message || 'Failed to fetch live feed.';
});

let splashTimer: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  globalStore.initSplashOnce();
  if (isSplashing.value) {
    splashTimer = setTimeout(() => {
      globalStore.dismissSplash();
    }, 2500);
  }
});

onUnmounted(() => {
  if (splashTimer) clearTimeout(splashTimer);
});

const onDismissSplash = throttle((): void => {
  if (splashTimer) clearTimeout(splashTimer);
  globalStore.dismissSplash();
}, 100);

useHead({
  title: computed(() => `EIDEN BLOCK · ${chain.value.name} Live Explorer`)
});
</script>

<template>
  <div>
    <SplashScreen
      v-if="isSplashing"
      @remove-splash-screen="onDismissSplash"
    />

    <ErrorBanner
      v-if="error"
      title="Feed sync error"
      :message="errorMessage"
      @retry="refresh()"
    />

    <ExplorerNetworkStatsBar
      :chain="chain"
      :feed="feed ?? null"
      :is-live="isLive"
      :pending="pending"
      @toggle-live="globalStore.toggleLive()"
      @refresh="refresh()"
    />

    <div class="feed-grid">
      <ExplorerBlocksList
        :network="network"
        :blocks="feed?.blocks ?? []"
        :fresh-blocks="freshBlocks"
        :pending="pending"
      />

      <ExplorerTransactionsList
        :network="network"
        :native-symbol="chain.nativeSymbol"
        :transactions="feed?.transactions ?? []"
        :fresh-txs="freshTxs"
        :pending="pending"
      />
    </div>
  </div>
</template>

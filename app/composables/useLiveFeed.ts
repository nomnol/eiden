import type { ChainSlug, FeedResponse } from '#shared/types/explorer';
import { resolveChain } from '#shared/utils/chains';

export function useLiveFeed(networkRef: Ref<ChainSlug>) {
  const globalStore = useGlobalStore();
  const { isLive } = storeToRefs(globalStore);

  const chain = computed(() => resolveChain(networkRef.value));
  const freshBlocks = ref<Set<number>>(new Set());
  const freshTxs = ref<Set<string>>(new Set());

  const { data, pending, error, refresh } = useFetch<FeedResponse>(
    () => `/api/${networkRef.value}/feed`,
    {
      key: computed(() => `feed-${networkRef.value}`),
      watch: [networkRef]
    }
  );

  let previousBlockNums = new Set<number>();
  let previousTxHashes = new Set<string>();
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  watch(networkRef, () => {
    previousBlockNums = new Set();
    previousTxHashes = new Set();
    freshBlocks.value = new Set();
    freshTxs.value = new Set();
  });

  watch(data, (next) => {
    if (!next) return;

    const incomingBlocks = new Set(next.blocks.map(b => b.number));
    const incomingTxs = new Set(next.transactions.map(t => t.hash));

    if (previousBlockNums.size > 0) {
      const addedBlocks = new Set<number>();
      for (const num of incomingBlocks) {
        if (!previousBlockNums.has(num)) addedBlocks.add(num);
      }

      const addedTxs = new Set<string>();
      for (const hash of incomingTxs) {
        if (!previousTxHashes.has(hash)) addedTxs.add(hash);
      }

      if (addedBlocks.size > 0 || addedTxs.size > 0) {
        freshBlocks.value = addedBlocks;
        freshTxs.value = addedTxs;
        if (flashTimer) clearTimeout(flashTimer);
        flashTimer = setTimeout(() => {
          freshBlocks.value = new Set();
          freshTxs.value = new Set();
        }, 2000);
      }
    }

    previousBlockNums = incomingBlocks;
    previousTxHashes = incomingTxs;
  });

  function stopPolling(): void {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function startPolling(): void {
    stopPolling();
    if (!import.meta.client || !isLive.value) return;

    pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && isLive.value && !pending.value) {
        void refresh();
      }
    }, chain.value.pollIntervalMs);
  }

  function onVisibilityChange(): void {
    if (document.visibilityState === 'visible' && isLive.value) {
      void refresh();
    }
  }

  if (import.meta.client) {
    watch([isLive, chain], () => {
      if (isLive.value) {
        startPolling();
      } else {
        stopPolling();
      }
    }, { immediate: true });

    onMounted(() => {
      document.addEventListener('visibilitychange', onVisibilityChange);
      startPolling();
    });

    onUnmounted(() => {
      stopPolling();
      if (flashTimer) clearTimeout(flashTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  return {
    chain,
    data,
    pending,
    error,
    refresh,
    isLive,
    freshBlocks,
    freshTxs
  };
}

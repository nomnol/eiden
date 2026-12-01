<script setup lang="ts">
import { normalizeChainSlug } from '#shared/utils/chains';

const route = useRoute();
const rawParam = computed(() => String(route.params.network || ''));
const normalized = computed(() => normalizeChainSlug(rawParam.value));

if (!normalized.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Unsupported EVM network "${rawParam.value}". Try eth, base, arbitrum, polygon, or bsc.`
  });
}

if (rawParam.value.toLowerCase() !== normalized.value) {
  await navigateTo(`/${normalized.value}`, { replace: true });
}
</script>

<template>
  <ExplorerLiveExplorerView
    v-if="normalized"
    :network="normalized"
  />
</template>

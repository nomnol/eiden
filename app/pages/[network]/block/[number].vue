<script setup lang="ts">
import type { BlockDetail } from '#shared/types/explorer';
import { normalizeChainSlug, resolveChain } from '#shared/utils/chains';
import {
  formatFullTimestamp,
  formatGasPercent,
  formatGwei,
  formatNumber,
  formatRelativeTime
} from '#shared/utils/format';

const route = useRoute();
const globalStore = useGlobalStore();

const rawNetwork = computed(() => String(route.params.network || ''));
const network = computed(() => normalizeChainSlug(rawNetwork.value));
const blockNumber = computed(() => String(route.params.number || ''));

if (!network.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Unsupported EVM network "${rawNetwork.value}".`
  });
}

if (rawNetwork.value.toLowerCase() !== network.value) {
  await navigateTo(`/${network.value}/block/${blockNumber.value}`, { replace: true });
}

const chain = computed(() => resolveChain(network.value));
watch(network, (next) => {
  if (next) globalStore.setActiveNetwork(next);
}, { immediate: true });

const { data: block, pending, error, refresh } = await useFetch<BlockDetail>(
  () => `/api/${network.value}/block/${blockNumber.value}`,
  {
    key: computed(() => `block-${network.value}-${blockNumber.value}`),
    watch: [network, blockNumber]
  }
);

const errorMessage = computed(() =>
  error.value?.statusMessage || error.value?.message || 'Unable to load block.'
);

const prevBlock = computed(() => {
  const num = block.value?.number ?? Number.parseInt(blockNumber.value, 10);
  return Number.isFinite(num) && num > 0 ? num - 1 : null;
});

const nextBlock = computed(() => {
  const num = block.value?.number ?? Number.parseInt(blockNumber.value, 10);
  return Number.isFinite(num) ? num + 1 : null;
});

useHead({
  title: computed(() => `Block #${blockNumber.value} · ${chain.value.name} · EIDEN BLOCK`)
});
</script>

<template>
  <div class="detail-page">
    <div class="detail-page__topbar">
      <div>
        <nav class="detail-page__breadcrumb">
          <NuxtLink :to="`/${chain.slug}`">{{ chain.name }}</NuxtLink>
          <span>/</span>
          <span>Block</span>
        </nav>
        <h1 class="detail-page__heading mono">
          Block #{{ formatNumber(blockNumber) }}
          <StatusBadge
            v-if="block?.isMock"
            variant="warn"
            label="Mock Mode"
          />
        </h1>
      </div>

      <div class="detail-page__nav">
        <NuxtLink
          v-if="prevBlock !== null"
          :to="`/${chain.slug}/block/${prevBlock}`"
        >
          <Btn text="← Prev Block" />
        </NuxtLink>
        <NuxtLink
          v-if="nextBlock !== null"
          :to="`/${chain.slug}/block/${nextBlock}`"
        >
          <Btn text="Next Block →" />
        </NuxtLink>
      </div>
    </div>

    <ErrorBanner
      v-if="error"
      title="Block lookup failed"
      :message="errorMessage"
      @retry="refresh()"
    />

    <section
      v-if="pending && !block"
      class="panel"
    >
      <div class="panel__empty">Loading block #{{ formatNumber(blockNumber) }}...</div>
    </section>

    <template v-else-if="block">
      <section class="panel">
        <div class="panel__header">
          <h2 class="panel__title">Block Overview</h2>
          <span class="panel__meta">{{ formatRelativeTime(block.timestamp) }}</span>
        </div>

        <div class="kv-list">
          <div class="kv-list__row">
            <div class="kv-list__key">Block Height</div>
            <div class="kv-list__val mono">{{ formatNumber(block.number) }}</div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Timestamp</div>
            <div class="kv-list__val">
              {{ formatRelativeTime(block.timestamp) }} · <span class="mono">{{ formatFullTimestamp(block.timestamp) }}</span>
            </div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Transactions</div>
            <div class="kv-list__val mono">{{ formatNumber(block.txCount) }} transactions in block</div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Block Hash</div>
            <div class="kv-list__val mono">
              <span>{{ block.hash }}</span>
              <CopyButton :value="block.hash" />
            </div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Parent Hash</div>
            <div class="kv-list__val mono">
              <NuxtLink
                v-if="prevBlock !== null"
                :to="`/${chain.slug}/block/${prevBlock}`"
              >
                {{ block.parentHash }}
              </NuxtLink>
              <span v-else>{{ block.parentHash || '—' }}</span>
            </div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Validator / Miner</div>
            <div class="kv-list__val mono">
              <NuxtLink
                v-if="block.miner"
                :to="`/${chain.slug}/address/${block.miner}`"
              >
                {{ block.miner }}
              </NuxtLink>
              <CopyButton
                v-if="block.miner"
                :value="block.miner"
              />
              <span v-else>—</span>
            </div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Gas Used / Limit</div>
            <div class="kv-list__val">
              <span class="mono">{{ formatNumber(block.gasUsed) }} / {{ formatNumber(block.gasLimit) }}</span>
              <div class="gas-meter">
                <div class="gas-meter__track">
                  <div
                    class="gas-meter__fill"
                    :style="{ width: `${formatGasPercent(block.gasUsed, block.gasLimit)}%` }"
                  />
                </div>
                <span class="gas-meter__label mono">
                  {{ formatGasPercent(block.gasUsed, block.gasLimit) }}%
                </span>
              </div>
            </div>
          </div>

          <div class="kv-list__row">
            <div class="kv-list__key">Base Fee Per Gas</div>
            <div class="kv-list__val mono">{{ formatGwei(block.baseFeeGwei) }}</div>
          </div>
        </div>
      </section>

      <ExplorerTransactionsList
        :network="chain.slug"
        :native-symbol="chain.nativeSymbol"
        :transactions="block.transactions"
        :title="`Transactions in Block #${formatNumber(block.number)}`"
      />
    </template>
  </div>
</template>

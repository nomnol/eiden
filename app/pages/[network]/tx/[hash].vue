<script setup lang="ts">
import type { TransactionDetail } from '#shared/types/explorer';
import { normalizeChainSlug, resolveChain } from '#shared/utils/chains';
import {
  formatAmount,
  formatFullTimestamp,
  formatGwei,
  formatNumber,
  formatRelativeTime,
  formatUsd,
  truncateHash
} from '#shared/utils/format';

const route = useRoute();
const globalStore = useGlobalStore();

const rawNetwork = computed(() => String(route.params.network || ''));
const network = computed(() => normalizeChainSlug(rawNetwork.value));
const txHash = computed(() => String(route.params.hash || ''));

if (!network.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Unsupported EVM network "${rawNetwork.value}".`
  });
}

if (rawNetwork.value.toLowerCase() !== network.value) {
  await navigateTo(`/${network.value}/tx/${txHash.value}`, { replace: true });
}

const chain = computed(() => resolveChain(network.value));
watch(network, (next) => {
  if (next) globalStore.setActiveNetwork(next);
}, { immediate: true });

const { data: tx, pending, error, refresh } = await useFetch<TransactionDetail>(
  () => `/api/${network.value}/tx/${txHash.value}`,
  {
    key: computed(() => `tx-${network.value}-${txHash.value}`),
    watch: [network, txHash]
  }
);

const errorMessage = computed(() =>
  error.value?.statusMessage || error.value?.message || 'Unable to load transaction.'
);

const showRawInput = ref(false);

useHead({
  title: computed(() => `Tx ${truncateHash(txHash.value, 8, 6)} · ${chain.value.name} · EIDEN BLOCK`)
});
</script>

<template>
  <div class="detail-page">
    <div class="detail-page__topbar">
      <div>
        <nav class="detail-page__breadcrumb">
          <NuxtLink :to="`/${chain.slug}`">{{ chain.name }}</NuxtLink>
          <span>/</span>
          <span>Transaction</span>
        </nav>
        <h1 class="detail-page__heading">
          Transaction Details
          <StatusBadge
            v-if="tx"
            :variant="tx.success ? 'success' : 'error'"
            :label="tx.success ? 'Success' : 'Failed'"
            dot
          />
          <StatusBadge
            v-if="tx?.isMock"
            variant="warn"
            label="Mock Mode"
          />
        </h1>
      </div>

      <div class="detail-page__nav">
        <NuxtLink :to="`/${chain.slug}`">
          <Btn text="← Back to Live Feed" />
        </NuxtLink>
      </div>
    </div>

    <ErrorBanner
      v-if="error"
      title="Transaction lookup failed"
      :message="errorMessage"
      @retry="refresh()"
    />

    <section
      v-if="pending && !tx"
      class="panel"
    >
      <div class="panel__empty">Loading transaction {{ truncateHash(txHash, 10, 8) }}...</div>
    </section>

    <section
      v-else-if="tx"
      class="panel"
    >
      <div class="panel__header">
        <h2 class="panel__title">Overview</h2>
        <span class="panel__meta">{{ formatRelativeTime(tx.timestamp) }}</span>
      </div>

      <div class="kv-list">
        <div class="kv-list__row">
          <div class="kv-list__key">Transaction Hash</div>
          <div class="kv-list__val mono">
            <span>{{ tx.hash }}</span>
            <CopyButton :value="tx.hash" />
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Status</div>
          <div class="kv-list__val">
            <StatusBadge
              :variant="tx.success ? 'success' : 'error'"
              :label="tx.success ? 'Success' : 'Reverted / Failed'"
              dot
            />
            <span
              v-if="tx.faultError || tx.endError"
              class="mono"
              style="color: var(--status-error-fg)"
            >
              {{ tx.faultError || tx.endError }}
            </span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Block</div>
          <div class="kv-list__val mono">
            <NuxtLink :to="`/${chain.slug}/block/${tx.blockNumber}`">
              #{{ formatNumber(tx.blockNumber) }}
            </NuxtLink>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Timestamp</div>
          <div class="kv-list__val">
            {{ formatRelativeTime(tx.timestamp) }} · <span class="mono">{{ formatFullTimestamp(tx.timestamp) }}</span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">From</div>
          <div class="kv-list__val mono">
            <NuxtLink :to="`/${chain.slug}/address/${tx.from}`">{{ tx.from }}</NuxtLink>
            <CopyButton :value="tx.from" />
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">To</div>
          <div class="kv-list__val mono">
            <template v-if="tx.to">
              <NuxtLink :to="`/${chain.slug}/address/${tx.to}`">{{ tx.to }}</NuxtLink>
              <CopyButton :value="tx.to" />
            </template>
            <span v-else>Contract Creation</span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Value</div>
          <div class="kv-list__val mono">
            <strong>{{ formatAmount(tx.value, 6) }} {{ chain.nativeSymbol }}</strong>
            <span
              v-if="tx.valueUsd !== null"
              style="color: var(--text-muted)"
            >
              ({{ formatUsd(tx.valueUsd) }})
            </span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Transaction Fee</div>
          <div class="kv-list__val mono">
            {{ formatAmount(tx.fee, 8) }} {{ chain.nativeSymbol }}
            <span
              v-if="tx.feeUsd !== null"
              style="color: var(--text-muted)"
            >
              ({{ formatUsd(tx.feeUsd) }})
            </span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Gas Price &amp; Limit</div>
          <div class="kv-list__val mono">
            {{ formatGwei(tx.gasPriceGwei) }} · Limit: {{ formatNumber(tx.gasLimit) }}
            <span v-if="tx.gasUsed !== null"> · Used: {{ formatNumber(tx.gasUsed) }}</span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Nonce &amp; Type</div>
          <div class="kv-list__val mono">
            Nonce: {{ formatNumber(tx.nonce) }}
            <span v-if="tx.type !== null"> · Type: {{ tx.type }}</span>
          </div>
        </div>

        <div class="kv-list__row">
          <div class="kv-list__key">Method &amp; Input</div>
          <div class="kv-list__val">
            <StatusBadge
              variant="info"
              :label="tx.methodId"
            />
            <Btn
              v-if="tx.inputData && tx.inputData !== '0x'"
              :text="showRawInput ? 'Hide Input Hex' : 'Show Input Hex'"
              @click="showRawInput = !showRawInput"
            />
            <div
              v-if="showRawInput && tx.inputData"
              class="code-box"
            >
              {{ tx.inputData }}
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

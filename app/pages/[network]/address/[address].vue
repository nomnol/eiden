<script setup lang="ts">
import type { AddressDetail } from '#shared/types/explorer';
import { normalizeChainSlug, resolveChain } from '#shared/utils/chains';
import { formatAmount, truncateHash } from '#shared/utils/format';

const route = useRoute();
const globalStore = useGlobalStore();

const rawNetwork = computed(() => String(route.params.network || ''));
const network = computed(() => normalizeChainSlug(rawNetwork.value));
const address = computed(() => String(route.params.address || ''));

if (!network.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Unsupported EVM network "${rawNetwork.value}".`
  });
}

if (rawNetwork.value.toLowerCase() !== network.value) {
  await navigateTo(`/${network.value}/address/${address.value}`, { replace: true });
}

const chain = computed(() => resolveChain(network.value));
watch(network, (next) => {
  if (next) globalStore.setActiveNetwork(next);
}, { immediate: true });

const activeTab = ref<'transactions' | 'transfers'>('transactions');

const { data: detail, pending, error, refresh } = await useFetch<AddressDetail>(
  () => `/api/${network.value}/address/${address.value}`,
  {
    key: computed(() => `address-${network.value}-${address.value}`),
    watch: [network, address]
  }
);

const errorMessage = computed(() =>
  error.value?.statusMessage || error.value?.message || 'Unable to load address.'
);

useHead({
  title: computed(() => `Address ${truncateHash(address.value, 6, 4)} · ${chain.value.name} · EIDEN BLOCK`)
});
</script>

<template>
  <div class="detail-page">
    <div class="detail-page__topbar">
      <div>
        <nav class="detail-page__breadcrumb">
          <NuxtLink :to="`/${chain.slug}`">{{ chain.name }}</NuxtLink>
          <span>/</span>
          <span>Address</span>
        </nav>
        <h1 class="detail-page__heading mono">
          <span>{{ address }}</span>
          <CopyButton :value="address" />
          <StatusBadge
            v-if="detail?.isMock"
            variant="warn"
            label="Mock Mode"
          />
        </h1>
      </div>

      <div class="detail-page__nav">
        <Btn
          :disabled="pending"
          :text="pending ? 'Refreshing...' : 'Refresh'"
          @click="refresh()"
        />
      </div>
    </div>

    <ErrorBanner
      v-if="error"
      title="Address lookup failed"
      :message="errorMessage"
      @retry="refresh()"
    />

    <section
      v-if="pending && !detail"
      class="panel"
    >
      <div class="panel__empty">Loading address {{ truncateHash(address, 8, 6) }}...</div>
    </section>

    <template v-else-if="detail">
      <div class="balance-hero">
        <div class="balance-hero__card">
          <p class="balance-hero__label">{{ chain.nativeSymbol }} Balance</p>
          <p class="balance-hero__value mono">
            {{ formatAmount(detail.nativeBalance, 6) }} {{ detail.nativeSymbol }}
          </p>
        </div>

        <div class="balance-hero__card">
          <p class="balance-hero__label">Recent Transactions</p>
          <p class="balance-hero__value mono">{{ detail.transactions.length }}</p>
        </div>

        <div class="balance-hero__card">
          <p class="balance-hero__label">Recent ERC-20 Transfers</p>
          <p class="balance-hero__value mono">{{ detail.tokenTransfers.length }}</p>
        </div>
      </div>

      <section class="panel">
        <div
          class="tabs"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            class="tabs__btn"
            :class="{ tabs__btn_active: activeTab === 'transactions' }"
            :aria-selected="activeTab === 'transactions'"
            @click="activeTab = 'transactions'"
          >
            Transactions ({{ detail.transactions.length }})
          </button>
          <button
            type="button"
            role="tab"
            class="tabs__btn"
            :class="{ tabs__btn_active: activeTab === 'transfers' }"
            :aria-selected="activeTab === 'transfers'"
            @click="activeTab = 'transfers'"
          >
            ERC-20 Token Transfers ({{ detail.tokenTransfers.length }})
          </button>
        </div>

        <ExplorerTransactionsList
          v-if="activeTab === 'transactions'"
          :network="chain.slug"
          :native-symbol="chain.nativeSymbol"
          :transactions="detail.transactions"
          :context-address="detail.address"
          title="Recent Address Transactions"
        />

        <ExplorerTokenTransfersList
          v-else
          :network="chain.slug"
          :transfers="detail.tokenTransfers"
          :context-address="detail.address"
        />
      </section>
    </template>
  </div>
</template>

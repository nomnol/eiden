<script setup lang="ts">
import type { ChainSlug, TransactionSummary } from '#shared/types/explorer';
import {
  formatAmount,
  formatNumber,
  formatRelativeTime,
  truncateHash
} from '#shared/utils/format';

const props = withDefaults(defineProps<{
  network: ChainSlug;
  nativeSymbol: string;
  transactions: TransactionSummary[];
  freshTxs?: Set<string>;
  contextAddress?: string;
  title?: string;
  pending?: boolean;
}>(), {
  freshTxs: undefined,
  contextAddress: '',
  title: 'Latest Transactions',
  pending: false
});

function getDirection(tx: TransactionSummary): 'IN' | 'OUT' | 'SELF' | null {
  if (!props.contextAddress) return null;
  const ctx = props.contextAddress.toLowerCase();
  const fromMatch = tx.from.toLowerCase() === ctx;
  const toMatch = (tx.to || '').toLowerCase() === ctx;
  if (fromMatch && toMatch) return 'SELF';
  if (fromMatch) return 'OUT';
  if (toMatch) return 'IN';
  return null;
}
</script>

<template>
  <section class="panel">
    <div class="panel__header">
      <h2 class="panel__title">{{ title }}</h2>
      <span class="panel__meta">{{ transactions.length }} shown</span>
    </div>

    <div class="panel__body">
      <div
        v-if="pending && transactions.length === 0"
        class="panel__empty"
      >
        Loading transactions...
      </div>

      <div
        v-else-if="transactions.length === 0"
        class="panel__empty"
      >
        No transactions found.
      </div>

      <div
        v-else
        class="data-table-wrap"
      >
        <table class="data-table">
          <thead>
            <tr>
              <th>Tx Hash</th>
              <th>Method</th>
              <th v-if="contextAddress">Dir</th>
              <th>Block</th>
              <th>Age</th>
              <th>From</th>
              <th>To</th>
              <th>Value ({{ nativeSymbol }})</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="tx in transactions"
              :key="tx.hash"
              :class="{ 'is-fresh': freshTxs?.has(tx.hash) }"
            >
              <td class="mono">
                <StatusBadge
                  :variant="tx.success ? 'success' : 'error'"
                  :label="tx.success ? 'OK' : 'ERR'"
                />
                <NuxtLink
                  :to="`/${network}/tx/${tx.hash}`"
                  :title="tx.hash"
                  style="margin-left: 6px"
                >
                  {{ truncateHash(tx.hash, 8, 6) }}
                </NuxtLink>
              </td>
              <td>
                <StatusBadge
                  variant="neutral"
                  :label="tx.methodId"
                />
              </td>
              <td v-if="contextAddress">
                <StatusBadge
                  v-if="getDirection(tx)"
                  :variant="getDirection(tx) === 'IN' ? 'success' : getDirection(tx) === 'OUT' ? 'warn' : 'info'"
                  :label="getDirection(tx)!"
                />
              </td>
              <td class="mono">
                <NuxtLink :to="`/${network}/block/${tx.blockNumber}`">
                  #{{ formatNumber(tx.blockNumber) }}
                </NuxtLink>
              </td>
              <td>{{ formatRelativeTime(tx.timestamp) }}</td>
              <td class="mono">
                <NuxtLink
                  v-if="tx.from"
                  :to="`/${network}/address/${tx.from}`"
                  :title="tx.from"
                >
                  {{ truncateHash(tx.from, 6, 4) }}
                </NuxtLink>
                <span v-else>—</span>
              </td>
              <td class="mono">
                <NuxtLink
                  v-if="tx.to"
                  :to="`/${network}/address/${tx.to}`"
                  :title="tx.to"
                >
                  {{ truncateHash(tx.to, 6, 4) }}
                </NuxtLink>
                <span v-else>Contract Creation</span>
              </td>
              <td class="mono">{{ formatAmount(tx.value, 5) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

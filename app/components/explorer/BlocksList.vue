<script setup lang="ts">
import type { BlockSummary, ChainSlug } from '#shared/types/explorer';
import {
  formatGasPercent,
  formatGwei,
  formatNumber,
  formatRelativeTime,
  truncateHash
} from '#shared/utils/format';

defineProps<{
  network: ChainSlug;
  blocks: BlockSummary[];
  freshBlocks?: Set<number>;
  pending?: boolean;
}>();
</script>

<template>
  <section class="panel">
    <div class="panel__header">
      <h2 class="panel__title">Latest Blocks</h2>
      <span class="panel__meta">{{ blocks.length }} recent</span>
    </div>

    <div class="panel__body">
      <div
        v-if="pending && blocks.length === 0"
        class="panel__empty"
      >
        Loading latest blocks...
      </div>

      <div
        v-else-if="blocks.length === 0"
        class="panel__empty"
      >
        No blocks available yet.
      </div>

      <div
        v-else
        class="data-table-wrap"
      >
        <table class="data-table">
          <thead>
            <tr>
              <th>Block</th>
              <th>Age</th>
              <th>Validator / Miner</th>
              <th>Txs</th>
              <th>Gas Used</th>
              <th>Base Fee</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="block in blocks"
              :key="block.number"
              :class="{ 'is-fresh': freshBlocks?.has(block.number) }"
            >
              <td class="mono">
                <NuxtLink :to="`/${network}/block/${block.number}`">
                  #{{ formatNumber(block.number) }}
                </NuxtLink>
              </td>
              <td>{{ formatRelativeTime(block.timestamp) }}</td>
              <td class="mono">
                <NuxtLink
                  v-if="block.miner"
                  :to="`/${network}/address/${block.miner}`"
                  :title="block.miner"
                >
                  {{ truncateHash(block.miner, 6, 4) }}
                </NuxtLink>
                <span v-else>—</span>
              </td>
              <td class="mono">{{ formatNumber(block.txCount) }}</td>
              <td>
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
              </td>
              <td class="mono">{{ formatGwei(block.baseFeeGwei) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

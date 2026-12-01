<script setup lang="ts">
import type { ChainSlug, TokenTransfer } from '#shared/types/explorer';
import {
  formatAmount,
  formatRelativeTime,
  formatUsd,
  truncateHash
} from '#shared/utils/format';

const props = defineProps<{
  network: ChainSlug;
  transfers: TokenTransfer[];
  contextAddress: string;
}>();

function getDirection(transfer: TokenTransfer): 'IN' | 'OUT' | 'SELF' {
  const ctx = props.contextAddress.toLowerCase();
  const isSender = transfer.sender.toLowerCase() === ctx;
  const isReceiver = transfer.receiver.toLowerCase() === ctx;
  if (isSender && isReceiver) return 'SELF';
  return isSender ? 'OUT' : 'IN';
}
</script>

<template>
  <div class="panel__body">
    <div
      v-if="transfers.length === 0"
      class="panel__empty"
    >
      No recent ERC-20 token transfers found for this address.
    </div>

    <div
      v-else
      class="data-table-wrap"
    >
      <table class="data-table">
        <thead>
          <tr>
            <th>Tx Hash</th>
            <th>Age</th>
            <th>Dir</th>
            <th>From</th>
            <th>To</th>
            <th>Amount</th>
            <th>Token</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(transfer, idx) in transfers"
            :key="`${transfer.txHash}-${idx}`"
          >
            <td class="mono">
              <NuxtLink
                :to="`/${network}/tx/${transfer.txHash}`"
                :title="transfer.txHash"
              >
                {{ truncateHash(transfer.txHash, 8, 6) }}
              </NuxtLink>
            </td>
            <td>{{ formatRelativeTime(transfer.timestamp) }}</td>
            <td>
              <StatusBadge
                :variant="getDirection(transfer) === 'IN' ? 'success' : getDirection(transfer) === 'OUT' ? 'warn' : 'info'"
                :label="getDirection(transfer)"
              />
            </td>
            <td class="mono">
              <NuxtLink
                :to="`/${network}/address/${transfer.sender}`"
                :title="transfer.sender"
              >
                {{ truncateHash(transfer.sender, 6, 4) }}
              </NuxtLink>
            </td>
            <td class="mono">
              <NuxtLink
                :to="`/${network}/address/${transfer.receiver}`"
                :title="transfer.receiver"
              >
                {{ truncateHash(transfer.receiver, 6, 4) }}
              </NuxtLink>
            </td>
            <td class="mono">
              {{ formatAmount(transfer.amount, 4) }}
              <span
                v-if="transfer.amountUsd !== null"
                style="color: var(--text-muted); margin-left: 4px"
              >
                ({{ formatUsd(transfer.amountUsd) }})
              </span>
            </td>
            <td>
              <NuxtLink
                v-if="transfer.tokenContract"
                :to="`/${network}/address/${transfer.tokenContract}`"
                :title="`${transfer.tokenName} (${transfer.tokenContract})`"
              >
                <strong>{{ transfer.tokenSymbol }}</strong>
              </NuxtLink>
              <strong v-else>{{ transfer.tokenSymbol }}</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChainConfig, FeedResponse } from '#shared/types/explorer';
import { formatGwei, formatNumber, formatRelativeTime } from '#shared/utils/format';

const props = defineProps<{
  chain: ChainConfig;
  feed: FeedResponse | null;
  isLive: boolean;
  pending: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggleLive'): void;
  (e: 'refresh'): void;
}>();

const pollSeconds = computed(() => Math.round(props.chain.pollIntervalMs / 1000));
</script>

<template>
  <section
    class="stats-bar"
    aria-label="Network summary"
  >
    <div class="stats-bar__item">
      <span class="stats-bar__label">Network</span>
      <span class="stats-bar__value">
        {{ chain.name }}
        <StatusBadge
          variant="info"
          :label="chain.nativeSymbol"
        />
      </span>
      <span class="stats-bar__sub">Poll cadence: {{ pollSeconds }}s</span>
    </div>

    <div class="stats-bar__item">
      <span class="stats-bar__label">Latest Block</span>
      <span class="stats-bar__value mono">
        <NuxtLink
          v-if="feed?.latestBlockNumber"
          :to="`/${chain.slug}/block/${feed.latestBlockNumber}`"
        >
          #{{ formatNumber(feed.latestBlockNumber) }}
        </NuxtLink>
        <span v-else>—</span>
      </span>
      <span class="stats-bar__sub">
        {{ feed?.latestBlockTime ? formatRelativeTime(feed.latestBlockTime) : 'Waiting for blocks' }}
      </span>
    </div>

    <div class="stats-bar__item">
      <span class="stats-bar__label">Avg Base / Gas Fee</span>
      <span class="stats-bar__value mono">{{ formatGwei(feed?.avgGasPriceGwei) }}</span>
      <span class="stats-bar__sub">Recent block window</span>
    </div>

    <div class="stats-bar__item">
      <span class="stats-bar__label">Feed Status</span>
      <span class="stats-bar__value">
        <StatusBadge
          :variant="isLive ? 'success' : 'neutral'"
          :label="isLive ? 'Live' : 'Paused'"
          dot
          :pulse="isLive"
        />
        <StatusBadge
          v-if="feed?.isMock"
          variant="warn"
          label="Mock Mode"
        />
      </span>
      <span class="stats-bar__sub">
        {{ feed?.fetchedAt ? `Updated ${formatRelativeTime(feed.fetchedAt)}` : 'Connecting...' }}
      </span>
    </div>

    <div class="stats-bar__controls">
      <Btn
        :primary="!isLive"
        :secondary="isLive"
        :text="isLive ? 'Pause' : 'Resume Live'"
        @click="emit('toggleLive')"
      />
      <Btn
        :disabled="pending"
        :text="pending ? 'Syncing...' : 'Refresh'"
        @click="emit('refresh')"
      />
    </div>
  </section>
</template>

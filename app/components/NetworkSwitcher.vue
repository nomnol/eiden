<script setup lang="ts">
import type { ChainSlug } from '#shared/types/explorer';
import { SUPPORTED_CHAINS } from '#shared/utils/chains';

const props = defineProps<{
  network: ChainSlug;
}>();

const router = useRouter();
const globalStore = useGlobalStore();

async function onChange(event: Event): Promise<void> {
  const target = event.target as HTMLSelectElement;
  const next = target.value as ChainSlug;
  globalStore.setActiveNetwork(next);
  await router.push(`/${next}`);
}
</script>

<template>
  <div class="network-switcher">
    <label
      class="network-switcher__label"
      for="eiden-network-select"
    >Network</label>
    <select
      id="eiden-network-select"
      class="network-switcher__select"
      :value="props.network"
      aria-label="Select EVM blockchain network"
      @change="onChange"
    >
      <option
        v-for="chain in SUPPORTED_CHAINS"
        :key="chain.slug"
        :value="chain.slug"
      >
        {{ chain.name }} ({{ chain.shortName }})
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { SUPPORTED_CHAINS } from '#shared/utils/chains';

useHead({
  title: 'About · EIDEN BLOCK'
});
</script>

<template>
  <div class="about-page">
    <h1 class="detail-page__heading">About Eiden Block</h1>

    <section class="about-page__card">
      <p>
        <strong>Eiden Block</strong> is a fast, minimalist multi-chain EVM blockchain explorer built with
        <strong>Nuxt 4</strong> and <strong>Nitro</strong>.
      </p>
      <p>
        By default it connects server-side to live public <strong>EVM JSON-RPC</strong> nodes and
        <strong>Blockscout v2</strong> APIs with short-TTL caching (no API keys required), and also supports
        switching to <strong>Bitquery v2</strong> via <code>DATA_PROVIDER=bitquery</code> or offline development via
        <code>MOCK_MODE=true</code>.
      </p>
      <div>
        <h2 style="font-size: 16px; margin-bottom: 8px">Supported EVM Networks</h2>
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          <NuxtLink
            v-for="chain in SUPPORTED_CHAINS"
            :key="chain.slug"
            :to="`/${chain.slug}`"
          >
            <StatusBadge
              variant="info"
              :label="`${chain.name} (${chain.nativeSymbol})`"
            />
          </NuxtLink>
        </div>
      </div>
      <div style="margin-top: 8px">
        <NuxtLink to="/eth">
          <Btn
            primary
            text="Open Ethereum Live Feed"
          />
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

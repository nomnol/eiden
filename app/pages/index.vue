<script setup lang="ts">
import { DEFAULT_CHAIN } from '#shared/utils/chains';
</script>

<template>
  <ExplorerLiveExplorerView :network="DEFAULT_CHAIN" />
</template>

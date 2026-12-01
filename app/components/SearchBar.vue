<script setup lang="ts">
import type { ChainSlug } from '#shared/types/explorer';
import { detectSearchHint, parseSearchQuery } from '#shared/utils/search';

const props = defineProps<{
  network: ChainSlug;
}>();

const router = useRouter();
const query = ref('');
const errorMessage = ref('');

const hint = computed(() => detectSearchHint(query.value));

watch(query, () => {
  if (errorMessage.value) {
    errorMessage.value = '';
  }
});

async function onSubmit(): Promise<void> {
  const result = parseSearchQuery(query.value, props.network);
  if (result.kind === 'invalid' || !result.targetPath) {
    errorMessage.value = result.error || 'Invalid search query.';
    return;
  }

  errorMessage.value = '';
  query.value = '';
  await router.push(result.targetPath);
}
</script>

<template>
  <div class="search-bar">
    <form
      class="search-bar__form"
      role="search"
      @submit.prevent="onSubmit"
    >
      <input
        v-model="query"
        type="search"
        class="search-bar__input"
        placeholder="Search by Block #, Tx Hash (0x...), or Address (0x...)"
        aria-label="Search blockchain by block number, transaction hash, or address"
        autocomplete="off"
        spellcheck="false"
      >
      <span class="search-bar__hint">{{ hint }}</span>
      <Btn
        type="submit"
        primary
        text="Go"
      />
    </form>
    <p
      v-if="errorMessage"
      class="search-bar__error"
      role="alert"
    >
      {{ errorMessage }}
    </p>
  </div>
</template>

import { defineStore } from 'pinia';
import type { ChainSlug } from '#shared/types/explorer';
import { DEFAULT_CHAIN } from '#shared/utils/chains';

const SPLASH_STORAGE_KEY = 'eiden-splash-seen';

export const useGlobalStore = defineStore('global', () => {
  const themeCookie = useCookie<'light' | 'dark'>('eiden-theme', {
    default: () => 'dark',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365
  });

  const darkMode = computed<boolean>({
    get: () => themeCookie.value === 'dark',
    set: (next: boolean) => {
      themeCookie.value = next ? 'dark' : 'light';
    }
  });

  const isDarkMode = computed(() => darkMode.value);
  const activeNetwork = ref<ChainSlug>(DEFAULT_CHAIN);
  const isLive = ref<boolean>(true);
  const isSplashing = ref<boolean>(false);

  function toggleDarkMode(): void {
    darkMode.value = !darkMode.value;
  }

  function setActiveNetwork(network: ChainSlug): void {
    activeNetwork.value = network;
  }

  function toggleLive(): void {
    isLive.value = !isLive.value;
  }

  function initSplashOnce(): void {
    if (!import.meta.client) return;
    try {
      const seen = window.sessionStorage.getItem(SPLASH_STORAGE_KEY);
      if (!seen) {
        isSplashing.value = true;
      }
    } catch {
      isSplashing.value = false;
    }
  }

  function dismissSplash(): void {
    isSplashing.value = false;
    if (import.meta.client) {
      try {
        window.sessionStorage.setItem(SPLASH_STORAGE_KEY, '1');
      } catch {
        // ignore storage quota/privacy restrictions
      }
    }
  }

  return {
    darkMode,
    isDarkMode,
    activeNetwork,
    isLive,
    isSplashing,
    toggleDarkMode,
    setActiveNetwork,
    toggleLive,
    initSplashOnce,
    dismissSplash
  };
});

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 250;
const store = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string, nowMs = Date.now()): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;

  if (entry.expiresAt <= nowMs) {
    store.delete(key);
    return undefined;
  }

  return entry.value as T;
}

export function setCached<T>(
  key: string,
  value: T,
  ttlMs: number,
  nowMs = Date.now()
): void {
  if (store.size >= MAX_CACHE_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    value,
    expiresAt: nowMs + ttlMs
  });
}

export async function withCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = getCached<T>(key);
  if (cached !== undefined) {
    return cached;
  }

  const fresh = await fetcher();
  setCached(key, fresh, ttlMs);
  return fresh;
}

export function clearServerCache(): void {
  store.clear();
}

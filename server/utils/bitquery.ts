import { createError } from 'h3';

export type BitqueryDataset = 'combined' | 'realtime' | 'archive';
export type DataProvider = 'rpc' | 'bitquery';

export interface BitqueryResponse<T> {
  data?: T;
  errors?: Array<{ message?: string; extensions?: Record<string, unknown> }>;
}

export interface BitqueryRuntimeOptions {
  provider: DataProvider;
  accessToken: string;
  endpoint: string;
  dataset: BitqueryDataset;
  mockMode: boolean;
}

const VALID_DATASETS: ReadonlySet<string> = new Set(['combined', 'realtime', 'archive']);

export function normalizeDataset(raw?: string): BitqueryDataset {
  const normalized = (raw || 'realtime').trim().toLowerCase();
  return VALID_DATASETS.has(normalized)
    ? (normalized as BitqueryDataset)
    : 'realtime';
}

export function normalizeProvider(raw?: string): DataProvider {
  return String(raw || 'rpc').trim().toLowerCase() === 'bitquery' ? 'bitquery' : 'rpc';
}

export function isMockModeEnabled(raw?: string | boolean): boolean {
  if (typeof raw === 'boolean') return raw;
  return String(raw || '').trim().toLowerCase() === 'true';
}

export function getBitqueryConfig(): BitqueryRuntimeOptions {
  const config = useRuntimeConfig();
  return {
    provider: normalizeProvider(String(config.DATA_PROVIDER || 'rpc')),
    accessToken: String(config.ACCESS_TOKEN || ''),
    endpoint: String(config.API_STREAMING_URL || 'https://streaming.bitquery.io/graphql'),
    dataset: normalizeDataset(String(config.BITQUERY_DATASET || 'realtime')),
    mockMode: isMockModeEnabled(config.MOCK_MODE)
  };
}

export async function executeBitquery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  overrides?: Partial<BitqueryRuntimeOptions>,
  fetchImpl: typeof fetch = fetch
): Promise<T> {
  const hasCompleteOverrides = overrides
    && overrides.accessToken !== undefined
    && overrides.endpoint !== undefined
    && overrides.dataset !== undefined
    && overrides.mockMode !== undefined;

  const config: BitqueryRuntimeOptions = hasCompleteOverrides
    ? {
        provider: overrides.provider ?? 'bitquery',
        accessToken: overrides.accessToken!,
        endpoint: overrides.endpoint!,
        dataset: overrides.dataset!,
        mockMode: overrides.mockMode!
      }
    : {
        ...getBitqueryConfig(),
        ...overrides
      };

  if (!config.accessToken) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Bitquery ACCESS_TOKEN is not configured on the server. Set ACCESS_TOKEN, switch to DATA_PROVIDER=rpc, or run with MOCK_MODE=true.'
    });
  }

  let response: Response;
  try {
    response = await fetchImpl(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.accessToken}`
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(12000)
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Network error';
    throw createError({
      statusCode: 502,
      statusMessage: `Unable to reach Bitquery API: ${message}`
    });
  }

  if (response.status === 401 || response.status === 403) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Bitquery authentication failed. Check that your server ACCESS_TOKEN is valid.'
    });
  }

  if (response.status === 402) {
    const detail = (await response.text().catch(() => '')).trim().slice(0, 200);
    throw createError({
      statusCode: 402,
      statusMessage: `Bitquery plan/billing limit (HTTP 402)${detail ? `: ${detail}` : '. Check your Bitquery plan or use DATA_PROVIDER=rpc for free public EVM RPC.'}`
    });
  }

  if (response.status === 429) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Bitquery rate limit reached. Pause live polling or retry in a few seconds.'
    });
  }

  if (!response.ok) {
    throw createError({
      statusCode: 502,
      statusMessage: `Bitquery API returned HTTP ${response.status}.`
    });
  }

  const payload = (await response.json()) as BitqueryResponse<T>;

  if (payload.errors && payload.errors.length > 0) {
    const firstMessage = payload.errors[0]?.message || 'Unknown Bitquery GraphQL error';
    throw createError({
      statusCode: 502,
      statusMessage: `Bitquery GraphQL error: ${firstMessage}`
    });
  }

  if (!payload.data) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Bitquery API returned an empty data payload.'
    });
  }

  return payload.data;
}

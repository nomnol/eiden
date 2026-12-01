import type { ChainConfig, ChainSlug } from '../types/explorer';

export const DEFAULT_CHAIN: ChainSlug = 'eth';

export const SUPPORTED_CHAINS: readonly ChainConfig[] = [
  {
    slug: 'eth',
    name: 'Ethereum',
    shortName: 'ETH',
    nativeSymbol: 'ETH',
    bitqueryNetwork: 'eth',
    pollIntervalMs: 12000,
    accentColor: '#38a2e0'
  },
  {
    slug: 'base',
    name: 'Base',
    shortName: 'BASE',
    nativeSymbol: 'ETH',
    bitqueryNetwork: 'base',
    pollIntervalMs: 6000,
    accentColor: '#38a2e0'
  },
  {
    slug: 'arbitrum',
    name: 'Arbitrum One',
    shortName: 'ARB',
    nativeSymbol: 'ETH',
    bitqueryNetwork: 'arbitrum',
    pollIntervalMs: 6000,
    accentColor: '#58b4ea'
  },
  {
    slug: 'polygon',
    name: 'Polygon',
    shortName: 'POL',
    nativeSymbol: 'POL',
    bitqueryNetwork: 'matic',
    pollIntervalMs: 6000,
    accentColor: '#993a62'
  },
  {
    slug: 'bsc',
    name: 'BNB Smart Chain',
    shortName: 'BSC',
    nativeSymbol: 'BNB',
    bitqueryNetwork: 'bsc',
    pollIntervalMs: 6000,
    accentColor: '#6b975a'
  }
] as const;

const CHAIN_BY_SLUG = new Map<string, ChainConfig>(
  SUPPORTED_CHAINS.map(chain => [chain.slug, chain])
);

const CHAIN_ALIASES: Record<string, ChainSlug> = {
  ethereum: 'eth',
  mainnet: 'eth',
  matic: 'polygon',
  arb: 'arbitrum',
  bnb: 'bsc'
};

export function normalizeChainSlug(raw?: string | null): ChainSlug | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (CHAIN_BY_SLUG.has(key)) {
    return key as ChainSlug;
  }
  const alias = CHAIN_ALIASES[key];
  return alias ?? null;
}

export function isValidChain(raw?: string | null): boolean {
  return normalizeChainSlug(raw) !== null;
}

export function resolveChain(raw?: string | null): ChainConfig {
  const slug = normalizeChainSlug(raw) ?? DEFAULT_CHAIN;
  return CHAIN_BY_SLUG.get(slug)!;
}

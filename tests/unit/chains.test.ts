import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CHAIN,
  isValidChain,
  normalizeChainSlug,
  resolveChain,
  SUPPORTED_CHAINS
} from '../../shared/utils/chains';

describe('chains registry', () => {
  it('supports all 5 target EVM networks', () => {
    expect(SUPPORTED_CHAINS.map(c => c.slug)).toEqual([
      'eth',
      'base',
      'arbitrum',
      'polygon',
      'bsc'
    ]);
  });

  it('maps polygon URL slug to Bitquery matic enum and accepts matic alias', () => {
    expect(normalizeChainSlug('matic')).toBe('polygon');
    expect(normalizeChainSlug('POLYGON')).toBe('polygon');
    expect(resolveChain('polygon').bitqueryNetwork).toBe('matic');
    expect(resolveChain('matic').slug).toBe('polygon');
  });

  it('normalizes aliases and rejects unknown chains', () => {
    expect(normalizeChainSlug('ethereum')).toBe('eth');
    expect(normalizeChainSlug('arb')).toBe('arbitrum');
    expect(normalizeChainSlug('bnb')).toBe('bsc');
    expect(normalizeChainSlug('solana')).toBeNull();
    expect(isValidChain('solana')).toBe(false);
    expect(isValidChain('base')).toBe(true);
  });

  it('falls back to DEFAULT_CHAIN in resolveChain', () => {
    expect(resolveChain(undefined).slug).toBe(DEFAULT_CHAIN);
    expect(resolveChain('unknown').slug).toBe(DEFAULT_CHAIN);
  });
});

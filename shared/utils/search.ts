import type { ChainSlug, SearchResult } from '../types/explorer';

const BLOCK_NUMBER_REGEX = /^\d{1,12}$/;
const TX_HASH_REGEX = /^0x[a-fA-F0-9]{64}$/;
const ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

export function parseSearchQuery(raw: string, network: ChainSlug): SearchResult {
  const value = raw.trim();

  if (!value) {
    return {
      kind: 'invalid',
      value: '',
      targetPath: null,
      error: 'Enter a block number, transaction hash, or EVM address.'
    };
  }

  if (BLOCK_NUMBER_REGEX.test(value)) {
    const normalized = String(Number.parseInt(value, 10));
    return {
      kind: 'block',
      value: normalized,
      targetPath: `/${network}/block/${normalized}`
    };
  }

  if (TX_HASH_REGEX.test(value)) {
    const normalized = value.toLowerCase();
    return {
      kind: 'tx',
      value: normalized,
      targetPath: `/${network}/tx/${normalized}`
    };
  }

  if (ADDRESS_REGEX.test(value)) {
    const normalized = value.toLowerCase();
    return {
      kind: 'address',
      value: normalized,
      targetPath: `/${network}/address/${normalized}`
    };
  }

  return {
    kind: 'invalid',
    value,
    targetPath: null,
    error: 'Unrecognized format. Expected a block number, 0x tx hash (66 chars), or 0x address (42 chars).'
  };
}

export function detectSearchHint(raw: string): string {
  const value = raw.trim();
  if (!value) return 'Block # · Tx Hash · Address';
  if (BLOCK_NUMBER_REGEX.test(value)) return 'Block Number';
  if (TX_HASH_REGEX.test(value)) return 'Transaction Hash';
  if (ADDRESS_REGEX.test(value)) return 'EVM Address';
  if (value.startsWith('0x')) return 'Keep typing hex (42 or 66 chars)';
  return 'Invalid format';
}

import { describe, expect, it } from 'vitest';
import { detectSearchHint, parseSearchQuery } from '../../shared/utils/search';

describe('universal search parser', () => {
  const sampleTx = '0x' + 'aB'.repeat(32);
  const sampleAddr = '0x' + 'Cd'.repeat(20);

  it('parses block numbers and strips leading zeros', () => {
    const res = parseSearchQuery('  0021450820 ', 'eth');
    expect(res).toEqual({
      kind: 'block',
      value: '21450820',
      targetPath: '/eth/block/21450820'
    });
  });

  it('parses 66-char transaction hashes and lowercases them', () => {
    const res = parseSearchQuery(sampleTx, 'base');
    expect(res.kind).toBe('tx');
    expect(res.value).toBe(sampleTx.toLowerCase());
    expect(res.targetPath).toBe(`/base/tx/${sampleTx.toLowerCase()}`);
  });

  it('parses 42-char EVM addresses and lowercases them', () => {
    const res = parseSearchQuery(sampleAddr, 'polygon');
    expect(res.kind).toBe('address');
    expect(res.value).toBe(sampleAddr.toLowerCase());
    expect(res.targetPath).toBe(`/polygon/address/${sampleAddr.toLowerCase()}`);
  });

  it('returns invalid for empty or malformed inputs', () => {
    expect(parseSearchQuery('', 'eth').kind).toBe('invalid');
    expect(parseSearchQuery('0x1234', 'eth').kind).toBe('invalid');
    expect(parseSearchQuery('not-a-hash', 'eth').kind).toBe('invalid');
  });

  it('provides accurate live input hints', () => {
    expect(detectSearchHint('')).toContain('Block');
    expect(detectSearchHint('12345')).toBe('Block Number');
    expect(detectSearchHint(sampleTx)).toBe('Transaction Hash');
    expect(detectSearchHint(sampleAddr)).toBe('EVM Address');
    expect(detectSearchHint('0x123')).toContain('Keep typing');
  });
});

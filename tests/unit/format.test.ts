import { describe, expect, it } from 'vitest';
import {
  extractMethodId,
  formatAmount,
  formatGasPercent,
  formatGwei,
  formatRelativeTime,
  truncateHash,
  weiToGwei
} from '../../shared/utils/format';

describe('format utilities', () => {
  it('truncates long hashes and keeps short strings intact', () => {
    expect(truncateHash('0x1234567890abcdef1234567890abcdef12345678', 6, 4)).toBe('0x1234...5678');
    expect(truncateHash('0x1234', 6, 4)).toBe('0x1234');
    expect(truncateHash(null)).toBe('—');
  });

  it('formats token/native amounts cleanly', () => {
    expect(formatAmount(0)).toBe('0');
    expect(formatAmount('1234.56789', 4)).toBe('1,234.5679');
    expect(formatAmount('0.0000001', 6)).toBe('< 0.000001');
  });

  it('converts wei to gwei and formats gwei strings', () => {
    expect(weiToGwei('15000000000')).toBe(15);
    expect(weiToGwei(12.4)).toBe(12.4);
    expect(formatGwei(14.256)).toBe('14.26 Gwei');
    expect(formatGwei(null)).toBe('—');
  });

  it('calculates gas utilization percentage safely', () => {
    expect(formatGasPercent(15_000_000, 30_000_000)).toBe(50);
    expect(formatGasPercent(0, 0)).toBe(0);
    expect(formatGasPercent(40_000_000, 30_000_000)).toBe(100);
  });

  it('formats relative timestamps across seconds, minutes, hours, and days', () => {
    const now = Date.parse('2026-12-01T12:00:00Z');
    expect(formatRelativeTime('2026-12-01T11:59:45Z', now)).toBe('15s ago');
    expect(formatRelativeTime('2026-12-01T11:55:00Z', now)).toBe('5m ago');
    expect(formatRelativeTime('2026-12-01T09:00:00Z', now)).toBe('3h ago');
    expect(formatRelativeTime('2026-11-29T12:00:00Z', now)).toBe('2d ago');
  });

  it('extracts known method names and raw 4-byte selectors', () => {
    expect(extractMethodId('0x')).toBe('Transfer');
    expect(extractMethodId('0xa9059cbb00000000')).toBe('transfer');
    expect(extractMethodId('0xdeadbeef00000000')).toBe('0xdeadbeef');
  });
});

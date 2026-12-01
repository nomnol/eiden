export function truncateHash(
  value?: string | null,
  start = 6,
  end = 4
): string {
  if (!value) return '—';
  if (value.length <= start + end + 3) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export function formatAmount(
  raw: string | number | null | undefined,
  maxDecimals = 6
): string {
  if (raw === null || raw === undefined || raw === '') return '0';
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return String(raw);
  if (num === 0) return '0';

  const abs = Math.abs(num);
  if (abs < Math.pow(10, -maxDecimals)) {
    return `< ${Math.pow(10, -maxDecimals).toFixed(maxDecimals)}`;
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals
  }).format(num);
}

export function formatUsd(raw: number | null | undefined): string {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return '';
  if (raw > 0 && raw < 0.01) return '< $0.01';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(raw);
}

export function formatNumber(raw: number | string | null | undefined): string {
  if (raw === null || raw === undefined || raw === '') return '0';
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return String(raw);
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatGwei(raw: number | null | undefined): string {
  if (raw === null || raw === undefined || !Number.isFinite(raw)) return '—';
  if (raw < 0.01 && raw > 0) return '< 0.01 Gwei';
  return `${formatAmount(raw, 2)} Gwei`;
}

export function weiToGwei(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return null;
  // Bitquery may return gas price in wei (large integer) or already in ETH/Gwei depending on field
  if (num > 1e6) {
    return num / 1e9;
  }
  return num;
}

export function formatGasPercent(used: number, limit: number): number {
  if (!limit || limit <= 0 || used < 0) return 0;
  return Math.min(100, Math.round((used / limit) * 1000) / 10);
}

export function formatRelativeTime(
  isoTimestamp?: string | null,
  nowMs = Date.now()
): string {
  if (!isoTimestamp) return '—';
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return isoTimestamp;

  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatFullTimestamp(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

export function extractMethodId(inputData?: string | null): string {
  if (!inputData || inputData === '0x' || inputData.length < 10) {
    return 'Transfer';
  }
  const selector = inputData.slice(0, 10).toLowerCase();
  const KNOWN_SELECTORS: Record<string, string> = {
    '0xa9059cbb': 'transfer',
    '0x095ea7b3': 'approve',
    '0x23b872dd': 'transferFrom',
    '0x38ed1739': 'swapExactTokens',
    '0x7ff36ab5': 'swapExactETH',
    '0x3593564c': 'execute',
    '0xd0e30db0': 'deposit',
    '0x2e1a7d4d': 'withdraw',
    '0x40c10f19': 'mint'
  };
  return KNOWN_SELECTORS[selector] ?? selector;
}

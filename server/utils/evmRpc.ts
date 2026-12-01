import { createError } from 'h3';
import type {
  AddressDetail,
  BlockDetail,
  BlockSummary,
  ChainConfig,
  ChainSlug,
  FeedResponse,
  TokenTransfer,
  TransactionDetail,
  TransactionSummary
} from '#shared/types/explorer';
import { extractMethodId } from '#shared/utils/format';

const PUBLIC_RPC_URLS: Record<ChainSlug, readonly string[]> = {
  eth: ['https://ethereum-rpc.publicnode.com', 'https://eth.llamarpc.com', 'https://cloudflare-eth.com'],
  base: ['https://base-rpc.publicnode.com', 'https://mainnet.base.org'],
  arbitrum: ['https://arbitrum-one-rpc.publicnode.com', 'https://arb1.arbitrum.io/rpc'],
  polygon: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon-rpc.com'],
  bsc: ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org']
};

const BLOCKSCOUT_API_URLS: Partial<Record<ChainSlug, string>> = {
  eth: 'https://eth.blockscout.com/api/v2',
  base: 'https://base.blockscout.com/api/v2',
  arbitrum: 'https://arbitrum.blockscout.com/api/v2',
  polygon: 'https://polygon.blockscout.com/api/v2'
};

interface RpcRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: unknown[];
}

interface RpcResponse<T = unknown> {
  id: number;
  result?: T;
  error?: { code: number; message: string };
}

interface RawRpcTx {
  hash: string;
  blockNumber: string | null;
  blockHash?: string | null;
  from: string;
  to: string | null;
  value: string;
  gas: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  nonce: string;
  type?: string;
  input?: string;
}

interface RawRpcReceipt {
  status?: string;
  gasUsed?: string;
  effectiveGasPrice?: string;
}

interface RawRpcBlock {
  number: string;
  hash: string;
  parentHash: string;
  timestamp: string;
  miner: string;
  gasUsed: string;
  gasLimit: string;
  baseFeePerGas?: string;
  transactions: Array<string | RawRpcTx>;
}

interface BlockscoutTxItem {
  hash: string;
  block?: number;
  block_number?: number;
  timestamp?: string;
  from?: { hash?: string } | null;
  to?: { hash?: string } | null;
  value?: string;
  fee?: { value?: string } | null;
  gas_price?: string;
  gas_limit?: string;
  status?: string;
  result?: string;
  tx_types?: string[];
  method?: string | null;
  raw_input?: string | null;
}

interface BlockscoutTransferItem {
  transaction_hash?: string;
  tx_hash?: string;
  block_number?: number;
  timestamp?: string;
  from?: { hash?: string } | null;
  to?: { hash?: string } | null;
  total?: { value?: string; decimals?: string | number | null } | null;
  token?: {
    symbol?: string;
    name?: string;
    address?: string;
    address_hash?: string;
    decimals?: string | number | null;
  } | null;
}

export function hexToNumber(hex?: string | null): number {
  if (!hex) return 0;
  try {
    return Number(BigInt(hex));
  } catch {
    return 0;
  }
}

export function hexToBigInt(hex?: string | null): bigint {
  if (!hex) return BigInt(0);
  try {
    return BigInt(hex);
  } catch {
    return BigInt(0);
  }
}

export function formatBigIntUnits(raw: bigint, decimals = 18, maxFractionDigits = 8): string {
  const zero = BigInt(0);
  if (raw === zero) return '0';
  const negative = raw < zero;
  const abs = negative ? -raw : raw;
  const divisor = BigInt(10) ** BigInt(decimals);
  const whole = abs / divisor;
  const remainder = abs % divisor;

  if (remainder === zero || maxFractionDigits <= 0) {
    return `${negative ? '-' : ''}${whole.toString()}`;
  }

  const padded = remainder.toString().padStart(decimals, '0').slice(0, maxFractionDigits).replace(/0+$/, '');
  if (!padded) {
    return `${negative ? '-' : ''}${whole.toString()}`;
  }
  return `${negative ? '-' : ''}${whole.toString()}.${padded}`;
}

export function hexWeiToEthString(hex?: string | null, decimals = 8): string {
  return formatBigIntUnits(hexToBigInt(hex), 18, decimals);
}

export function hexWeiToGwei(hex?: string | null): number | null {
  if (!hex) return null;
  const wei = hexToBigInt(hex);
  const scaled = Number(wei) / 1e9;
  return Number.isFinite(scaled) ? Number(scaled.toFixed(4)) : null;
}

export function unixHexToIso(hex?: string | null): string {
  const sec = hexToNumber(hex);
  if (!sec) return new Date().toISOString();
  return new Date(sec * 1000).toISOString();
}

function getRpcUrlsForChain(slug: ChainSlug): string[] {
  const urls: string[] = [];
  try {
    const config = useRuntimeConfig();
    const overrideMap: Record<ChainSlug, unknown> = {
      eth: config.RPC_URL_ETH,
      base: config.RPC_URL_BASE,
      arbitrum: config.RPC_URL_ARBITRUM,
      polygon: config.RPC_URL_POLYGON,
      bsc: config.RPC_URL_BSC
    };
    const custom = String(overrideMap[slug] || '').trim();
    if (custom) urls.push(custom);
  } catch {
    // outside Nuxt runtime (e.g. unit tests)
  }

  urls.push(...PUBLIC_RPC_URLS[slug]);
  return urls;
}

export async function rpcBatchCall(
  chain: ChainSlug,
  calls: Array<{ method: string; params: unknown[] }>,
  fetchImpl: typeof fetch = fetch
): Promise<unknown[]> {
  const urls = getRpcUrlsForChain(chain);
  const payload: RpcRequest[] = calls.map((call, idx) => ({
    jsonrpc: '2.0',
    id: idx + 1,
    method: call.method,
    params: call.params
  }));

  let lastError = 'Unknown RPC error';

  for (const url of urls) {
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        lastError = `HTTP ${response.status} from ${url}`;
        continue;
      }

      const json = (await response.json()) as RpcResponse[] | RpcResponse;
      const list = Array.isArray(json) ? json : [json];
      const byId = new Map<number, RpcResponse>(list.map(item => [item.id, item]));

      const results: unknown[] = [];
      let rpcErrored = false;

      for (const req of payload) {
        const res = byId.get(req.id);
        if (!res) {
          lastError = `Missing JSON-RPC response for ${req.method}`;
          rpcErrored = true;
          break;
        }
        if (res.error) {
          lastError = `${req.method}: ${res.error.message}`;
          rpcErrored = true;
          break;
        }
        results.push(res.result);
      }

      if (!rpcErrored) {
        return results;
      }
    } catch (error: unknown) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }

  throw createError({
    statusCode: 502,
    statusMessage: `Unable to fetch live data from ${chain} RPC endpoints (${lastError}).`
  });
}

function mapRpcBlock(raw: RawRpcBlock): BlockSummary {
  return {
    number: hexToNumber(raw.number),
    hash: raw.hash || '',
    parentHash: raw.parentHash || '',
    timestamp: unixHexToIso(raw.timestamp),
    miner: raw.miner || '',
    gasUsed: hexToNumber(raw.gasUsed),
    gasLimit: hexToNumber(raw.gasLimit),
    baseFeeGwei: hexWeiToGwei(raw.baseFeePerGas),
    txCount: Array.isArray(raw.transactions) ? raw.transactions.length : 0
  };
}

function mapRpcTx(
  tx: RawRpcTx,
  timestamp: string,
  receipt?: RawRpcReceipt | null
): TransactionSummary {
  const gasLimit = hexToNumber(tx.gas);
  const gasPriceHex = receipt?.effectiveGasPrice || tx.gasPrice || tx.maxFeePerGas || '0x0';
  const gasUsedForFee = receipt?.gasUsed ? hexToBigInt(receipt.gasUsed) : BigInt(gasLimit);
  const feeWei = gasUsedForFee * hexToBigInt(gasPriceHex);
  const input = tx.input || '0x';

  return {
    hash: tx.hash,
    blockNumber: hexToNumber(tx.blockNumber),
    timestamp,
    from: tx.from || '',
    to: tx.to || null,
    value: hexWeiToEthString(tx.value, 6),
    valueUsd: null,
    fee: formatBigIntUnits(feeWei, 18, 8),
    gasPriceGwei: hexWeiToGwei(gasPriceHex),
    gasLimit,
    success: receipt?.status !== undefined ? receipt.status === '0x1' : true,
    type: tx.type ? hexToNumber(tx.type) : null,
    methodId: extractMethodId(input)
  };
}

export async function fetchRpcFeed(
  chain: ChainConfig,
  fetchImpl: typeof fetch = fetch
): Promise<FeedResponse> {
  const [headHex, gasPriceHex] = (await rpcBatchCall(
    chain.slug,
    [
      { method: 'eth_blockNumber', params: [] },
      { method: 'eth_gasPrice', params: [] }
    ],
    fetchImpl
  )) as [string, string];

  const headNum = hexToNumber(headHex);
  const blockCount = 10;
  const blockCalls = Array.from({ length: blockCount }, (_, idx) => {
    const num = Math.max(0, headNum - idx);
    // Hydrate full transactions on the latest 2 blocks so we always get fresh transactions
    return {
      method: 'eth_getBlockByNumber',
      params: [`0x${num.toString(16)}`, idx < 2]
    };
  });

  const rawBlocks = (await rpcBatchCall(chain.slug, blockCalls, fetchImpl)) as Array<RawRpcBlock | null>;
  const validBlocks = rawBlocks.filter((b): b is RawRpcBlock => Boolean(b && b.number));

  const blocks = validBlocks.map(mapRpcBlock);
  const transactions: TransactionSummary[] = [];

  for (const rawBlock of validBlocks.slice(0, 2)) {
    const ts = unixHexToIso(rawBlock.timestamp);
    for (const item of rawBlock.transactions) {
      if (typeof item === 'object' && item !== null) {
        transactions.push(mapRpcTx(item, ts));
        if (transactions.length >= 15) break;
      }
    }
    if (transactions.length >= 15) break;
  }

  const gasSamples = blocks
    .map(b => b.baseFeeGwei)
    .filter((v): v is number => v !== null);
  const avgGasPriceGwei = gasSamples.length > 0
    ? Number((gasSamples.reduce((a, b) => a + b, 0) / gasSamples.length).toFixed(2))
    : hexWeiToGwei(gasPriceHex);

  return {
    network: chain.slug,
    latestBlockNumber: blocks[0]?.number ?? headNum,
    avgGasPriceGwei,
    latestBlockTime: blocks[0]?.timestamp ?? new Date().toISOString(),
    blocks,
    transactions,
    isMock: false,
    fetchedAt: new Date().toISOString()
  };
}

export async function fetchRpcBlockDetail(
  chain: ChainConfig,
  blockNumber: number,
  fetchImpl: typeof fetch = fetch
): Promise<BlockDetail> {
  const [rawBlock] = (await rpcBatchCall(
    chain.slug,
    [{ method: 'eth_getBlockByNumber', params: [`0x${blockNumber.toString(16)}`, true] }],
    fetchImpl
  )) as [RawRpcBlock | null];

  if (!rawBlock) {
    throw createError({
      statusCode: 404,
      statusMessage: `Block #${blockNumber} was not found on ${chain.name}.`
    });
  }

  const ts = unixHexToIso(rawBlock.timestamp);
  const transactions = rawBlock.transactions
    .filter((item): item is RawRpcTx => typeof item === 'object' && item !== null)
    .slice(0, 50)
    .map(tx => mapRpcTx(tx, ts));

  return {
    ...mapRpcBlock(rawBlock),
    network: chain.slug,
    transactions,
    isMock: false
  };
}

export async function fetchRpcTransactionDetail(
  chain: ChainConfig,
  hash: string,
  fetchImpl: typeof fetch = fetch
): Promise<TransactionDetail> {
  const [rawTx, rawReceipt] = (await rpcBatchCall(
    chain.slug,
    [
      { method: 'eth_getTransactionByHash', params: [hash] },
      { method: 'eth_getTransactionReceipt', params: [hash] }
    ],
    fetchImpl
  )) as [RawRpcTx | null, RawRpcReceipt | null];

  if (!rawTx) {
    throw createError({
      statusCode: 404,
      statusMessage: `Transaction ${hash} was not found on ${chain.name}.`
    });
  }

  let timestamp = new Date().toISOString();
  if (rawTx.blockNumber) {
    const [rawBlock] = (await rpcBatchCall(
      chain.slug,
      [{ method: 'eth_getBlockByNumber', params: [rawTx.blockNumber, false] }],
      fetchImpl
    )) as [RawRpcBlock | null];
    if (rawBlock?.timestamp) {
      timestamp = unixHexToIso(rawBlock.timestamp);
    }
  }

  const base = mapRpcTx(rawTx, timestamp, rawReceipt);
  const inputData = rawTx.input || '0x';

  return {
    ...base,
    network: chain.slug,
    blockHash: rawTx.blockHash || '',
    nonce: hexToNumber(rawTx.nonce),
    gasUsed: rawReceipt?.gasUsed ? hexToNumber(rawReceipt.gasUsed) : null,
    feeUsd: null,
    burntFee: null,
    inputData,
    faultError: base.success ? null : 'Transaction reverted on-chain',
    endError: null,
    isMock: false
  };
}

async function fetchBlockscoutJson<T>(url: string, fetchImpl: typeof fetch): Promise<T | null> {
  try {
    const res = await fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function mapBlockscoutTx(item: BlockscoutTxItem): TransactionSummary {
  const input = item.raw_input || '0x';
  const valueWei = item.value ? BigInt(item.value) : BigInt(0);
  const feeWei = item.fee?.value ? BigInt(item.fee.value) : BigInt(0);
  const gasPriceNum = item.gas_price ? Number(BigInt(item.gas_price)) / 1e9 : null;
  const success = item.status ? item.status === 'ok' : (item.result ? item.result === 'success' : true);

  return {
    hash: item.hash,
    blockNumber: item.block_number ?? item.block ?? 0,
    timestamp: item.timestamp || new Date().toISOString(),
    from: item.from?.hash || '',
    to: item.to?.hash || null,
    value: formatBigIntUnits(valueWei, 18, 6),
    valueUsd: null,
    fee: formatBigIntUnits(feeWei, 18, 8),
    gasPriceGwei: gasPriceNum !== null && Number.isFinite(gasPriceNum) ? Number(gasPriceNum.toFixed(2)) : null,
    gasLimit: item.gas_limit ? Number(item.gas_limit) : 0,
    success,
    type: null,
    methodId: item.method || extractMethodId(input)
  };
}

function mapBlockscoutTransfer(item: BlockscoutTransferItem): TokenTransfer {
  const decimalsRaw = item.total?.decimals ?? item.token?.decimals;
  const decimals = decimalsRaw !== null && decimalsRaw !== undefined ? Number(decimalsRaw) : 18;
  const safeDecimals = Number.isFinite(decimals) && decimals >= 0 && decimals <= 36 ? decimals : 18;
  const rawVal = item.total?.value ? BigInt(item.total.value) : BigInt(0);

  return {
    txHash: item.transaction_hash || item.tx_hash || '',
    blockNumber: item.block_number ?? 0,
    timestamp: item.timestamp || new Date().toISOString(),
    sender: item.from?.hash || '',
    receiver: item.to?.hash || '',
    amount: formatBigIntUnits(rawVal, safeDecimals, 6),
    amountUsd: null,
    tokenSymbol: item.token?.symbol || 'ERC20',
    tokenName: item.token?.name || item.token?.symbol || 'Token',
    tokenContract: item.token?.address || item.token?.address_hash || '',
    decimals: safeDecimals
  };
}

export async function fetchRpcAddressDetail(
  chain: ChainConfig,
  address: string,
  fetchImpl: typeof fetch = fetch
): Promise<AddressDetail> {
  const blockscoutBase = BLOCKSCOUT_API_URLS[chain.slug];

  const [rpcResult, txPayload, transferPayload] = await Promise.all([
    rpcBatchCall(
      chain.slug,
      [{ method: 'eth_getBalance', params: [address, 'latest'] }],
      fetchImpl
    ),
    blockscoutBase
      ? fetchBlockscoutJson<{ items?: BlockscoutTxItem[] }>(`${blockscoutBase}/addresses/${address}/transactions`, fetchImpl)
      : Promise.resolve(null),
    blockscoutBase
      ? fetchBlockscoutJson<{ items?: BlockscoutTransferItem[] }>(`${blockscoutBase}/addresses/${address}/token-transfers?type=ERC-20`, fetchImpl)
      : Promise.resolve(null)
  ]);

  const balanceHex = (rpcResult as [string])[0];
  const transactions = (txPayload?.items || []).slice(0, 25).map(mapBlockscoutTx);
  const tokenTransfers = (transferPayload?.items || []).slice(0, 25).map(mapBlockscoutTransfer);

  return {
    network: chain.slug,
    address,
    nativeBalance: hexWeiToEthString(balanceHex, 6),
    nativeSymbol: chain.nativeSymbol,
    transactions,
    tokenTransfers,
    isMock: false
  };
}

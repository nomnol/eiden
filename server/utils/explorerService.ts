import { createError } from 'h3';
import type {
  AddressDetail,
  BlockDetail,
  BlockSummary,
  ChainConfig,
  FeedResponse,
  TokenTransfer,
  TransactionDetail,
  TransactionSummary
} from '#shared/types/explorer';
import { normalizeChainSlug, resolveChain } from '#shared/utils/chains';
import { extractMethodId, weiToGwei } from '#shared/utils/format';
import {
  buildAddressDetailQuery,
  buildBlockDetailQuery,
  buildLatestFeedQuery,
  buildTransactionDetailQuery
} from '../queries/evm';
import {
  executeBitquery,
  getBitqueryConfig,
  type BitqueryRuntimeOptions
} from './bitquery';
import { withCache } from './cache';
import {
  fetchRpcAddressDetail,
  fetchRpcBlockDetail,
  fetchRpcFeed,
  fetchRpcTransactionDetail
} from './evmRpc';
import {
  getMockAddressDetail,
  getMockBlockDetail,
  getMockFeed,
  getMockTransactionDetail
} from './mockData';

const BLOCK_NUMBER_RE = /^\d{1,12}$/;
const TX_HASH_RE = /^0x[a-fA-F0-9]{64}$/;
const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

export interface ExplorerServiceDeps {
  config?: BitqueryRuntimeOptions;
  execute?: typeof executeBitquery;
  fetchImpl?: typeof fetch;
}

interface RawBlockRow {
  Block?: {
    Number?: string | number;
    Hash?: string;
    ParentHash?: string;
    Time?: string;
    Coinbase?: string;
    GasUsed?: string | number;
    GasLimit?: string | number;
    BaseFee?: string | number;
    TxCount?: string | number;
  };
}

interface RawTxRow {
  Block?: {
    Number?: string | number;
    Hash?: string;
    Time?: string;
  };
  Transaction?: {
    Hash?: string;
    From?: string;
    To?: string | null;
    Value?: string | number;
    ValueInUSD?: string | number | null;
    Gas?: string | number;
    GasPrice?: string | number;
    Nonce?: string | number;
    Type?: string | number | null;
    Data?: string | null;
  };
  TransactionStatus?: {
    Success?: boolean;
    FaultError?: string | null;
    EndError?: string | null;
  };
  Fee?: {
    SenderFee?: string | number;
    SenderFeeInUSD?: string | number | null;
    EffectiveGasPrice?: string | number;
    Burnt?: string | number | null;
    GasRefund?: string | number | null;
  };
}

interface RawTransferRow {
  Block?: {
    Number?: string | number;
    Time?: string;
  };
  Transaction?: {
    Hash?: string;
  };
  Transfer?: {
    Sender?: string;
    Receiver?: string;
    Amount?: string | number;
    AmountInUSD?: string | number | null;
    Currency?: {
      Symbol?: string;
      Name?: string;
      SmartContract?: string;
      Decimals?: number | null;
    };
  };
}

interface RawBalanceRow {
  balance?: string | number | null;
}

function toNum(val: string | number | null | undefined, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toNullableNum(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : null;
}

export function assertValidChain(rawNetwork?: string): ChainConfig {
  const slug = normalizeChainSlug(rawNetwork);
  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: `Unsupported network "${rawNetwork || ''}". Supported chains: eth, base, arbitrum, polygon, bsc.`
    });
  }
  return resolveChain(slug);
}

function mapBlockRow(row: RawBlockRow): BlockSummary {
  const b = row.Block || {};
  return {
    number: toNum(b.Number),
    hash: String(b.Hash || ''),
    parentHash: String(b.ParentHash || ''),
    timestamp: String(b.Time || ''),
    miner: String(b.Coinbase || ''),
    gasUsed: toNum(b.GasUsed),
    gasLimit: toNum(b.GasLimit),
    baseFeeGwei: weiToGwei(b.BaseFee),
    txCount: toNum(b.TxCount)
  };
}

function mapTxRow(row: RawTxRow): TransactionSummary {
  const tx = row.Transaction || {};
  const fee = row.Fee || {};
  const input = tx.Data ? String(tx.Data) : '0x';

  return {
    hash: String(tx.Hash || ''),
    blockNumber: toNum(row.Block?.Number),
    timestamp: String(row.Block?.Time || ''),
    from: String(tx.From || ''),
    to: tx.To ? String(tx.To) : null,
    value: String(tx.Value ?? '0'),
    valueUsd: toNullableNum(tx.ValueInUSD),
    fee: String(fee.SenderFee ?? '0'),
    gasPriceGwei: weiToGwei(fee.EffectiveGasPrice ?? tx.GasPrice),
    gasLimit: toNum(tx.Gas),
    success: row.TransactionStatus?.Success ?? true,
    type: toNullableNum(tx.Type),
    methodId: extractMethodId(input)
  };
}

function mapTransferRow(row: RawTransferRow): TokenTransfer {
  const t = row.Transfer || {};
  const c = t.Currency || {};
  return {
    txHash: String(row.Transaction?.Hash || ''),
    blockNumber: toNum(row.Block?.Number),
    timestamp: String(row.Block?.Time || ''),
    sender: String(t.Sender || ''),
    receiver: String(t.Receiver || ''),
    amount: String(t.Amount ?? '0'),
    amountUsd: toNullableNum(t.AmountInUSD),
    tokenSymbol: String(c.Symbol || 'ERC20'),
    tokenName: String(c.Name || c.Symbol || 'Token'),
    tokenContract: String(c.SmartContract || ''),
    decimals: c.Decimals ?? null
  };
}

export async function fetchFeed(
  rawNetwork?: string,
  deps: ExplorerServiceDeps = {}
): Promise<FeedResponse> {
  const chain = assertValidChain(rawNetwork);
  const cfg = deps.config ?? getBitqueryConfig();

  if (cfg.mockMode) {
    return getMockFeed(chain.slug, true);
  }

  const cacheKey = `feed:${cfg.provider}:${chain.slug}:${cfg.dataset}`;
  return withCache(cacheKey, 5000, async () => {
    if (cfg.provider === 'rpc') {
      return fetchRpcFeed(chain, deps.fetchImpl);
    }

    const query = buildLatestFeedQuery(chain.bitqueryNetwork, cfg.dataset, 10, 15);
    const run = deps.execute ?? executeBitquery;
    const data = await run<{ EVM?: { Blocks?: RawBlockRow[]; Transactions?: RawTxRow[] } }>(
      query,
      {},
      cfg
    );

    const blocks = (data.EVM?.Blocks || []).map(mapBlockRow);
    const transactions = (data.EVM?.Transactions || []).map(mapTxRow);
    const gasSamples = blocks
      .map(b => b.baseFeeGwei)
      .filter((v): v is number => v !== null);
    const avgGasPriceGwei = gasSamples.length > 0
      ? Number((gasSamples.reduce((a, b) => a + b, 0) / gasSamples.length).toFixed(2))
      : transactions[0]?.gasPriceGwei ?? null;

    return {
      network: chain.slug,
      latestBlockNumber: blocks[0]?.number ?? transactions[0]?.blockNumber ?? null,
      avgGasPriceGwei,
      latestBlockTime: blocks[0]?.timestamp ?? transactions[0]?.timestamp ?? null,
      blocks,
      transactions,
      isMock: false,
      fetchedAt: new Date().toISOString()
    };
  });
}

export async function fetchBlockDetail(
  rawNetwork?: string,
  rawBlockNumber?: string,
  deps: ExplorerServiceDeps = {}
): Promise<BlockDetail> {
  const chain = assertValidChain(rawNetwork);
  const blockStr = (rawBlockNumber || '').trim();

  if (!BLOCK_NUMBER_RE.test(blockStr)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid block number "${blockStr}". Expected a non-negative integer.`
    });
  }

  const blockNum = Number.parseInt(blockStr, 10);
  const cfg = deps.config ?? getBitqueryConfig();

  if (cfg.mockMode) {
    return getMockBlockDetail(chain.slug, blockNum);
  }

  const cacheKey = `block:${cfg.provider}:${chain.slug}:${cfg.dataset}:${blockNum}`;
  return withCache(cacheKey, 60000, async () => {
    if (cfg.provider === 'rpc') {
      return fetchRpcBlockDetail(chain, blockNum, deps.fetchImpl);
    }

    const query = buildBlockDetailQuery(chain.bitqueryNetwork, cfg.dataset, 50);
    const run = deps.execute ?? executeBitquery;
    const data = await run<{ EVM?: { Blocks?: RawBlockRow[]; Transactions?: RawTxRow[] } }>(
      query,
      { blockNumber: String(blockNum) },
      cfg
    );

    const firstBlock = data.EVM?.Blocks?.[0];
    if (!firstBlock) {
      throw createError({
        statusCode: 404,
        statusMessage: `Block #${blockNum} was not found on ${chain.name}.`
      });
    }

    return {
      ...mapBlockRow(firstBlock),
      network: chain.slug,
      transactions: (data.EVM?.Transactions || []).map(mapTxRow),
      isMock: false
    };
  });
}

export async function fetchTransactionDetail(
  rawNetwork?: string,
  rawHash?: string,
  deps: ExplorerServiceDeps = {}
): Promise<TransactionDetail> {
  const chain = assertValidChain(rawNetwork);
  const hash = (rawHash || '').trim().toLowerCase();

  if (!TX_HASH_RE.test(hash)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid transaction hash "${rawHash || ''}". Expected a 66-character 0x hex string.`
    });
  }

  const cfg = deps.config ?? getBitqueryConfig();

  if (cfg.mockMode) {
    return getMockTransactionDetail(chain.slug, hash);
  }

  const cacheKey = `tx:${cfg.provider}:${chain.slug}:${cfg.dataset}:${hash}`;
  return withCache(cacheKey, 60000, async () => {
    if (cfg.provider === 'rpc') {
      return fetchRpcTransactionDetail(chain, hash, deps.fetchImpl);
    }

    const query = buildTransactionDetailQuery(chain.bitqueryNetwork, cfg.dataset);
    const run = deps.execute ?? executeBitquery;
    const data = await run<{ EVM?: { Transactions?: RawTxRow[] } }>(
      query,
      { hash },
      cfg
    );

    const row = data.EVM?.Transactions?.[0];
    if (!row) {
      throw createError({
        statusCode: 404,
        statusMessage: `Transaction ${hash} was not found on ${chain.name}.`
      });
    }

    const base = mapTxRow(row);
    const inputData = row.Transaction?.Data ? String(row.Transaction.Data) : '0x';

    return {
      ...base,
      network: chain.slug,
      blockHash: String(row.Block?.Hash || ''),
      nonce: toNum(row.Transaction?.Nonce),
      gasUsed: null,
      feeUsd: toNullableNum(row.Fee?.SenderFeeInUSD),
      burntFee: row.Fee?.Burnt !== undefined && row.Fee?.Burnt !== null ? String(row.Fee.Burnt) : null,
      inputData,
      faultError: row.TransactionStatus?.FaultError || null,
      endError: row.TransactionStatus?.EndError || null,
      isMock: false
    };
  });
}

export async function fetchAddressDetail(
  rawNetwork?: string,
  rawAddress?: string,
  deps: ExplorerServiceDeps = {}
): Promise<AddressDetail> {
  const chain = assertValidChain(rawNetwork);
  const address = (rawAddress || '').trim().toLowerCase();

  if (!ADDRESS_RE.test(address)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid EVM address "${rawAddress || ''}". Expected a 42-character 0x hex address.`
    });
  }

  const cfg = deps.config ?? getBitqueryConfig();

  if (cfg.mockMode) {
    return getMockAddressDetail(chain.slug, address);
  }

  const cacheKey = `address:${cfg.provider}:${chain.slug}:${cfg.dataset}:${address}`;
  return withCache(cacheKey, 10000, async () => {
    if (cfg.provider === 'rpc') {
      return fetchRpcAddressDetail(chain, address, deps.fetchImpl);
    }

    const query = buildAddressDetailQuery(chain.bitqueryNetwork, cfg.dataset, 25, 25);
    const run = deps.execute ?? executeBitquery;
    const data = await run<{
      EVM?: {
        BalanceUpdates?: RawBalanceRow[];
        Transactions?: RawTxRow[];
        Transfers?: RawTransferRow[];
      };
    }>(
      query,
      { address },
      cfg
    );

    const rawBalance = data.EVM?.BalanceUpdates?.[0]?.balance;

    return {
      network: chain.slug,
      address,
      nativeBalance: rawBalance !== undefined && rawBalance !== null ? String(rawBalance) : '0',
      nativeSymbol: chain.nativeSymbol,
      transactions: (data.EVM?.Transactions || []).map(mapTxRow),
      tokenTransfers: (data.EVM?.Transfers || []).map(mapTransferRow),
      isMock: false
    };
  });
}

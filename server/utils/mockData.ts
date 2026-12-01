import type {
  AddressDetail,
  BlockDetail,
  BlockSummary,
  ChainSlug,
  FeedResponse,
  TokenTransfer,
  TransactionDetail,
  TransactionSummary
} from '#shared/types/explorer';
import { resolveChain } from '#shared/utils/chains';
import { extractMethodId } from '#shared/utils/format';

const CHAIN_BASE_HEIGHT: Record<ChainSlug, number> = {
  eth: 21450820,
  base: 24910400,
  arbitrum: 289401200,
  polygon: 66180900,
  bsc: 45120300
};

const CHAIN_BASE_GAS: Record<ChainSlug, number> = {
  eth: 14.8,
  base: 0.04,
  arbitrum: 0.1,
  polygon: 32.5,
  bsc: 1.2
};

const MOCK_TOKENS: ReadonlyArray<{ symbol: string; name: string; contract: string; decimals: number }> = [
  { symbol: 'USDC', name: 'USD Coin', contract: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6 },
  { symbol: 'WETH', name: 'Wrapped Ether', contract: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2', decimals: 18 },
  { symbol: 'USDT', name: 'Tether USD', contract: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6 },
  { symbol: 'LINK', name: 'Chainlink Token', contract: '0x514910771af9ca656af840dff83e8264ecf986ca', decimals: 18 }
];

const MOCK_SELECTORS = [
  '0x',
  '0xa9059cbb0000000000000000000000007a250d5630b4cf539739df2c5dacb4c659f2488d',
  '0x3593564c0000000000000000000000000000000000000000000000000000000000000060',
  '0x095ea7b300000000000000000000000068b3465833fb72a70ecdf485e0e4c7bd8665fc45'
];

let pollTick = 0;

function seededHex(seed: number, length: number): string {
  let out = '0x';
  let state = Math.abs(seed * 2654435761 + 1013904223) >>> 0;
  for (let i = 0; i < length; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    out += ((state >>> 28) & 0xf).toString(16);
  }
  return out;
}

function makeMockBlock(chain: ChainSlug, number: number, ageSec: number): BlockSummary {
  const baseGas = CHAIN_BASE_GAS[chain];
  const gasLimit = 30_000_000;
  const gasUsed = 12_000_000 + ((number * 7919) % 16_500_000);
  const txCount = 85 + ((number * 37) % 180);

  return {
    number,
    hash: seededHex(number * 13 + chain.length, 64),
    parentHash: seededHex((number - 1) * 13 + chain.length, 64),
    timestamp: new Date(Date.now() - ageSec * 1000).toISOString(),
    miner: seededHex(number * 7 + 99, 40),
    gasUsed,
    gasLimit,
    baseFeeGwei: Number((baseGas + ((number % 9) - 4) * 0.15).toFixed(2)),
    txCount
  };
}

function makeMockTx(
  chain: ChainSlug,
  blockNumber: number,
  index: number,
  ageSec: number,
  overrideAddress?: string
): TransactionSummary {
  const seed = blockNumber * 100 + index + chain.length * 17;
  const input = MOCK_SELECTORS[index % MOCK_SELECTORS.length]!;
  const isOutgoing = index % 2 === 0;
  const from = overrideAddress && isOutgoing ? overrideAddress : seededHex(seed * 3, 40);
  const to = overrideAddress && !isOutgoing ? overrideAddress : seededHex(seed * 5 + 1, 40);
  const value = (((seed % 420) + 1) / 100).toFixed(4);
  const gasPriceGwei = Number((CHAIN_BASE_GAS[chain] + (index % 5) * 0.4).toFixed(2));
  const gasLimit = input === '0x' ? 21000 : 145000 + (index % 4) * 25000;
  const fee = ((gasLimit * gasPriceGwei) / 1e9).toFixed(6);

  return {
    hash: seededHex(seed * 19, 64),
    blockNumber,
    timestamp: new Date(Date.now() - ageSec * 1000).toISOString(),
    from,
    to,
    value,
    valueUsd: Number((Number(value) * 3150).toFixed(2)),
    fee,
    gasPriceGwei,
    gasLimit,
    success: index % 11 !== 10,
    type: 2,
    methodId: extractMethodId(input)
  };
}

export function getMockFeed(chain: ChainSlug, advanceTick = true): FeedResponse {
  if (advanceTick) {
    pollTick += 1;
  }

  const config = resolveChain(chain);
  const head = CHAIN_BASE_HEIGHT[chain] + pollTick;
  const blockIntervalSec = Math.max(2, Math.round(config.pollIntervalMs / 1000));

  const blocks: BlockSummary[] = Array.from({ length: 10 }, (_, idx) =>
    makeMockBlock(chain, head - idx, idx * blockIntervalSec)
  );

  const transactions: TransactionSummary[] = Array.from({ length: 15 }, (_, idx) =>
    makeMockTx(chain, head - Math.floor(idx / 3), idx, Math.floor(idx / 3) * blockIntervalSec + (idx % 3))
  );

  return {
    network: chain,
    latestBlockNumber: head,
    avgGasPriceGwei: blocks[0]?.baseFeeGwei ?? CHAIN_BASE_GAS[chain],
    latestBlockTime: blocks[0]?.timestamp ?? new Date().toISOString(),
    blocks,
    transactions,
    isMock: true,
    fetchedAt: new Date().toISOString()
  };
}

export function getMockBlockDetail(chain: ChainSlug, blockNumber: number): BlockDetail {
  const block = makeMockBlock(chain, blockNumber, 24);
  const transactions = Array.from({ length: 16 }, (_, idx) =>
    makeMockTx(chain, blockNumber, idx, 24)
  );

  return {
    ...block,
    network: chain,
    transactions,
    isMock: true
  };
}

export function getMockTransactionDetail(chain: ChainSlug, hash: string): TransactionDetail {
  const blockNumber = CHAIN_BASE_HEIGHT[chain];
  const seed = Number.parseInt(hash.slice(2, 10), 16) || 42;
  const base = makeMockTx(chain, blockNumber, seed % 12, 48);
  const inputData = MOCK_SELECTORS[seed % MOCK_SELECTORS.length]!;

  return {
    ...base,
    hash: hash.toLowerCase(),
    network: chain,
    blockHash: seededHex(blockNumber * 13 + chain.length, 64),
    nonce: 12 + (seed % 400),
    gasUsed: Math.round(base.gasLimit * 0.72),
    feeUsd: Number((Number(base.fee) * 3150).toFixed(2)),
    burntFee: (Number(base.fee) * 0.78).toFixed(6),
    inputData,
    methodId: extractMethodId(inputData),
    faultError: base.success ? null : 'execution reverted',
    endError: null,
    isMock: true
  };
}

export function getMockAddressDetail(chain: ChainSlug, address: string): AddressDetail {
  const config = resolveChain(chain);
  const normalized = address.toLowerCase();
  const seed = Number.parseInt(normalized.slice(2, 10), 16) || 100;
  const head = CHAIN_BASE_HEIGHT[chain];

  const transactions = Array.from({ length: 12 }, (_, idx) =>
    makeMockTx(chain, head - idx * 3, idx, idx * 45 + 15, normalized)
  );

  const tokenTransfers: TokenTransfer[] = Array.from({ length: 8 }, (_, idx) => {
    const token = MOCK_TOKENS[idx % MOCK_TOKENS.length]!;
    const incoming = idx % 2 === 0;
    const counterparty = seededHex((seed + idx) * 11, 40);
    const amount = (((seed + idx * 137) % 9500) / 10 + 12.5).toFixed(2);

    return {
      txHash: seededHex((seed + idx) * 29, 64),
      blockNumber: head - idx * 5,
      timestamp: new Date(Date.now() - (idx * 90 + 30) * 1000).toISOString(),
      sender: incoming ? counterparty : normalized,
      receiver: incoming ? normalized : counterparty,
      amount,
      amountUsd: token.symbol === 'USDC' || token.symbol === 'USDT' ? Number(amount) : Number((Number(amount) * 18.5).toFixed(2)),
      tokenSymbol: token.symbol,
      tokenName: token.name,
      tokenContract: token.contract,
      decimals: token.decimals
    };
  });

  return {
    network: chain,
    address: normalized,
    nativeBalance: (((seed % 25000) / 1000) + 1.245).toFixed(4),
    nativeSymbol: config.nativeSymbol,
    transactions,
    tokenTransfers,
    isMock: true
  };
}

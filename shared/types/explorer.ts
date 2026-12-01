export type ChainSlug = 'eth' | 'base' | 'arbitrum' | 'polygon' | 'bsc';

export type BitqueryEvmNetwork = 'eth' | 'base' | 'arbitrum' | 'matic' | 'bsc';

export interface ChainConfig {
  slug: ChainSlug;
  name: string;
  shortName: string;
  nativeSymbol: string;
  bitqueryNetwork: BitqueryEvmNetwork;
  pollIntervalMs: number;
  accentColor: string;
}

export interface BlockSummary {
  number: number;
  hash: string;
  parentHash: string;
  timestamp: string;
  miner: string;
  gasUsed: number;
  gasLimit: number;
  baseFeeGwei: number | null;
  txCount: number;
}

export interface TransactionSummary {
  hash: string;
  blockNumber: number;
  timestamp: string;
  from: string;
  to: string | null;
  value: string;
  valueUsd: number | null;
  fee: string;
  gasPriceGwei: number | null;
  gasLimit: number;
  success: boolean;
  type: number | null;
  methodId: string;
}

export interface BlockDetail extends BlockSummary {
  network: ChainSlug;
  transactions: TransactionSummary[];
  isMock: boolean;
}

export interface TransactionDetail extends TransactionSummary {
  network: ChainSlug;
  blockHash: string;
  nonce: number;
  gasUsed: number | null;
  feeUsd: number | null;
  burntFee: string | null;
  inputData: string;
  faultError: string | null;
  endError: string | null;
  isMock: boolean;
}

export interface TokenTransfer {
  txHash: string;
  blockNumber: number;
  timestamp: string;
  sender: string;
  receiver: string;
  amount: string;
  amountUsd: number | null;
  tokenSymbol: string;
  tokenName: string;
  tokenContract: string;
  decimals: number | null;
}

export interface AddressDetail {
  network: ChainSlug;
  address: string;
  nativeBalance: string;
  nativeSymbol: string;
  transactions: TransactionSummary[];
  tokenTransfers: TokenTransfer[];
  isMock: boolean;
}

export interface FeedResponse {
  network: ChainSlug;
  latestBlockNumber: number | null;
  avgGasPriceGwei: number | null;
  latestBlockTime: string | null;
  blocks: BlockSummary[];
  transactions: TransactionSummary[];
  isMock: boolean;
  fetchedAt: string;
}

export type SearchResultKind = 'block' | 'tx' | 'address' | 'invalid';

export interface SearchResult {
  kind: SearchResultKind;
  value: string;
  targetPath: string | null;
  error?: string;
}

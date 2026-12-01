import { beforeEach, describe, expect, it, vi } from 'vitest';
import { executeBitquery, type BitqueryRuntimeOptions } from '../../server/utils/bitquery';
import { clearServerCache } from '../../server/utils/cache';
import { formatBigIntUnits, hexWeiToEthString } from '../../server/utils/evmRpc';
import {
  fetchAddressDetail,
  fetchBlockDetail,
  fetchFeed,
  fetchTransactionDetail
} from '../../server/utils/explorerService';

const mockConfig: BitqueryRuntimeOptions = {
  provider: 'rpc',
  accessToken: 'test-token',
  endpoint: 'https://streaming.bitquery.io/graphql',
  dataset: 'realtime',
  mockMode: true
};

const rpcConfig: BitqueryRuntimeOptions = {
  provider: 'rpc',
  accessToken: '',
  endpoint: 'https://streaming.bitquery.io/graphql',
  dataset: 'realtime',
  mockMode: false
};

const bitqueryConfig: BitqueryRuntimeOptions = {
  provider: 'bitquery',
  accessToken: 'test-token',
  endpoint: 'https://streaming.bitquery.io/graphql',
  dataset: 'realtime',
  mockMode: false
};

describe('server explorer service', () => {
  beforeEach(() => {
    clearServerCache();
  });

  it('returns deterministic mock data when MOCK_MODE is enabled', async () => {
    const feed = await fetchFeed('eth', { config: mockConfig });
    expect(feed.network).toBe('eth');
    expect(feed.isMock).toBe(true);
    expect(feed.blocks.length).toBe(10);
    expect(feed.transactions.length).toBe(15);

    const block = await fetchBlockDetail('polygon', '66180900', { config: mockConfig });
    expect(block.network).toBe('polygon');
    expect(block.number).toBe(66180900);
    expect(block.transactions.length).toBeGreaterThan(0);

    const sampleTx = '0x' + 'a'.repeat(64);
    const tx = await fetchTransactionDetail('base', sampleTx, { config: mockConfig });
    expect(tx.hash).toBe(sampleTx);
    expect(tx.network).toBe('base');

    const sampleAddr = '0x' + 'b'.repeat(40);
    const addr = await fetchAddressDetail('bsc', sampleAddr, { config: mockConfig });
    expect(addr.nativeSymbol).toBe('BNB');
    expect(addr.transactions.length).toBeGreaterThan(0);
    expect(addr.tokenTransfers.length).toBeGreaterThan(0);
  });

  it('rejects invalid networks, block numbers, hashes, and addresses with 400', async () => {
    await expect(fetchFeed('invalid', { config: mockConfig })).rejects.toMatchObject({ statusCode: 400 });
    await expect(fetchBlockDetail('eth', 'abc', { config: mockConfig })).rejects.toMatchObject({ statusCode: 400 });
    await expect(fetchTransactionDetail('eth', '0x1234', { config: mockConfig })).rejects.toMatchObject({ statusCode: 400 });
    await expect(fetchAddressDetail('eth', '0x1234', { config: mockConfig })).rejects.toMatchObject({ statusCode: 400 });
  });

  it('fetches live feed and transaction details via free EVM JSON-RPC provider', async () => {
    const sampleTxHash = '0x' + '4'.repeat(64);
    const sampleFrom = '0x' + '5'.repeat(40);
    const sampleTo = '0x' + '6'.repeat(40);
    const mockFetch = vi.fn().mockImplementation(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '[]')) as Array<{ id: number; method: string; params: unknown[] }>;
      const responses = body.map((req) => {
        if (req.method === 'eth_blockNumber') return { id: req.id, result: '0x1482000' };
        if (req.method === 'eth_gasPrice') return { id: req.id, result: '0x3b9aca00' };
        if (req.method === 'eth_getBlockByNumber') {
          return {
            id: req.id,
            result: {
              number: req.params[0],
              hash: '0x' + '1'.repeat(64),
              parentHash: '0x' + '2'.repeat(64),
              timestamp: '0x692d9c00',
              miner: '0x' + '3'.repeat(40),
              gasUsed: '0xe4e1c0',
              gasLimit: '0x1c9c380',
              baseFeePerGas: '0x2cb417800',
              transactions: req.params[1]
                ? [{
                    hash: sampleTxHash,
                    blockNumber: req.params[0],
                    from: sampleFrom,
                    to: sampleTo,
                    value: '0xde0b6b3a7640000',
                    gas: '0x5208',
                    gasPrice: '0x3b9aca00',
                    nonce: '0x7',
                    type: '0x2',
                    input: '0x'
                  }]
                : [sampleTxHash]
            }
          };
        }
        if (req.method === 'eth_getTransactionByHash') {
          return {
            id: req.id,
            result: {
              hash: sampleTxHash,
              blockNumber: '0x1482000',
              blockHash: '0x' + '1'.repeat(64),
              from: sampleFrom,
              to: sampleTo,
              value: '0xde0b6b3a7640000',
              gas: '0x5208',
              gasPrice: '0x3b9aca00',
              nonce: '0x7',
              type: '0x2',
              input: '0xa9059cbb00000000'
            }
          };
        }
        if (req.method === 'eth_getTransactionReceipt') {
          return {
            id: req.id,
            result: { status: '0x1', gasUsed: '0x5208', effectiveGasPrice: '0x3b9aca00' }
          };
        }
        return { id: req.id, result: null };
      });
      return new Response(JSON.stringify(responses), { status: 200 });
    }) as unknown as typeof fetch;

    const feed = await fetchFeed('eth', { config: rpcConfig, fetchImpl: mockFetch });
    expect(feed.isMock).toBe(false);
    expect(feed.latestBlockNumber).toBe(0x1482000);
    expect(feed.blocks.length).toBe(10);
    expect(feed.transactions[0]?.value).toBe('1');
    expect(feed.avgGasPriceGwei).toBe(12);

    const tx = await fetchTransactionDetail('eth', sampleTxHash, { config: rpcConfig, fetchImpl: mockFetch });
    expect(tx.success).toBe(true);
    expect(tx.gasUsed).toBe(21000);
    expect(tx.nonce).toBe(7);
    expect(tx.methodId).toBe('transfer');
    expect(hexWeiToEthString('0xde0b6b3a7640000')).toBe('1');
    expect(formatBigIntUnits(1500000n, 6, 4)).toBe('1.5');
  });

  it('maps live Bitquery responses and caches repeated feed requests', async () => {
    const execute = vi.fn().mockResolvedValue({
      EVM: {
        Blocks: [
          {
            Block: {
              Number: '21500000',
              Hash: '0x' + '1'.repeat(64),
              ParentHash: '0x' + '2'.repeat(64),
              Time: '2026-12-01T12:00:00Z',
              Coinbase: '0x' + '3'.repeat(40),
              GasUsed: '15000000',
              GasLimit: '30000000',
              BaseFee: '12000000000',
              TxCount: '142'
            }
          }
        ],
        Transactions: [
          {
            Block: { Number: '21500000', Time: '2026-12-01T12:00:00Z' },
            Transaction: {
              Hash: '0x' + '4'.repeat(64),
              From: '0x' + '5'.repeat(40),
              To: '0x' + '6'.repeat(40),
              Value: '1.25',
              ValueInUSD: 3900,
              Gas: 21000,
              GasPrice: '15000000000',
              Type: 2,
              Data: '0x'
            },
            TransactionStatus: { Success: true },
            Fee: { SenderFee: '0.000315', EffectiveGasPrice: '15000000000' }
          }
        ]
      }
    });

    const first = await fetchFeed('eth', { config: bitqueryConfig, execute });
    const second = await fetchFeed('eth', { config: bitqueryConfig, execute });

    expect(execute).toHaveBeenCalledTimes(1);
    expect(first.latestBlockNumber).toBe(21500000);
    expect(first.avgGasPriceGwei).toBe(12);
    expect(first.blocks[0]?.txCount).toBe(142);
    expect(first.transactions[0]?.methodId).toBe('Transfer');
    expect(second).toEqual(first);
  });

  it('throws 404 when a block or transaction does not exist on chain', async () => {
    const emptyExecute = vi.fn().mockResolvedValue({ EVM: { Blocks: [], Transactions: [] } });

    await expect(
      fetchBlockDetail('eth', '999999999', { config: bitqueryConfig, execute: emptyExecute })
    ).rejects.toMatchObject({ statusCode: 404 });

    await expect(
      fetchTransactionDetail('eth', '0x' + 'f'.repeat(64), { config: bitqueryConfig, execute: emptyExecute })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('handles missing token, HTTP 402 billing, and HTTP 429 rate limits cleanly in executeBitquery', async () => {
    await expect(
      executeBitquery('{ EVM { Blocks { Block { Number } } } }', {}, { ...bitqueryConfig, accessToken: '' })
    ).rejects.toMatchObject({ statusCode: 503 });

    const paymentFetch = vi.fn().mockResolvedValue(
      new Response('No active billing period', { status: 402 })
    ) as unknown as typeof fetch;

    await expect(
      executeBitquery('{ EVM { Blocks { Block { Number } } } }', {}, bitqueryConfig, paymentFetch)
    ).rejects.toMatchObject({ statusCode: 402 });

    const rateLimitedFetch = vi.fn().mockResolvedValue(
      new Response('Too Many Requests', { status: 429 })
    ) as unknown as typeof fetch;

    await expect(
      executeBitquery('{ EVM { Blocks { Block { Number } } } }', {}, bitqueryConfig, rateLimitedFetch)
    ).rejects.toMatchObject({ statusCode: 429 });
  });
});

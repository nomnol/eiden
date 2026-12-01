import type { BitqueryEvmNetwork } from '#shared/types/explorer';
import type { BitqueryDataset } from '../utils/bitquery';

export function buildLatestFeedQuery(
  network: BitqueryEvmNetwork,
  dataset: BitqueryDataset,
  blockLimit = 10,
  txLimit = 15
): string {
  return `
    query EidenLatestFeed {
      EVM(dataset: ${dataset}, network: ${network}) {
        Blocks(
          limit: { count: ${blockLimit} }
          orderBy: { descending: Block_Number }
        ) {
          Block {
            Number
            Hash
            ParentHash
            Time
            Coinbase
            GasUsed
            GasLimit
            BaseFee
            TxCount
          }
        }
        Transactions(
          limit: { count: ${txLimit} }
          orderBy: { descending: Block_Time }
        ) {
          Block {
            Number
            Time
          }
          Transaction {
            Hash
            From
            To
            Value
            ValueInUSD
            Gas
            GasPrice
            Type
            Data
          }
          TransactionStatus {
            Success
          }
          Fee {
            SenderFee
            EffectiveGasPrice
          }
        }
      }
    }
  `;
}

export function buildBlockDetailQuery(
  network: BitqueryEvmNetwork,
  dataset: BitqueryDataset,
  txLimit = 50
): string {
  return `
    query EidenBlockDetail($blockNumber: String!) {
      EVM(dataset: ${dataset}, network: ${network}) {
        Blocks(
          limit: { count: 1 }
          where: { Block: { Number: { eq: $blockNumber } } }
        ) {
          Block {
            Number
            Hash
            ParentHash
            Time
            Coinbase
            GasUsed
            GasLimit
            BaseFee
            TxCount
          }
        }
        Transactions(
          limit: { count: ${txLimit} }
          where: { Block: { Number: { eq: $blockNumber } } }
        ) {
          Block {
            Number
            Time
          }
          Transaction {
            Hash
            From
            To
            Value
            ValueInUSD
            Gas
            GasPrice
            Type
            Data
          }
          TransactionStatus {
            Success
          }
          Fee {
            SenderFee
            EffectiveGasPrice
          }
        }
      }
    }
  `;
}

export function buildTransactionDetailQuery(
  network: BitqueryEvmNetwork,
  dataset: BitqueryDataset
): string {
  return `
    query EidenTransactionDetail($hash: String!) {
      EVM(dataset: ${dataset}, network: ${network}) {
        Transactions(
          limit: { count: 1 }
          where: { Transaction: { Hash: { is: $hash } } }
        ) {
          Block {
            Number
            Hash
            Time
          }
          Transaction {
            Hash
            From
            To
            Value
            ValueInUSD
            Gas
            GasPrice
            Nonce
            Type
            Data
          }
          TransactionStatus {
            Success
            FaultError
            EndError
          }
          Fee {
            SenderFee
            SenderFeeInUSD
            EffectiveGasPrice
            Burnt
            GasRefund
          }
        }
      }
    }
  `;
}

export function buildAddressDetailQuery(
  network: BitqueryEvmNetwork,
  dataset: BitqueryDataset,
  txLimit = 25,
  transferLimit = 25
): string {
  return `
    query EidenAddressDetail($address: String!) {
      EVM(dataset: ${dataset}, network: ${network}) {
        BalanceUpdates(
          where: {
            BalanceUpdate: { Address: { is: $address } }
            Currency: { Native: true }
          }
        ) {
          Currency {
            Symbol
            Name
          }
          balance: sum(of: BalanceUpdate_Amount)
        }
        Transactions(
          limit: { count: ${txLimit} }
          orderBy: { descending: Block_Time }
          where: {
            any: [
              { Transaction: { From: { is: $address } } }
              { Transaction: { To: { is: $address } } }
            ]
          }
        ) {
          Block {
            Number
            Time
          }
          Transaction {
            Hash
            From
            To
            Value
            ValueInUSD
            Gas
            GasPrice
            Type
            Data
          }
          TransactionStatus {
            Success
          }
          Fee {
            SenderFee
            EffectiveGasPrice
          }
        }
        Transfers(
          limit: { count: ${transferLimit} }
          orderBy: { descending: Block_Time }
          where: {
            Transfer: {
              Currency: { Fungible: true, Native: false }
            }
            any: [
              { Transfer: { Sender: { is: $address } } }
              { Transfer: { Receiver: { is: $address } } }
            ]
          }
        ) {
          Block {
            Number
            Time
          }
          Transaction {
            Hash
          }
          Transfer {
            Sender
            Receiver
            Amount
            AmountInUSD
            Currency {
              Symbol
              Name
              SmartContract
              Decimals
            }
          }
        }
      }
    }
  `;
}

import type { Address } from 'viem'

export interface TransactionData {
  timestamp: number
  value: bigint
  gasUsed: bigint
  gasPrice: bigint
  priorityFee: bigint
  from: Address
  to: Address
}

export interface CreditScoreBreakdown {
  activityScore: number      // 0-200
  valueScore: number          // 0-200
  gasEfficiencyScore: number  // 0-150
  priorityFeeScore: number    // 0-100
  networkScore: number        // 0-200
  accountAgeScore: number     // 0-150
}

export interface CreditScoreResult {
  address: Address
  score: number               // 0-1000
  breakdown: CreditScoreBreakdown
  txCount: number
  medianValue: bigint
  totalGas: bigint
  uniqueCounterparties: number
  accountAge: number          // in days
  timestamp: number
}

export interface OracleRequest {
  requestId: bigint
  target: Address
  requester: Address
  timestamp: bigint
}

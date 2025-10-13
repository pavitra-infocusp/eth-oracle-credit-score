import type { Address } from 'viem'
import { formatEther, formatGwei } from 'viem'
import type { TransactionData, CreditScoreResult, CreditScoreBreakdown } from './types.js'

/**
 * Calculate median value from an array of bigints
 */
function calculateMedian(values: bigint[]): bigint {
  if (values.length === 0) return 0n
  
  const sorted = [...values].sort((a, b) => a < b ? -1 : a > b ? 1 : 0)
  const mid = Math.floor(sorted.length / 2)
  
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2n
  }
  return sorted[mid]
}

/**
 * Count unique addresses in transactions
 */
function countUniqueCounterparties(address: Address, transactions: TransactionData[]): number {
  const unique = new Set<Address>()
  
  for (const tx of transactions) {
    const counterparty = tx.from.toLowerCase() === address.toLowerCase() ? tx.to : tx.from
    unique.add(counterparty.toLowerCase() as Address)
  }
  
  return unique.size
}

/**
 * Calculate activity score based on transaction count
 * Max score: 200
 */
function calculateActivityScore(txCount: number): number {
  // 0 txs = 0, 100+ txs = 200
  if (txCount === 0) return 0
  if (txCount >= 100) return 200
  
  // Linear scaling: 1 tx = 2 points
  return Math.floor(txCount * 2)
}

/**
 * Calculate value score based on median transaction value
 * Max score: 200
 */
function calculateValueScore(medianValue: bigint): number {
  // Convert to ETH
  const medianEth = Number(formatEther(medianValue))
  
  // 0 ETH = 0, 1+ ETH = 200
  if (medianEth === 0) return 0
  if (medianEth >= 1) return 200
  
  // Logarithmic scaling for values between 0 and 1 ETH
  return Math.floor(200 * Math.log10(1 + medianEth * 9))
}

/**
 * Calculate gas efficiency score
 * Max score: 150
 */
function calculateGasEfficiencyScore(totalGas: bigint, txCount: number): number {
  if (txCount === 0) return 0
  
  const avgGasPerTx = totalGas / BigInt(txCount)
  const avgGasGwei = Number(formatGwei(avgGasPerTx))
  
  // Lower gas = better score (inverse relationship)
  // 0-0.001 ETH avg gas = 150 points
  // 0.01+ ETH avg gas = 0 points
  const avgGasEth = avgGasGwei / 1e9
  
  if (avgGasEth <= 0.001) return 150
  if (avgGasEth >= 0.01) return 0
  
  return Math.floor(150 * (1 - (avgGasEth - 0.001) / 0.009))
}

/**
 * Calculate priority fee score (shows sophistication)
 * Max score: 100
 */
function calculatePriorityFeeScore(transactions: TransactionData[]): number {
  if (transactions.length === 0) return 0
  
  const avgPriorityFee = transactions.reduce((sum, tx) => sum + tx.priorityFee, 0n) / BigInt(transactions.length)
  const avgPriorityGwei = Number(formatGwei(avgPriorityFee))
  
  // Optimal range: 1-5 gwei
  // Too low (0) = 0 points (not using EIP-1559)
  // Optimal (1-5) = 100 points
  // Too high (10+) = 50 points (overpaying)
  
  if (avgPriorityGwei === 0) return 0
  if (avgPriorityGwei >= 1 && avgPriorityGwei <= 5) return 100
  if (avgPriorityGwei > 5 && avgPriorityGwei <= 10) {
    return Math.floor(100 - ((avgPriorityGwei - 5) * 10))
  }
  return 50
}

/**
 * Calculate network score based on unique counterparties
 * Max score: 200
 */
function calculateNetworkScore(uniqueCounterparties: number): number {
  // 0 = 0, 50+ = 200
  if (uniqueCounterparties === 0) return 0
  if (uniqueCounterparties >= 50) return 200
  
  // Linear scaling: 1 unique = 4 points
  return Math.floor(uniqueCounterparties * 4)
}

/**
 * Calculate account age score
 * Max score: 150
 */
function calculateAccountAgeScore(accountAgeDays: number): number {
  // 0 days = 0, 365+ days = 150
  if (accountAgeDays === 0) return 0
  if (accountAgeDays >= 365) return 150
  
  // Linear scaling
  return Math.floor((accountAgeDays / 365) * 150)
}

/**
 * Main credit scoring function
 * Analyzes transaction history and returns a comprehensive credit score
 */
export function calculateCreditScore(
  address: Address,
  transactions: TransactionData[],
  accountAgeDays: number
): CreditScoreResult {
  // Extract metrics
  const txCount = transactions.length
  const values = transactions.map(tx => tx.value)
  const medianValue = calculateMedian(values)
  const totalGas = transactions.reduce((sum, tx) => sum + (tx.gasUsed * tx.gasPrice), 0n)
  const uniqueCounterparties = countUniqueCounterparties(address, transactions)
  
  // Calculate component scores
  const breakdown: CreditScoreBreakdown = {
    activityScore: calculateActivityScore(txCount),
    valueScore: calculateValueScore(medianValue),
    gasEfficiencyScore: calculateGasEfficiencyScore(totalGas, txCount),
    priorityFeeScore: calculatePriorityFeeScore(transactions),
    networkScore: calculateNetworkScore(uniqueCounterparties),
    accountAgeScore: calculateAccountAgeScore(accountAgeDays)
  }
  
  // Total score (max 1000)
  const totalScore = 
    breakdown.activityScore +
    breakdown.valueScore +
    breakdown.gasEfficiencyScore +
    breakdown.priorityFeeScore +
    breakdown.networkScore +
    breakdown.accountAgeScore
  
  return {
    address,
    score: totalScore,
    breakdown,
    txCount,
    medianValue,
    totalGas,
    uniqueCounterparties,
    accountAge: accountAgeDays,
    timestamp: Math.floor(Date.now() / 1000)
  }
}

/**
 * Format credit score result for display
 */
export function formatCreditScoreResult(result: CreditScoreResult): string {
  const lines = [
    `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `📊 CREDIT SCORE REPORT`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `Address: ${result.address}`,
    `Overall Score: ${result.score}/1000`,
    ``,
    `📈 Transaction Metrics:`,
    `  • Total Transactions: ${result.txCount}`,
    `  • Median Value: ${formatEther(result.medianValue)} ETH`,
    `  • Total Gas Paid: ${formatEther(result.totalGas)} ETH`,
    `  • Unique Counterparties: ${result.uniqueCounterparties}`,
    `  • Account Age: ${result.accountAge} days`,
    ``,
    `🎯 Score Breakdown:`,
    `  • Activity Score: ${result.breakdown.activityScore}/200`,
    `  • Value Score: ${result.breakdown.valueScore}/200`,
    `  • Gas Efficiency: ${result.breakdown.gasEfficiencyScore}/150`,
    `  • Priority Fee Usage: ${result.breakdown.priorityFeeScore}/100`,
    `  • Network Diversity: ${result.breakdown.networkScore}/200`,
    `  • Account Age: ${result.breakdown.accountAgeScore}/150`,
    ``,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`
  ]
  
  return lines.join('\n')
}

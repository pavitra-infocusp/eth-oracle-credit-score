import type { Address } from 'viem'
import { parseEther, parseGwei } from 'viem'
import type { TransactionData } from './types.js'

/**
 * Generate mock transaction history for an Ethereum address
 * This simulates what would be fetched from chain data in production
 */
export function generateMockTransactions(
  address: Address,
  options: {
    count?: number
    daysBack?: number
    seed?: number
  } = {}
): TransactionData[] {
  const {
    count = 50,
    daysBack = 30,
    seed = 12345
  } = options

  const transactions: TransactionData[] = []
  const now = Math.floor(Date.now() / 1000)
  const secondsPerDay = 86400
  const oldestTimestamp = now - (daysBack * secondsPerDay)

  // Simple seeded random number generator
  let random = seed
  const seededRandom = () => {
    random = (random * 9301 + 49297) % 233280
    return random / 233280
  }

  // Generate a pool of counterparty addresses
  const counterparties: Address[] = []
  for (let i = 0; i < 20; i++) {
    const hex = Math.floor(seededRandom() * 0xFFFFFFFFFFFFFFFF).toString(16).padStart(40, '0')
    counterparties.push(`0x${hex}` as Address)
  }

  for (let i = 0; i < count; i++) {
    // Distribute transactions across the time period
    const timestamp = oldestTimestamp + Math.floor(seededRandom() * daysBack * secondsPerDay)
    
    // Transaction value (0.01 to 5 ETH, with most being smaller)
    const valueEth = seededRandom() < 0.7 
      ? 0.01 + seededRandom() * 0.5  // 70% are small (0.01-0.5 ETH)
      : 0.5 + seededRandom() * 4.5   // 30% are larger (0.5-5 ETH)
    
    // Gas used (21000 for simple transfer, up to 200000 for complex)
    const gasUsed = BigInt(Math.floor(21000 + seededRandom() * 179000))
    
    // Gas price (10-100 gwei)
    const gasPriceGwei = 10 + seededRandom() * 90
    
    // Priority fee (0-10 gwei)
    const priorityFeeGwei = seededRandom() * 10
    
    // Randomly choose if this address is sender or receiver
    const isSender = seededRandom() > 0.5
    const counterparty = counterparties[Math.floor(seededRandom() * counterparties.length)]

    transactions.push({
      timestamp,
      value: parseEther(valueEth.toFixed(6)),
      gasUsed,
      gasPrice: parseGwei(gasPriceGwei.toFixed(2)),
      priorityFee: parseGwei(priorityFeeGwei.toFixed(2)),
      from: isSender ? address : counterparty,
      to: isSender ? counterparty : address
    })
  }

  // Sort by timestamp
  return transactions.sort((a, b) => a.timestamp - b.timestamp)
}

/**
 * Generate mock transaction history with specific characteristics
 */
export function generateMockTransactionsWithProfile(
  address: Address,
  profile: 'excellent' | 'good' | 'average' | 'poor'
): TransactionData[] {
  switch (profile) {
    case 'excellent':
      return generateMockTransactions(address, {
        count: 100,
        daysBack: 30,
        seed: 11111
      })
    
    case 'good':
      return generateMockTransactions(address, {
        count: 50,
        daysBack: 30,
        seed: 22222
      })
    
    case 'average':
      return generateMockTransactions(address, {
        count: 20,
        daysBack: 30,
        seed: 33333
      })
    
    case 'poor':
      return generateMockTransactions(address, {
        count: 5,
        daysBack: 30,
        seed: 44444
      })
  }
}

/**
 * Calculate account age in days (mock)
 */
export function getMockAccountAge(address: Address): number {
  // Use address as seed for consistent results
  const seed = parseInt(address.slice(2, 10), 16)
  const random = (seed % 1000) / 1000
  
  // Account age between 30 and 1000 days
  return Math.floor(30 + random * 970)
}

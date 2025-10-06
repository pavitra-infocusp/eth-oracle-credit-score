import { describe, it, before } from 'node:test'
import assert from 'node:assert'
import { network } from 'hardhat'
import type { Address, PublicClient, WalletClient } from 'viem'
import { generateMockTransactions, getMockAccountAge } from '../src/mockData.js'
import { calculateCreditScore, formatCreditScoreResult } from '../src/creditScoring.js'

describe('Ethereum Oracle Credit Score Demo', () => {
  let oracleAddress: Address
  let consumerAddress: Address
  let deployer: Address
  let oracleOperator: Address
  let user: Address
  let viem: Awaited<ReturnType<typeof network.connect>>['viem']
  let publicClient: PublicClient

  before(async () => {
    console.log('\n' + '='.repeat(60))
    console.log('🚀 ETHEREUM ORACLE CREDIT SCORE DEMO - SETUP')
    console.log('='.repeat(60))

    // Connect to network and get viem
    const connection = await network.connect()
    viem = connection.viem
    publicClient = await viem.getPublicClient()

    // Get wallet clients
    const walletClients = await viem.getWalletClients()
    deployer = walletClients[0].account.address
    oracleOperator = walletClients[1].account.address
    user = walletClients[2].account.address

    console.log('\n👤 Test accounts:')
    console.log(`  ✓ Deployer: ${deployer}`)
    console.log(`  ✓ Oracle Operator: ${oracleOperator}`)
    console.log(`  ✓ User: ${user}`)

    // Deploy Oracle Contract
    console.log('\n📜 Deploying CreditScoreOracle contract...')
    const oracle = await viem.deployContract('CreditScoreOracle')
    oracleAddress = oracle.address
    console.log(`  ✓ Oracle deployed at: ${oracleAddress}`)

    // Set oracle operator
    const setOperatorHash = await oracle.write.setOracleOperator([oracleOperator], { account: walletClients[0].account })
    await publicClient.waitForTransactionReceipt({ hash: setOperatorHash })
    console.log(`  ✓ Oracle operator set to: ${oracleOperator}`)

    // Deploy Consumer Contract
    console.log('\n📜 Deploying CreditScoreConsumer contract...')
    const consumer = await viem.deployContract('CreditScoreConsumer', [oracleAddress])
    consumerAddress = consumer.address
    console.log(`  ✓ Consumer deployed at: ${consumerAddress}`)

    console.log('\n' + '='.repeat(60))
    console.log('✅ SETUP COMPLETE - Running Tests')
    console.log('='.repeat(60))
  })

  it('Complete Oracle Flow: Request → Process → Fulfill → Verify', async () => {
    console.log('\n' + '─'.repeat(60))
    console.log('TEST 1: Complete Oracle Flow')
    console.log('─'.repeat(60))

    const walletClients = await viem.getWalletClients()

    // Create target address with transaction history
    console.log('\n🎯 Creating target address with transaction history...')
    const targetAddress = '0x742d35cc6634c0532925a3b844bc9e7595f0beb0' as `0x${string}`
    const transactions = generateMockTransactions(targetAddress, {
      count: 45,
      daysBack: 30,
      seed: 12345
    })
    const accountAge = getMockAccountAge(targetAddress)
    console.log(`  ✓ Generated ${transactions.length} mock transactions`)
    console.log(`  ✓ Account age: ${accountAge} days`)

    // Calculate expected credit score (off-chain)
    console.log('\n🧮 Computing credit score off-chain...')
    const scoreResult = calculateCreditScore(targetAddress, transactions, accountAge)
    console.log(formatCreditScoreResult(scoreResult))

    // Request credit score through consumer contract
    console.log('\n📤 Requesting credit score through consumer contract...')
    const consumer = await viem.getContractAt('CreditScoreConsumer', consumerAddress)
    
    const requestHash = await consumer.write.requestScore([targetAddress], { account: walletClients[2].account })
    await publicClient.waitForTransactionReceipt({ hash: requestHash })
    console.log(`  ✓ Request submitted`)

    // Oracle fulfills request
    console.log('\n✅ Oracle fulfilling request on-chain...')
    const oracle = await viem.getContractAt('CreditScoreOracle', oracleAddress)
    
    const fulfillHash = await oracle.write.fulfillCreditScore([1n, BigInt(scoreResult.score)], { account: walletClients[1].account })
    await publicClient.waitForTransactionReceipt({ hash: fulfillHash })
    console.log(`  ✓ Fulfill transaction completed`)

    // Verify score is stored on-chain
    console.log('\n🔍 Verifying score on-chain...')
    const [onChainScore, timestamp, exists] = await oracle.read.getScore([targetAddress])
    
    console.log(`  ✓ Score exists: ${exists}`)
    console.log(`  ✓ On-chain score: ${onChainScore}/1000`)
    console.log(`  ✓ Timestamp: ${new Date(Number(timestamp) * 1000).toISOString()}`)

    // Verify consumer can read the score
    const [consumerScore] = await consumer.read.getScore([targetAddress])
    console.log(`  ✓ Consumer retrieved score: ${consumerScore}/1000`)

    // Assertions
    assert.strictEqual(exists, true)
    assert.strictEqual(Number(onChainScore), scoreResult.score)
    assert.ok(Number(onChainScore) >= 0)
    assert.ok(Number(onChainScore) <= 1000)
    assert.strictEqual(Number(consumerScore), Number(onChainScore))
    console.log('  ✓ All assertions passed!')

    console.log('\n' + '='.repeat(60))
    console.log('✅ DEMO COMPLETED SUCCESSFULLY')
    console.log('='.repeat(60) + '\n')
  })

  it('Multiple addresses with different credit profiles', async () => {
    console.log('\n' + '─'.repeat(60))
    console.log('TEST 2: Multiple Credit Profiles')
    console.log('─'.repeat(60))

    console.log('\n📈 Processing different credit profiles...\n')

    // Process Excellent profile
    await processProfile('Excellent', '0x1111111111111111111111111111111111111111' as Address, 100, 11111, 2)

    // Process Good profile
    await processProfile('Good', '0x2222222222222222222222222222222222222222' as Address, 50, 22222, 3)

    // Process Average profile
    await processProfile('Average', '0x3333333333333333333333333333333333333333' as Address, 20, 33333, 4)

    // Process Poor profile
    await processProfile('Poor', '0x4444444444444444444444444444444444444444' as Address, 5, 44444, 5)

    console.log('✅ All profiles processed successfully!\n')
  })

  async function processProfile(name: string, address: Address, txCount: number, seed: number, requestId: number) {
    const walletClients = await viem.getWalletClients()
    const oracle = await viem.getContractAt('CreditScoreOracle', oracleAddress)

    const transactions = generateMockTransactions(address, {
      count: txCount,
      daysBack: 90,
      seed: seed
    })
    const accountAge = getMockAccountAge(address)
    const scoreResult = calculateCreditScore(address, transactions, accountAge)

    console.log(`${name} Profile (${address.slice(0, 10)}...):`)
    console.log(`  Score: ${scoreResult.score}/1000`)
    console.log(`  Transactions: ${scoreResult.txCount}`)
    console.log(`  Unique Counterparties: ${scoreResult.uniqueCounterparties}`)
    console.log('')

    // Request and fulfill on-chain
    const requestHash = await oracle.write.requestCreditScore([address], { account: walletClients[0].account })
    await publicClient.waitForTransactionReceipt({ hash: requestHash })

    const fulfillHash = await oracle.write.fulfillCreditScore([BigInt(requestId), BigInt(scoreResult.score)], { account: walletClients[1].account })
    await publicClient.waitForTransactionReceipt({ hash: fulfillHash })

    // Verify
    const [onChainScore, , exists] = await oracle.read.getScore([address])

    assert.strictEqual(exists, true)
    assert.strictEqual(Number(onChainScore), scoreResult.score)
  }
})

import { test, expect, describe, beforeAll } from 'bun:test'
import { createMemoryClient } from 'tevm'
import { type Address, parseEther } from 'viem'
import type { MemoryClient } from 'tevm'
import { generateMockTransactions, getMockAccountAge } from '../src/mockData'
import { calculateCreditScore, formatCreditScoreResult } from '../src/creditScoring'
import { createOracleService } from '../src/oracleService'
import contracts from '../src/contracts.json'

// Load compiled contract artifacts
const oracleAbi = contracts.CreditScoreOracle.abi
const oracleBytecode = contracts.CreditScoreOracle.bytecode as Address
const consumerAbi = contracts.CreditScoreConsumer.abi
const consumerBytecode = contracts.CreditScoreConsumer.bytecode as Address

// Shared test state
let client: MemoryClient
let deployer: Address
let oracleOperator: Address
let user: Address
let oracleAddress: Address
let consumerAddress: Address

describe('Ethereum Oracle Credit Score Demo', () => {
  beforeAll(async () => {
    console.log('\n' + '='.repeat(60))
    console.log('🚀 ETHEREUM ORACLE CREDIT SCORE DEMO - SETUP')
    console.log('='.repeat(60))

    // Step 1: Create TEVM memory client
    console.log('\n📦 Step 1: Setting up TEVM environment...')
    client = createMemoryClient()
    await client.tevmReady()
    console.log('  ✓ TEVM client ready')

    // Step 2: Create test accounts
    console.log('\n👤 Step 2: Creating test accounts...')
    deployer = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266' as Address
    oracleOperator = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' as Address
    user = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' as Address
    console.log(`  ✓ Deployer: ${deployer}`)
    console.log(`  ✓ Oracle Operator: ${oracleOperator}`)
    console.log(`  ✓ User: ${user}`)

    // Fund accounts
    await client.setBalance({ address: deployer, value: parseEther('100') })
    await client.setBalance({ address: oracleOperator, value: parseEther('100') })
    await client.setBalance({ address: user, value: parseEther('10') })

    // Step 3: Deploy Oracle Contract
    console.log('\n📜 Step 3: Deploying CreditScoreOracle contract...')
    
    // Get current nonce
    let deployerAccount = await client.tevmGetAccount({ address: deployer })
    console.log(`  ↳ Deployer nonce before: ${deployerAccount.nonce}`)
    
    // Deploy using tevmCall
    const oracleDeployResult = await client.tevmCall({
      data: oracleBytecode,
      from: deployer,
      gas: 5000000n,
      skipBalance: true
    })
    
    if (!oracleDeployResult.createdAddress || oracleDeployResult.errors) {
      throw new Error(`Oracle deployment failed: ${JSON.stringify(oracleDeployResult.errors)}`)
    }
    oracleAddress = oracleDeployResult.createdAddress
    
    // Verify contract was deployed
    const oracleCode = await client.tevmGetAccount({ address: oracleAddress })
    if (!oracleCode.deployedBytecode || oracleCode.deployedBytecode === '0x') {
      throw new Error('Oracle contract code not deployed')
    }
    
    console.log(`  ✓ Oracle deployed at: ${oracleAddress}`)
    
    // Manually increment nonce for next deployment
    deployerAccount = await client.tevmGetAccount({ address: deployer })
    await client.tevmSetAccount({
      address: deployer,
      nonce: (deployerAccount.nonce || 0n) + 1n
    })
    console.log(`  ↳ Deployer nonce after: ${(deployerAccount.nonce || 0n) + 1n}`)

    // Step 4: Deploy Consumer Contract
    console.log('\n📜 Step 4: Deploying CreditScoreConsumer contract...')
    
    // Encode constructor argument (oracle address)
    const constructorArgs = oracleAddress.slice(2).padStart(64, '0')
    
    const consumerDeployResult = await client.tevmCall({
      data: (consumerBytecode + constructorArgs) as Address,
      from: deployer,
      gas: 5000000n
    })
    
    if (!consumerDeployResult.createdAddress || consumerDeployResult.errors) {
      throw new Error(`Consumer deployment failed: ${JSON.stringify(consumerDeployResult.errors)}`)
    }
    consumerAddress = consumerDeployResult.createdAddress
    console.log(`  ✓ Consumer deployed at: ${consumerAddress}`)
    
    console.log('\n' + '='.repeat(60))
    console.log('✅ SETUP COMPLETE - Running Tests')
    console.log('='.repeat(60))
  })

  test('Complete Oracle Flow: Request → Process → Fulfill → Verify', async () => {
    console.log('\n' + '─'.repeat(60))
    console.log('TEST 1: Complete Oracle Flow')
    console.log('─'.repeat(60))

    // Step 5: Create target address with transaction history
    console.log('\n🎯 Step 5: Creating target address with transaction history...')
    const targetAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb' as Address
    const transactions = generateMockTransactions(targetAddress, {
      count: 45,
      daysBack: 30,
      seed: 12345
    })
    const accountAge = getMockAccountAge(targetAddress)
    console.log(`  ✓ Generated ${transactions.length} mock transactions`)
    console.log(`  ✓ Account age: ${accountAge} days`)

    // Step 6: Calculate expected credit score (off-chain)
    console.log('\n🧮 Step 6: Computing credit score off-chain...')
    const scoreResult = calculateCreditScore(targetAddress, transactions, accountAge)
    console.log(formatCreditScoreResult(scoreResult))

    // Step 7: Request credit score through consumer contract
    console.log('📤 Step 7: Requesting credit score through consumer contract...')
    const requestResult = await client.tevmContract({
      to: consumerAddress,
      abi: consumerAbi,
      functionName: 'requestScore',
      args: [targetAddress],
      from: user,
      gas: 1000000n
    })
    console.log(`  ✓ Request submitted`)

    // Get request ID from oracle
    const requestId = await client.readContract({
      address: oracleAddress,
      abi: oracleAbi,
      functionName: 'getRequest',
      args: [1n]
    })
    console.log(`  ✓ Request ID: 1`)

    // Step 8: Oracle processes request (simulated)
    console.log('\n🔮 Step 8: Oracle processing request...')
    const oracleService = createOracleService(client, oracleOperator, oracleAddress)
    const { score } = await oracleService.processCreditScoreRequest(1n, targetAddress)
    console.log(`  ✓ Oracle computed score: ${score}`)

    // Step 9: Oracle fulfills request
    console.log('\n✅ Step 9: Oracle fulfilling request on-chain...')
    const fulfillResult = await client.tevmContract({
      to: oracleAddress,
      abi: oracleAbi,
      functionName: 'fulfillCreditScore',
      args: [1n, BigInt(score)],
      from: oracleOperator,
      gas: 1000000n
    })
    console.log(`  ✓ Fulfill transaction completed`)

    // Step 10: Verify score is stored on-chain
    console.log('\n🔍 Step 10: Verifying score on-chain...')
    const [onChainScore, timestamp, exists] = await client.readContract({
      address: oracleAddress,
      abi: oracleAbi,
      functionName: 'getScore',
      args: [targetAddress]
    }) as [bigint, bigint, boolean]

    console.log(`  ✓ On-chain score: ${onChainScore}`)
    console.log(`  ✓ Timestamp: ${timestamp}`)
    console.log(`  ✓ Exists: ${exists}`)

    // Step 11: Consumer retrieves score
    console.log('\n📊 Step 11: Consumer retrieving score...')
    const [consumerScore, consumerTimestamp, consumerExists] = await client.readContract({
      address: consumerAddress,
      abi: consumerAbi,
      functionName: 'getScore',
      args: [targetAddress]
    }) as [bigint, bigint, boolean]

    console.log(`  ✓ Consumer sees score: ${consumerScore}`)

    // Step 12: Test credit threshold check
    console.log('\n🎯 Step 12: Testing credit threshold check...')
    const meetsThreshold = await client.readContract({
      address: consumerAddress,
      abi: consumerAbi,
      functionName: 'checkCreditThreshold',
      args: [targetAddress, 500n]
    }) as boolean

    console.log(`  ✓ Meets 500 threshold: ${meetsThreshold}`)

    // Assertions
    console.log('\n✨ Step 13: Running assertions...')
    expect(exists).toBe(true)
    expect(Number(onChainScore)).toBe(score)
    expect(Number(onChainScore)).toBeGreaterThan(0)
    expect(Number(onChainScore)).toBeLessThanOrEqual(1000)
    expect(Number(consumerScore)).toBe(Number(onChainScore))
    console.log('  ✓ All assertions passed!')

    console.log('\n' + '='.repeat(60))
    console.log('✅ DEMO COMPLETED SUCCESSFULLY')
    console.log('='.repeat(60) + '\n')
  }, 30000) // 30 second timeout

  test('Multiple addresses with different credit profiles', async () => {
    console.log('\n' + '─'.repeat(60))
    console.log('TEST 2: Multiple Credit Profiles')
    console.log('─'.repeat(60))

    // Test different profiles
    const profiles = [
      { name: 'Excellent', address: '0x1111111111111111111111111111111111111111' as Address, txCount: 100, seed: 11111 },
      { name: 'Good', address: '0x2222222222222222222222222222222222222222' as Address, txCount: 50, seed: 22222 },
      { name: 'Average', address: '0x3333333333333333333333333333333333333333' as Address, txCount: 20, seed: 33333 },
      { name: 'Poor', address: '0x4444444444444444444444444444444444444444' as Address, txCount: 5, seed: 44444 }
    ]

    console.log('\n📈 Processing different credit profiles...\n')

    for (const profile of profiles) {
      const transactions = generateMockTransactions(profile.address, {
        count: profile.txCount,
        seed: profile.seed
      })
      const accountAge = getMockAccountAge(profile.address)
      const scoreResult = calculateCreditScore(profile.address, transactions, accountAge)

      console.log(`${profile.name} Profile (${profile.address.slice(0, 10)}...):`)
      console.log(`  Score: ${scoreResult.score}/1000`)
      console.log(`  Transactions: ${scoreResult.txCount}`)
      console.log(`  Unique Counterparties: ${scoreResult.uniqueCounterparties}`)
      console.log('')

      // Request and fulfill on-chain
      await client.tevmContract({
        to: oracleAddress,
        abi: oracleAbi,
        functionName: 'requestCreditScore',
        args: [profile.address],
        from: deployer,
        gas: 1000000n
      })

      const requestId = BigInt(profiles.indexOf(profile) + 1)
      await client.tevmContract({
        to: oracleAddress,
        abi: oracleAbi,
        functionName: 'fulfillCreditScore',
        args: [requestId, BigInt(scoreResult.score)],
        from: oracleOperator,
        gas: 1000000n
      })

      // Verify
      const [onChainScore, , exists] = await client.readContract({
        address: oracleAddress,
        abi: oracleAbi,
        functionName: 'getScore',
        args: [profile.address]
      }) as [bigint, bigint, boolean]

      expect(exists).toBe(true)
      expect(Number(onChainScore)).toBe(scoreResult.score)
    }

    console.log('✅ All profiles processed successfully!\n')
  }, 30000)
})

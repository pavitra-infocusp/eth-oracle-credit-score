import solc from 'solc'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

function compileSolidity(contractName: string, sourceCode: string) {
  const input = {
    language: 'Solidity',
    sources: {
      [`${contractName}.sol`]: {
        content: sourceCode
      }
    },
    settings: {
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode']
        }
      },
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  }

  const output = JSON.parse(solc.compile(JSON.stringify(input)))

  if (output.errors) {
    const errors = output.errors.filter((e: any) => e.severity === 'error')
    if (errors.length > 0) {
      console.error('Compilation errors:')
      errors.forEach((error: any) => console.error(error.formattedMessage))
      throw new Error('Compilation failed')
    }
  }

  const contract = output.contracts[`${contractName}.sol`][contractName]
  return {
    abi: contract.abi,
    bytecode: '0x' + contract.evm.bytecode.object
  }
}

// Read contract files
const oracleSource = readFileSync(join(process.cwd(), 'contracts/CreditScoreOracle.sol'), 'utf8')
const consumerSource = readFileSync(join(process.cwd(), 'contracts/CreditScoreConsumer.sol'), 'utf8')

console.log('Compiling CreditScoreOracle...')
const oracle = compileSolidity('CreditScoreOracle', oracleSource)

console.log('Compiling CreditScoreConsumer...')
const consumer = compileSolidity('CreditScoreConsumer', consumerSource)

// Write artifacts
const artifacts = {
  CreditScoreOracle: oracle,
  CreditScoreConsumer: consumer
}

writeFileSync(
  join(process.cwd(), 'src/contracts.json'),
  JSON.stringify(artifacts, null, 2)
)

console.log('\n✅ Contracts compiled successfully!')
console.log('📦 Artifacts saved to src/contracts.json')
console.log('\nOracle bytecode length:', oracle.bytecode.length)
console.log('Consumer bytecode length:', consumer.bytecode.length)

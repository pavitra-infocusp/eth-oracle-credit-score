# Ethereum Oracle Credit Score System

A decentralized oracle system that computes and stores credit scores for Ethereum addresses based on their on-chain transaction history. Built with Solidity smart contracts, TypeScript, Hardhat 3, and viem.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [How It Works](#how-it-works)
- [Credit Scoring Algorithm](#credit-scoring-algorithm)
- [Installation](#installation)
- [Running the Demo](#running-the-demo)
- [Project Structure](#project-structure)
- [Technical Stack](#technical-stack)

## 🎯 Overview

This project demonstrates a complete oracle pattern implementation for computing credit scores based on Ethereum transaction history. The system includes:

- **Smart Contracts**: Oracle and Consumer contracts following the request-response pattern
- **Credit Scoring Engine**: Off-chain algorithm that analyzes transaction patterns
- **Mock Data Generator**: Simulates realistic transaction histories for testing
- **Complete Test Suite**: Demonstrates the full oracle workflow

## 🏗️ Architecture

### Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Consumer as CreditScoreConsumer
    participant Oracle as CreditScoreOracle
    participant Operator as Oracle Operator
    participant Engine as Credit Scoring Engine

    User->>Consumer: requestScore(targetAddress)
    Consumer->>Oracle: requestCreditScore(targetAddress)
    Oracle->>Oracle: Store request with ID
    Oracle-->>Consumer: Return requestId
    Oracle->>Operator: Emit CreditScoreRequested event
    
    Note over Operator,Engine: Off-chain processing
    Operator->>Engine: Fetch transaction history
    Engine->>Engine: Calculate credit score
    Engine-->>Operator: Return score (0-1000)
    
    Operator->>Oracle: fulfillCreditScore(requestId, score)
    Oracle->>Oracle: Store score for address
    Oracle-->>Operator: Emit CreditScoreFulfilled event
    
    User->>Consumer: getScore(targetAddress)
    Consumer->>Oracle: getScore(targetAddress)
    Oracle-->>Consumer: Return (score, timestamp, exists)
    Consumer-->>User: Return score data
```

### Component Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    User Application                      │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│              CreditScoreConsumer Contract                │
│  - requestScore(address)                                 │
│  - getScore(address)                                     │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│              CreditScoreOracle Contract                  │
│  - requestCreditScore(address) → requestId               │
│  - fulfillCreditScore(requestId, score)                  │
│  - getScore(address) → (score, timestamp, exists)        │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────┐
│                Oracle Operator (Off-chain)               │
│  ┌─────────────────────────────────────────────────┐    │
│  │         Credit Scoring Engine                    │    │
│  │  - Fetch transaction history                     │    │
│  │  - Calculate activity score                      │    │
│  │  - Calculate value score                         │    │
│  │  - Calculate gas efficiency                      │    │
│  │  - Calculate network diversity                   │    │
│  │  - Calculate account age score                   │    │
│  └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

## 🔄 How It Works

### 1. Request Phase
1. User calls `requestScore(targetAddress)` on the Consumer contract
2. Consumer forwards the request to the Oracle contract
3. Oracle stores the request with a unique ID and emits an event
4. Oracle Operator listens for the event

### 2. Processing Phase (Off-chain)
1. Oracle Operator receives the request event
2. Fetches transaction history for the target address
3. Credit Scoring Engine analyzes the data:
   - Transaction count and frequency
   - Transaction values (median, total)
   - Gas usage patterns
   - Network diversity (unique counterparties)
   - Account age
4. Computes final score (0-1000)

### 3. Fulfillment Phase
1. Oracle Operator calls `fulfillCreditScore(requestId, score)`
2. Oracle stores the score on-chain with timestamp
3. Emits fulfillment event

### 4. Retrieval Phase
1. User calls `getScore(targetAddress)` on Consumer
2. Consumer queries Oracle for stored score
3. Returns score, timestamp, and existence flag

## 📊 Credit Scoring Algorithm

The credit score (0-1000) is calculated based on multiple factors:

### Scoring Components

| Component | Weight | Description |
|-----------|--------|-------------|
| **Activity Score** | 200 points | Based on transaction count (more transactions = higher score) |
| **Value Score** | 200 points | Based on median transaction value (higher values = higher score) |
| **Gas Efficiency** | 150 points | Based on total gas paid (efficient usage = higher score) |
| **Priority Fee Usage** | 100 points | Based on priority fee patterns (responsible usage = higher score) |
| **Network Diversity** | 200 points | Based on unique counterparties (more diversity = higher score) |
| **Account Age** | 150 points | Based on account age in days (older = higher score) |

### Example Scores

- **Excellent (656/1000)**: 100 transactions, high values, good diversity
- **Good (616/1000)**: 50 transactions, moderate values, decent diversity
- **Average (501/1000)**: 20 transactions, average values, some diversity
- **Poor (480/1000)**: 5 transactions, low values, minimal diversity

## 🚀 Installation

### Prerequisites

- [Bun](https://bun.sh/) v1.0+ (JavaScript runtime)
- Node.js v22+ (for Hardhat)

### Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd eth-oracle-credit-score

# Install dependencies
bun install

# Compile contracts
bun run compile
```

## 🎮 Running the Demo

### Run All Tests

```bash
bun run demo
```

### Run Specific Tests

```bash
# Run all tests
bun run test

# Run only the oracle demo
bun run demo
```

### Expected Output

```
============================================================
🚀 ETHEREUM ORACLE CREDIT SCORE DEMO - SETUP
============================================================

👤 Test accounts:
  ✓ Deployer: 0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266
  ✓ Oracle Operator: 0x70997970c51812dc3a010c7d01b50e0d17dc79c8
  ✓ User: 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc

📜 Deploying CreditScoreOracle contract...
  ✓ Oracle deployed at: 0x5fbdb2315678afecb367f032d93f642f64180aa3
  ✓ Oracle operator set to: 0x70997970c51812dc3a010c7d01b50e0d17dc79c8

📜 Deploying CreditScoreConsumer contract...
  ✓ Consumer deployed at: 0x9fe46736679d2d9a65f0992f2272de9f3c7fa6e0

============================================================
✅ SETUP COMPLETE - Running Tests
============================================================

────────────────────────────────────────────────────────────
TEST 1: Complete Oracle Flow
────────────────────────────────────────────────────────────

🎯 Creating target address with transaction history...
  ✓ Generated 45 mock transactions
  ✓ Account age: 949 days

🧮 Computing credit score off-chain...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 CREDIT SCORE REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Address: 0x742d35cc6634c0532925a3b844bc9e7595f0beb0
Overall Score: 584/1000

📈 Transaction Metrics:
  • Total Transactions: 45
  • Median Value: 0.32322 ETH
  • Total Gas Paid: 0.30327775711 ETH
  • Unique Counterparties: 18
  • Account Age: 949 days

🎯 Score Breakdown:
  • Activity Score: 90/200
  • Value Score: 118/200
  • Gas Efficiency: 54/150
  • Priority Fee Usage: 100/100
  • Network Diversity: 72/200
  • Account Age: 150/150

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📤 Requesting credit score through consumer contract...
  ✓ Request submitted

✅ Oracle fulfilling request on-chain...
  ✓ Fulfill transaction completed

🔍 Verifying score on-chain...
  ✓ Score exists: true
  ✓ On-chain score: 584/1000
  ✓ Timestamp: 2025-10-06T19:32:37.000Z
  ✓ Consumer retrieved score: 584/1000
  ✓ All assertions passed!

============================================================
✅ DEMO COMPLETED SUCCESSFULLY
============================================================

  2 passing (1572ms)
```

## 📁 Project Structure

```
eth-oracle-credit-score/
├── contracts/
│   ├── CreditScoreOracle.sol      # Main oracle contract
│   └── CreditScoreConsumer.sol    # Example consumer contract
├── src/
│   ├── creditScoring.ts           # Credit scoring algorithm
│   └── mockData.ts                # Mock transaction generator
├── test/
│   └── oracle-demo.test.ts        # Complete demo test suite
├── hardhat.config.ts              # Hardhat configuration
├── package.json                   # Dependencies and scripts
└── README.md                      # This file
```

## 🛠️ Technical Stack

- **Smart Contracts**: Solidity 0.8.20
- **Testing Framework**: Hardhat 3 with node:test
- **Blockchain Library**: viem 2.x
- **Runtime**: Bun (JavaScript runtime)
- **Language**: TypeScript
- **Network**: Hardhat local network (in-memory EVM)

## 📝 Smart Contract Details

### CreditScoreOracle.sol

**Key Functions:**
- `requestCreditScore(address target)`: Creates a new credit score request
- `fulfillCreditScore(uint256 requestId, uint256 score)`: Fulfills a request with computed score
- `getScore(address target)`: Retrieves stored credit score
- `setOracleOperator(address newOperator)`: Updates oracle operator address

**Events:**
- `CreditScoreRequested(uint256 requestId, address target)`
- `CreditScoreFulfilled(uint256 requestId, address target, uint256 score, uint256 timestamp)`

### CreditScoreConsumer.sol

**Key Functions:**
- `requestScore(address target)`: Requests credit score via oracle
- `getScore(address target)`: Retrieves credit score from oracle

## 🔐 Security Considerations

- Oracle operator is set by contract owner
- Only oracle operator can fulfill requests
- Request IDs prevent replay attacks
- Scores are immutable once stored
- Consumer contract validates oracle responses

## 🚧 Future Enhancements

- [ ] Chainlink integration for decentralized oracle network
- [ ] Multiple data source aggregation
- [ ] Score update mechanism with time decay
- [ ] Dispute resolution system
- [ ] Gas optimization for batch requests
- [ ] Real blockchain data integration (Etherscan API)

## 📄 License

MIT

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Built with ❤️ using Hardhat 3, viem, and Bun
npx hardhat test solidity
npx hardhat test nodejs
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```

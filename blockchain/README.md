# CredChain – Blockchain Workspace (Phase 5.1)

This directory contains the Solidity smart contract and Hardhat development environment for **CredChain**.

> **Current Stage (Phase 5.2):** `CredChainRegistry.sol` smart contract developed and tested locally on Hardhat EVM. Sepolia deployment and backend/frontend integration will follow in Phase 5.3+.

---

## Folder Structure

```text
blockchain/
├── .env.example             # Sepolia & Etherscan variable template (copy to .env locally)
├── hardhat.config.js        # Solidity 0.8.24 + Hardhat/localhost/Sepolia network config
├── package.json             # Hardhat & toolbox scripts
├── contracts/
│   ├── CredChainRegistry.sol # Phase 5.2 credential issuance, verification & revocation registry
│   └── EnvironmentCheck.sol  # Phase 5.1 compiler & EVM smoke-check contract
├── scripts/
│   └── deploy.js             # Deploys CredChainRegistry to selected Hardhat network
└── test/
    ├── CredChainRegistry.test.js # Comprehensive unit tests for registry contract
    └── environment.test.js       # Verifies Solidity compiler, local EVM, and network config
```

---

## Required Software

- **Node.js:** v18+ or v20+ LTS recommended (verified locally on `v24.12.0`).
- **npm:** v9+ (on Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution policy blocks `.ps1` wrappers).
- **Ethereum Wallet & RPC Provider (for Sepolia testnet):**
  - **MetaMask** browser wallet (with Sepolia test ETH from a faucet for deployments)
  - **Alchemy** or **Infura** RPC endpoint for Sepolia
  - **Etherscan** API key (optional, for contract source verification)

---

## Environment Variables

Copy `.env.example` to `.env` inside `blockchain/`:

```env
SEPOLIA_RPC_URL=
PRIVATE_KEY=
ETHERSCAN_API_KEY=
```

### Security Rules

- **Never commit `blockchain/.env`** (`.env` is ignored by the root `.gitignore`).
- **Never expose `PRIVATE_KEY`** in `frontend/` code, `VITE_*` variables, or public repositories.
- Leave `PRIVATE_KEY` blank for local Hardhat compilation, testing, and `hardhat node` execution.

---

## Running Locally

### 1. Install Dependencies

```bash
cd blockchain
npm install
```

### 2. Compile Solidity Contracts

```bash
npx hardhat compile
```

### 3. Run Local Blockchain Tests

```bash
npx hardhat test
```

### 4. Start a Local Hardhat Node

```bash
npx hardhat node
```

This starts a local JSON-RPC node at `http://127.0.0.1:8545` (`chainId: 31337`) with funded test accounts.

### 5. Running Deployment Script (Phase 5.2+)

Once `.env` is configured and Phase 5.2 contracts are added:

```bash
# Local Hardhat node (in a separate terminal from `npx hardhat node`)
npm run deploy:local

# Sepolia testnet (requires SEPOLIA_RPC_URL and funded PRIVATE_KEY in blockchain/.env)
npm run deploy:sepolia
```

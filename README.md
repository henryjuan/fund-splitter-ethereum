# FundSplitter Smart Contract

A secure Ethereum smart contract that automatically splits incoming funds between two recipients with a 70/30 distribution ratio.

## Features

- **Automatic Fund Splitting**: 70% to recipient1, 30% to recipient2
- **Owner Controls**: Emergency withdrawal and admin functions
- **Security Features**: Reentrancy protection, pause functionality, access controls
- **Failed Transfer Handling**: Pending withdrawals for failed transfers
- **Events**: Comprehensive event logging for transparency

## Quick Start

### 1. Installation

```bash
cd fund-splitter-hardhat
npm install
```

### 2. Configuration

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:
- `PRIVATE_KEY`: Your deploying account private key
- `INFURA_API_KEY`: Infura API key for network access
- `RECIPIENT1_ADDRESS`: Address receiving 70% of funds
- `RECIPIENT2_ADDRESS`: Address receiving 30% of funds  
- `OWNER_ADDRESS`: Contract owner address (admin controls)

### 3. Testing

```bash
npm test
```

### 4. Deployment

**Sepolia Testnet:**
```bash
npm run deploy:sepolia
```

**Mainnet:**
```bash
npm run deploy:mainnet
```

### 5. Verification

After deployment, verify on Etherscan:
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> "<RECIPIENT1>" "<RECIPIENT2>" "<OWNER>"
```

## Contract Functions

### Public Functions
- `receive()` - Automatically splits incoming ETH
- `withdrawPending()` - Recipients can claim failed transfers
- `getContractBalance()` - View contract balance
- `getPendingWithdrawal(address)` - View pending withdrawals

### Owner-Only Functions
- `emergencyWithdraw()` - Owner can withdraw all funds
- `updateRecipients()` - Change recipient addresses
- `pause()` / `unpause()` - Emergency controls

## Security

- Uses OpenZeppelin security contracts
- Reentrancy protection on all fund transfers
- Owner-only emergency controls
- Comprehensive input validation
- Failed transfer handling

## Testing

The test suite covers:
- Contract deployment validation
- Fund splitting accuracy (70/30)
- Owner access controls
- Pause/unpause functionality
- Emergency withdrawal
- Event emissions
- Edge cases and error conditions

Run tests with coverage:
```bash
npm run test:coverage
```

## License

MIT
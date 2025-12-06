# Web3bay Deployment Guide

This guide covers deployment of Web3bay marketplace on Ethereum and Base networks.

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Ethereum wallet with ETH for gas
- AWS account (for digital file storage)
- WalletConnect Project ID (for frontend)

## 1. Smart Contract Deployment

### Base Network

1. Navigate to contracts directory:
```bash
cd contracts
npm install
```

2. Set environment variables:
```bash
export PRIVATE_KEY=your_private_key
export USDC_ADDRESS=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913  # Base USDC
export BASE_RPC_URL=https://mainnet.base.org
export ADMIN_1=0x...
export ADMIN_2=0x...
export ADMIN_3=0x...
export PLATFORM_FEE_RECIPIENT=0x...
export PLATFORM_FEE_BPS=250  # 2.5%
```

3. Compile contracts:
```bash
npm run compile
```

4. Deploy to Base:
```bash
npm run deploy:base
```

5. Save deployed addresses:
- SellerStakeVault address
- MarketplaceEscrowFactory address

### Ethereum Network

1. Update USDC address for Ethereum:
```bash
export USDC_ADDRESS=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48  # Ethereum USDC
export ETHEREUM_RPC_URL=https://eth.llamarpc.com
```

2. Deploy to Ethereum:
```bash
npm run deploy:ethereum
```

3. Update SellerStakeVault factory address (requires contract update or redeploy)

## 2. Database Setup

1. Create PostgreSQL database:
```bash
createdb web3bay
```

2. Set DATABASE_URL in backend/.env:
```bash
DATABASE_URL="postgresql://user:password@localhost:5432/web3bay?schema=public"
```

3. Run migrations:
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
```

## 3. Backend Deployment

1. Install dependencies:
```bash
cd backend
npm install
```

2. Configure environment variables (see .env.example):
```bash
cp ../.env.example .env
# Edit .env with your values
```

3. Start backend server:
```bash
npm run dev  # Development
# or
npm run build
npm start  # Production
```

4. Enable indexer:
Set `ENABLE_INDEXER=true` in .env to start the EVM event indexer.

## 4. Frontend Deployment

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Configure environment variables:
```bash
cp ../.env.example .env.local
# Edit .env.local with your values
```

3. Build and start:
```bash
npm run build
npm start
```

Or deploy to Vercel:
```bash
vercel deploy
```

## 5. Configuration Checklist

### Smart Contracts
- [ ] Deploy SellerStakeVault to Base
- [ ] Deploy MarketplaceEscrowFactory to Base
- [ ] Deploy contracts to Ethereum (if needed)
- [ ] Update factory address in SellerStakeVault
- [ ] Verify contracts on block explorers

### Backend
- [ ] Set DATABASE_URL
- [ ] Set RPC URLs for Ethereum and Base
- [ ] Set contract addresses
- [ ] Set admin multisig addresses
- [ ] Configure AWS S3 for digital files
- [ ] Enable indexer

### Frontend
- [ ] Set NEXT_PUBLIC_API_URL
- [ ] Set contract addresses
- [ ] Set WalletConnect Project ID
- [ ] Configure image domains in next.config.js

## 6. Admin Setup

1. Set up 2-of-3 multisig wallet:
   - Admin 1, Admin 2, Admin 3 addresses
   - Configure multisig wallet (e.g., Safe)
   - Update ADMIN_1, ADMIN_2, ADMIN_3 in contracts

2. Platform fee recipient:
   - Set PLATFORM_FEE_RECIPIENT address
   - Ensure address can receive USDC

## 7. Post-Deployment

1. Verify contract functionality:
   - Test escrow creation
   - Test stake deposit
   - Test order flow

2. Monitor indexer:
   - Check logs for indexing errors
   - Verify events are being processed

3. Test marketplace:
   - Create test listing
   - Create test order
   - Test escrow flow
   - Test dispute resolution

## 8. Production Considerations

### Security
- Use environment variables for all secrets
- Enable HTTPS for frontend and backend
- Set up rate limiting
- Configure CORS properly
- Use secure database connections

### Monitoring
- Set up error tracking (Sentry, etc.)
- Monitor contract events
- Track database performance
- Monitor API response times

### Scaling
- Use connection pooling for database
- Consider Redis for caching
- Use CDN for static assets
- Scale indexer horizontally if needed

## 9. Network-Specific Notes

### Base
- USDC: 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
- Chain ID: 8453
- Lower gas fees than Ethereum

### Ethereum
- USDC: 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48
- Chain ID: 1
- Higher gas fees

## 10. Troubleshooting

### Indexer not processing events
- Check RPC URL connectivity
- Verify contract addresses
- Check database connection
- Review indexer logs

### Escrow not creating
- Verify factory address
- Check USDC allowance
- Verify seller stake
- Check gas limits

### Frontend not connecting
- Verify WalletConnect Project ID
- Check RPC URLs
- Verify contract addresses
- Check browser console for errors


# Web3bay - Crypto-Native Marketplace MVP

A decentralized marketplace built on Ethereum and Base, supporting Physical, Digital, and NFT items with non-custodial escrow.

## Features

- Multi-chain support (Ethereum + Base)
- USDC-only payments
- Non-custodial escrow per order
- Seller stake vault for anti-scam protection
- Admin multisig dispute resolution
- Automatic release windows based on item type

## Project Structure

- `contracts/` - Solidity smart contracts
- `backend/` - Node.js + TypeScript API server
- `frontend/` - Next.js frontend application

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables (see `.env.example`)

3. Run database migrations:
```bash
cd backend && npx prisma migrate dev
```

4. Start development servers:
```bash
npm run dev
```

## Deployment

See `DEPLOYMENT.md` for detailed deployment instructions.


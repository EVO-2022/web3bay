# Web3bay Project Structure

## Overview

Web3bay is a crypto-native marketplace MVP supporting Physical, Digital, and NFT items with non-custodial escrow on Ethereum and Base networks.

## Directory Structure

```
web3bay/
├── contracts/                 # Solidity smart contracts
│   ├── contracts/
│   │   ├── MarketplaceEscrowFactory.sol
│   │   ├── MarketplaceEscrow.sol
│   │   ├── SellerStakeVault.sol
│   │   └── interfaces/
│   │       ├── ISellerStakeVault.sol
│   │       └── IMarketplaceEscrowFactory.sol
│   ├── scripts/
│   │   └── deploy.ts
│   ├── hardhat.config.ts
│   └── package.json
│
├── backend/                   # Node.js + TypeScript API server
│   ├── src/
│   │   ├── index.ts          # Express server entry point
│   │   ├── lib/
│   │   │   └── prisma.ts     # Prisma client
│   │   ├── routes/
│   │   │   ├── listings.ts
│   │   │   ├── orders.ts
│   │   │   ├── disputes.ts
│   │   │   ├── users.ts
│   │   │   ├── nft.ts
│   │   │   └── indexer.ts
│   │   └── services/
│   │       ├── indexer.ts    # EVM event indexer
│   │       ├── nftDetector.ts
│   │       ├── digitalVerification.ts
│   │       └── shippingVerification.ts
│   ├── prisma/
│   │   └── schema.prisma     # Database schema
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                  # Next.js frontend
│   ├── app/
│   │   ├── page.tsx          # Marketplace homepage
│   │   ├── listings/
│   │   │   ├── create/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── orders/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   ├── stakes/
│   │   │   └── page.tsx
│   │   ├── admin/
│   │   │   └── disputes/
│   │   │       └── page.tsx
│   │   ├── layout.tsx
│   │   ├── providers.tsx
│   │   └── config/
│   │       └── wagmi.ts
│   ├── components/
│   │   ├── ListingCard.tsx
│   │   ├── PurchaseButton.tsx
│   │   ├── EscrowStatus.tsx
│   │   └── DisputeButton.tsx
│   ├── lib/
│   │   └── api.ts           # API client functions
│   ├── package.json
│   └── tsconfig.json
│
├── .env.example              # Environment variables template
├── DEPLOYMENT.md             # Deployment instructions
├── README.md                 # Project overview
└── package.json              # Root workspace config
```

## Key Components

### Smart Contracts

1. **MarketplaceEscrowFactory**: Creates escrow instances and manages seller stakes
2. **MarketplaceEscrow**: Individual order escrow with automatic release windows
3. **SellerStakeVault**: Manages seller stakes with tiered requirements

### Backend Services

1. **EVM Indexer**: Monitors blockchain events and syncs order states
2. **NFT Detector**: Verifies NFT transfers for delivery confirmation
3. **Digital Verification**: Generates signed URLs for digital downloads
4. **Shipping Verification**: Stub for physical delivery tracking

### Frontend Pages

1. **Marketplace**: Browse and search listings
2. **Create Listing**: Seller listing creation form
3. **Order Details**: Escrow status and actions
4. **Stakes Dashboard**: Seller stake management
5. **Admin Disputes**: Admin dispute resolution interface

## Data Flow

1. **Listing Creation**: Seller creates listing → Backend stores → Frontend displays
2. **Order Creation**: Buyer purchases → Factory creates escrow → Stake locked → Order funded
3. **Delivery**: Seller marks delivered → NFT transfer detected → Order status updated
4. **Release**: Release window expires → Escrow auto-releases → Stake unlocked
5. **Dispute**: Buyer opens dispute → Admins vote → Resolution executed → Stake slashed/unlocked

## Technology Stack

- **Smart Contracts**: Solidity 0.8.20, Hardhat
- **Backend**: Node.js, TypeScript, Express, Prisma, PostgreSQL
- **Frontend**: Next.js 14, React, Tailwind CSS, wagmi, viem
- **Blockchain**: Ethereum, Base (EVM-compatible)


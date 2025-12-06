import { createPublicClient, http, parseAbiItem, getAddress } from 'viem';
import { mainnet, base } from 'viem/chains';
import { prisma } from '../lib/prisma';

const ETHEREUM_CHAIN_ID = 1;
const BASE_CHAIN_ID = 8453;

// ERC721 Transfer event signature
const ERC721_TRANSFER_EVENT = parseAbiItem(
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
);

// ERC1155 TransferSingle event signature
const ERC1155_TRANSFER_SINGLE_EVENT = parseAbiItem(
  'event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)'
);

// MarketplaceEscrow events
const ESCROW_FUNDED_EVENT = parseAbiItem(
  'event OrderFunded(address indexed buyer, uint256 amount)'
);

const ESCROW_DELIVERED_EVENT = parseAbiItem(
  'event OrderDelivered(uint256 indexed timestamp)'
);

const ESCROW_RELEASED_EVENT = parseAbiItem(
  'event OrderReleased(address indexed seller, uint256 sellerAmount, address indexed platform, uint256 platformFee)'
);

const ESCROW_REFUNDED_EVENT = parseAbiItem(
  'event OrderRefunded(address indexed buyer, uint256 amount)'
);

const ESCROW_DISPUTE_OPENED_EVENT = parseAbiItem(
  'event DisputeOpened(address indexed openedBy)'
);

const ESCROW_DISPUTE_RESOLVED_EVENT = parseAbiItem(
  'event DisputeResolved(address indexed winner, bool buyerWins)'
);

interface IndexerConfig {
  chainId: number;
  rpcUrl: string;
  escrowFactoryAddress: `0x${string}`;
  startBlock?: bigint;
}

class EVMIndexer {
  private clients: Map<number, ReturnType<typeof createPublicClient>> = new Map();
  private configs: IndexerConfig[] = [];
  private isRunning = false;
  private lastProcessedBlocks: Map<number, bigint> = new Map();

  constructor() {
    this.setupChains();
  }

  private setupChains() {
    const ethereumRpc = process.env.ETHEREUM_RPC_URL || 'https://eth.llamarpc.com';
    const baseRpc = process.env.BASE_RPC_URL || 'https://mainnet.base.org';
    const factoryAddress = process.env.ESCROW_FACTORY_ADDRESS as `0x${string}`;

    if (!factoryAddress) {
      throw new Error('ESCROW_FACTORY_ADDRESS not set');
    }

    this.configs = [
      {
        chainId: ETHEREUM_CHAIN_ID,
        rpcUrl: ethereumRpc,
        escrowFactoryAddress: factoryAddress,
      },
      {
        chainId: BASE_CHAIN_ID,
        rpcUrl: baseRpc,
        escrowFactoryAddress: factoryAddress,
      },
    ];

    // Create viem clients
    this.configs.forEach((config) => {
      const chain = config.chainId === ETHEREUM_CHAIN_ID ? mainnet : base;
      const client = createPublicClient({
        chain,
        transport: http(config.rpcUrl),
      });
      this.clients.set(config.chainId, client);
    });
  }

  async start() {
    if (this.isRunning) {
      console.log('Indexer already running');
      return;
    }

    this.isRunning = true;
    console.log('Starting EVM indexer...');

    // Initialize last processed blocks from database
    await this.initializeLastProcessedBlocks();

    // Start indexing loop
    this.indexLoop();
  }

  private async initializeLastProcessedBlocks() {
    for (const config of this.configs) {
      const lastTx = await prisma.transaction.findFirst({
        where: { chainId: config.chainId },
        orderBy: { blockNumber: 'desc' },
      });

      if (lastTx && lastTx.blockNumber) {
        this.lastProcessedBlocks.set(config.chainId, BigInt(lastTx.blockNumber.toString()));
      } else {
        // Start from current block - 1000 blocks
        const client = this.clients.get(config.chainId);
        if (client) {
          const currentBlock = await client.getBlockNumber();
          this.lastProcessedBlocks.set(config.chainId, currentBlock - 1000n);
        }
      }
    }
  }

  private async indexLoop() {
    while (this.isRunning) {
      try {
        for (const config of this.configs) {
          await this.indexChain(config);
        }
      } catch (error) {
        console.error('Indexer error:', error);
      }

      // Wait 12 seconds before next iteration (block time ~12s)
      await new Promise((resolve) => setTimeout(resolve, 12000));
    }
  }

  private async indexChain(config: IndexerConfig) {
    const client = this.clients.get(config.chainId);
    if (!client) return;

    const lastBlock = this.lastProcessedBlocks.get(config.chainId) || 0n;
    const currentBlock = await client.getBlockNumber();
    const toBlock = lastBlock + 100n > currentBlock ? currentBlock : lastBlock + 100n;

    if (toBlock <= lastBlock) return;

    console.log(`Indexing ${config.chainId} from ${lastBlock} to ${toBlock}`);

    try {
      // Index escrow events
      await this.indexEscrowEvents(client, config, lastBlock, toBlock);

      // Index NFT transfers
      await this.indexNFTTransfers(client, config, lastBlock, toBlock);

      this.lastProcessedBlocks.set(config.chainId, toBlock);
    } catch (error) {
      console.error(`Error indexing chain ${config.chainId}:`, error);
    }
  }

  private async indexEscrowEvents(
    client: ReturnType<typeof createPublicClient>,
    config: IndexerConfig,
    fromBlock: bigint,
    toBlock: bigint
  ) {
    // Get all escrow contracts from orders
    const orders = await prisma.order.findMany({
      where: {
        chainId: config.chainId,
        escrowAddress: { not: null },
      },
      select: { escrowAddress: true },
    });

    const escrowAddresses = orders.map((o) => o.escrowAddress as `0x${string}`);

    if (escrowAddresses.length === 0) return;

    // Index each escrow contract
    for (const escrowAddress of escrowAddresses) {
      try {
        // OrderFunded
        const fundedLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_FUNDED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of fundedLogs) {
          await this.handleOrderFunded(config.chainId, escrowAddress, log);
        }

        // OrderDelivered
        const deliveredLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_DELIVERED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of deliveredLogs) {
          await this.handleOrderDelivered(config.chainId, escrowAddress, log);
        }

        // OrderReleased
        const releasedLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_RELEASED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of releasedLogs) {
          await this.handleOrderReleased(config.chainId, escrowAddress, log);
        }

        // OrderRefunded
        const refundedLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_REFUNDED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of refundedLogs) {
          await this.handleOrderRefunded(config.chainId, escrowAddress, log);
        }

        // DisputeOpened
        const disputeLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_DISPUTE_OPENED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of disputeLogs) {
          await this.handleDisputeOpened(config.chainId, escrowAddress, log);
        }

        // DisputeResolved
        const resolvedLogs = await client.getLogs({
          address: escrowAddress,
          event: ESCROW_DISPUTE_RESOLVED_EVENT,
          fromBlock,
          toBlock,
        });

        for (const log of resolvedLogs) {
          await this.handleDisputeResolved(config.chainId, escrowAddress, log);
        }
      } catch (error) {
        console.error(`Error indexing escrow ${escrowAddress}:`, error);
      }
    }
  }

  private async indexNFTTransfers(
    client: ReturnType<typeof createPublicClient>,
    config: IndexerConfig,
    fromBlock: bigint,
    toBlock: bigint
  ) {
    // Get NFT contract addresses from listings
    const listings = await prisma.listing.findMany({
      where: {
        itemType: 'NFT',
        nftContractAddress: { not: null },
      },
      select: { nftContractAddress: true, nftStandard: true },
    });

    for (const listing of listings) {
      if (!listing.nftContractAddress) continue;

      const contractAddress = getAddress(listing.nftContractAddress);

      try {
        if (listing.nftStandard === 'ERC721') {
          const logs = await client.getLogs({
            address: contractAddress,
            event: ERC721_TRANSFER_EVENT,
            fromBlock,
            toBlock,
          });

          for (const log of logs) {
            await this.handleERC721Transfer(config.chainId, log);
          }
        } else if (listing.nftStandard === 'ERC1155') {
          const logs = await client.getLogs({
            address: contractAddress,
            event: ERC1155_TRANSFER_SINGLE_EVENT,
            fromBlock,
            toBlock,
          });

          for (const log of logs) {
            await this.handleERC1155Transfer(config.chainId, log);
          }
        }
      } catch (error) {
        console.error(`Error indexing NFT transfers for ${contractAddress}:`, error);
      }
    }
  }

  private async handleOrderFunded(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.findUnique({
      where: { escrowAddress },
    });

    if (!order) return;

    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'funded',
        fundedAt: new Date(),
      },
    });

    await prisma.transaction.create({
      data: {
        userId: order.buyerId,
        orderId: order.id,
        type: 'payment',
        amount: Number(log.args.amount) / 1e6, // USDC has 6 decimals
        chainId,
        txHash: log.transactionHash,
        blockNumber: BigInt(log.blockNumber),
        status: 'confirmed',
        confirmedAt: new Date(),
      },
    });
  }

  private async handleOrderDelivered(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.update({
      where: { escrowAddress },
      data: {
        status: 'delivered',
        deliveredAt: new Date(),
      },
    });
  }

  private async handleOrderReleased(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.update({
      where: { escrowAddress },
      data: {
        status: 'released',
        releasedAt: new Date(),
        canAutoRelease: false,
      },
    });

    // Update seller reputation
    await this.updateReputation(order.sellerId, 'sale_completed');
  }

  private async handleOrderRefunded(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.update({
      where: { escrowAddress },
      data: {
        status: 'resolved',
        cancelledAt: new Date(),
      },
    });

    await prisma.transaction.create({
      data: {
        userId: order.buyerId,
        orderId: order.id,
        type: 'refund',
        amount: Number(log.args.amount) / 1e6,
        chainId,
        txHash: log.transactionHash,
        blockNumber: BigInt(log.blockNumber),
        status: 'confirmed',
        confirmedAt: new Date(),
      },
    });
  }

  private async handleDisputeOpened(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.findUnique({
      where: { escrowAddress },
    });

    if (!order) return;

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'disputed' },
    });

    // Create dispute record if not exists
    await prisma.dispute.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        openedBy: order.buyerId,
        reason: 'Order dispute',
        description: 'Dispute opened via smart contract',
        status: 'open',
        adminVotes: {},
      },
      update: {
        status: 'open',
      },
    });
  }

  private async handleDisputeResolved(
    chainId: number,
    escrowAddress: string,
    log: any
  ) {
    const order = await prisma.order.findUnique({
      where: { escrowAddress },
    });

    if (!order) return;

    const buyerWins = log.args.buyerWins as boolean;

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'resolved' },
    });

    await prisma.dispute.update({
      where: { orderId: order.id },
      data: {
        status: 'resolved',
        resolvedAt: new Date(),
        resolvedBy: log.args.winner as string,
        resolution: buyerWins ? 'buyer_wins' : 'seller_wins',
      },
    });

    // Update reputation
    if (buyerWins) {
      await this.updateReputation(order.sellerId, 'dispute_lost');
    } else {
      await this.updateReputation(order.sellerId, 'dispute_won');
    }
  }

  private async handleERC721Transfer(chainId: number, log: any) {
    const contractAddress = getAddress(log.address);
    const tokenId = log.args.tokenId?.toString();
    const to = getAddress(log.args.to as string);

    if (!tokenId) return;

    // Check if this NFT is part of an order
    const listing = await prisma.listing.findFirst({
      where: {
        nftContractAddress: contractAddress.toLowerCase(),
        nftTokenId: tokenId,
        itemType: 'NFT',
      },
      include: {
        orders: {
          where: {
            status: 'delivered',
            chainId,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { buyer: true },
        },
      },
    });

    if (listing && listing.orders.length > 0) {
      const order = listing.orders[0];
      const buyerAddress = order.buyer.walletAddress.toLowerCase();

      if (to.toLowerCase() === buyerAddress) {
        // NFT delivered to buyer
        await prisma.nft.create({
          data: {
            ownerId: order.buyerId,
            contractAddress,
            tokenId,
            standard: 'ERC721',
            chainId,
            transferredAt: new Date(),
            transferTxHash: log.transactionHash,
          },
        });

        // Mark order as delivered if not already
        if (order.status === 'funded') {
          await prisma.order.update({
            where: { id: order.id },
            data: {
              status: 'delivered',
              deliveredAt: new Date(),
            },
          });
        }
      }
    }
  }

  private async handleERC1155Transfer(chainId: number, log: any) {
    const contractAddress = getAddress(log.address);
    const tokenId = log.args.id?.toString();
    const to = getAddress(log.args.to as string);

    if (!tokenId) return;

    // Similar logic to ERC721
    const listing = await prisma.listing.findFirst({
      where: {
        nftContractAddress: contractAddress.toLowerCase(),
        nftTokenId: tokenId,
        itemType: 'NFT',
      },
      include: {
        orders: {
          where: {
            status: 'delivered',
            chainId,
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { buyer: true },
        },
      },
    });

    if (listing && listing.orders.length > 0) {
      const order = listing.orders[0];
      const buyerAddress = order.buyer.walletAddress.toLowerCase();

      if (to.toLowerCase() === buyerAddress) {
        await prisma.nft.create({
          data: {
            ownerId: order.buyerId,
            contractAddress,
            tokenId,
            standard: 'ERC1155',
            chainId,
            transferredAt: new Date(),
            transferTxHash: log.transactionHash,
          },
        });

        if (order.status === 'funded') {
          await prisma.order.update({
            where: { id: order.id },
            data: {
              status: 'delivered',
              deliveredAt: new Date(),
            },
          });
        }
      }
    }
  }

  private async updateReputation(userId: string, event: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return;

    let scoreChange = 0;
    let totalSales = user.totalSales;
    let positiveReviews = user.positiveReviews;
    let negativeReviews = user.negativeReviews;

    switch (event) {
      case 'sale_completed':
        scoreChange = 10;
        totalSales += 1;
        positiveReviews += 1;
        break;
      case 'dispute_lost':
        scoreChange = -50;
        negativeReviews += 1;
        break;
      case 'dispute_won':
        scoreChange = 5;
        break;
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        reputationScore: Math.max(0, user.reputationScore + scoreChange),
        totalSales,
        positiveReviews,
        negativeReviews,
      },
    });
  }

  stop() {
    this.isRunning = false;
  }
}

let indexerInstance: EVMIndexer | null = null;

export function startIndexer() {
  if (!indexerInstance) {
    indexerInstance = new EVMIndexer();
    indexerInstance.start();
  }
  return indexerInstance;
}


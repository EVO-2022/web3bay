import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { checkNFTTransfer } from '../services/nftDetector';

const router = Router();

// Check NFT transfer for an order
router.post('/check-transfer', async (req: Request, res: Response) => {
  try {
    const { orderId, contractAddress, tokenId, chainId } = req.body;

    if (!orderId || !contractAddress || !tokenId || chainId === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        listing: true,
        buyer: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.listing.itemType !== 'NFT') {
      return res.status(400).json({ error: 'Order is not for an NFT' });
    }

    const transferred = await checkNFTTransfer(
      contractAddress,
      tokenId,
      order.buyer.walletAddress,
      chainId
    );

    if (transferred) {
      // Update order status
      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'delivered',
          deliveredAt: new Date(),
        },
      });

      // Create NFT record
      await prisma.nft.create({
        data: {
          ownerId: order.buyerId,
          contractAddress,
          tokenId,
          standard: order.listing.nftStandard || 'ERC721',
          chainId,
          transferredAt: new Date(),
        },
      });
    }

    res.json({ transferred });
  } catch (error) {
    console.error('Error checking NFT transfer:', error);
    res.status(500).json({ error: 'Failed to check NFT transfer' });
  }
});

// Get NFTs for a user
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const nfts = await prisma.nft.findMany({
      where: { ownerId: req.params.userId },
      orderBy: { transferredAt: 'desc' },
    });

    res.json(nfts);
  } catch (error) {
    console.error('Error fetching NFTs:', error);
    res.status(500).json({ error: 'Failed to fetch NFTs' });
  }
});

export { router as nftRouter };


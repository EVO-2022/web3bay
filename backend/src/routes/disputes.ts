import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

const router = Router();

const createDisputeSchema = z.object({
  orderId: z.string(),
  reason: z.string().min(1).max(100),
  description: z.string().min(1).max(2000),
});

const voteSchema = z.object({
  adminAddress: z.string(),
  vote: z.enum(['buyer', 'seller']),
});

// Get all disputes
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;

    const where: any = {};
    if (status) where.status = status;

    const disputes = await prisma.dispute.findMany({
      where,
      include: {
        order: {
          include: {
            listing: true,
            buyer: {
              select: {
                id: true,
                walletAddress: true,
                username: true,
              },
            },
            seller: {
              select: {
                id: true,
                walletAddress: true,
                username: true,
              },
            },
          },
        },
      },
      orderBy: { openedAt: 'desc' },
    });

    res.json(disputes);
  } catch (error) {
    console.error('Error fetching disputes:', error);
    res.status(500).json({ error: 'Failed to fetch disputes' });
  }
});

// Get single dispute
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const dispute = await prisma.dispute.findUnique({
      where: { id: req.params.id },
      include: {
        order: {
          include: {
            listing: true,
            buyer: true,
            seller: true,
            transactions: true,
          },
        },
      },
    });

    if (!dispute) {
      return res.status(404).json({ error: 'Dispute not found' });
    }

    res.json(dispute);
  } catch (error) {
    console.error('Error fetching dispute:', error);
    res.status(500).json({ error: 'Failed to fetch dispute' });
  }
});

// Create dispute
router.post('/', async (req: Request, res: Response) => {
  try {
    const data = createDisputeSchema.parse(req.body);

    // Verify order exists and is in correct status
    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ error: 'Disputes can only be opened for delivered orders' });
    }

    // Check if dispute already exists
    const existingDispute = await prisma.dispute.findUnique({
      where: { orderId: data.orderId },
    });

    if (existingDispute) {
      return res.status(400).json({ error: 'Dispute already exists for this order' });
    }

    const dispute = await prisma.dispute.create({
      data: {
        ...data,
        openedBy: order.buyerId,
        adminVotes: {},
      },
      include: {
        order: {
          include: {
            listing: true,
            buyer: true,
            seller: true,
          },
        },
      },
    });

    // Update order status
    await prisma.order.update({
      where: { id: data.orderId },
      data: { status: 'disputed' },
    });

    res.status(201).json(dispute);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Error creating dispute:', error);
    res.status(500).json({ error: 'Failed to create dispute' });
  }
});

// Admin vote on dispute
router.post('/:id/vote', async (req: Request, res: Response) => {
  try {
    const { adminAddress, vote } = voteSchema.parse(req.body);

    const dispute = await prisma.dispute.findUnique({
      where: { id: req.params.id },
    });

    if (!dispute) {
      return res.status(404).json({ error: 'Dispute not found' });
    }

    if (dispute.status !== 'open') {
      return res.status(400).json({ error: 'Dispute is not open' });
    }

    const adminVotes = dispute.adminVotes as any;
    
    // Check if admin already voted
    if (adminVotes[adminAddress]) {
      return res.status(400).json({ error: 'Admin already voted' });
    }

    // Record vote
    adminVotes[adminAddress] = {
      vote,
      timestamp: new Date().toISOString(),
    };

    // Count votes
    const votes = Object.values(adminVotes) as any[];
    const buyerVotes = votes.filter((v) => v.vote === 'buyer').length;
    const sellerVotes = votes.filter((v) => v.vote === 'seller').length;

    // Resolve if 2 votes reached
    if (buyerVotes >= 2 || sellerVotes >= 2) {
      const resolution = buyerVotes >= 2 ? 'buyer_wins' : 'seller_wins';

      await prisma.dispute.update({
        where: { id: dispute.id },
        data: {
          status: 'resolved',
          resolvedAt: new Date(),
          resolvedBy: adminAddress,
          resolution,
          adminVotes,
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: dispute.orderId },
        data: { status: 'resolved' },
      });

      // Update reputation
      const order = await prisma.order.findUnique({
        where: { id: dispute.orderId },
      });

      if (order) {
        if (resolution === 'buyer_wins') {
          await prisma.user.update({
            where: { id: order.sellerId },
            data: {
              reputationScore: { decrement: 50 },
              negativeReviews: { increment: 1 },
            },
          });
        } else {
          await prisma.user.update({
            where: { id: order.sellerId },
            data: {
              reputationScore: { increment: 5 },
            },
          });
        }
      }
    } else {
      // Update votes
      await prisma.dispute.update({
        where: { id: dispute.id },
        data: { adminVotes },
      });
    }

    const updated = await prisma.dispute.findUnique({
      where: { id: dispute.id },
      include: {
        order: true,
      },
    });

    res.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Error voting on dispute:', error);
    res.status(500).json({ error: 'Failed to vote on dispute' });
  }
});

export { router as disputesRouter };


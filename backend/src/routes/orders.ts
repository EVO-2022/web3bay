import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

const router = Router();

const createOrderSchema = z.object({
  listingId: z.string(),
  buyerId: z.string(),
  escrowAddress: z.string(),
  orderAmount: z.number().positive(),
  chainId: z.number().int().refine((n) => n === 1 || n === 8453, {
    message: 'Chain ID must be 1 (Ethereum) or 8453 (Base)',
  }),
  releaseWindow: z.number().int().positive(),
});

// Get all orders
router.get('/', async (req: Request, res: Response) => {
  try {
    const { buyerId, sellerId, status, chainId } = req.query;

    const where: any = {};
    if (buyerId) where.buyerId = buyerId;
    if (sellerId) where.sellerId = sellerId;
    if (status) where.status = status;
    if (chainId) where.chainId = parseInt(chainId as string);

    const orders = await prisma.order.findMany({
      where,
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
        dispute: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        listing: true,
        buyer: true,
        seller: true,
        dispute: true,
        transactions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Create order
router.post('/', async (req: Request, res: Response) => {
  try {
    const data = createOrderSchema.parse(req.body);

    // Get listing to verify seller
    const listing = await prisma.listing.findUnique({
      where: { id: data.listingId },
    });

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    if (listing.status !== 'active') {
      return res.status(400).json({ error: 'Listing is not active' });
    }

    const order = await prisma.order.create({
      data: {
        ...data,
        sellerId: listing.sellerId,
        status: 'created',
      },
      include: {
        listing: true,
        buyer: true,
        seller: true,
      },
    });

    res.status(201).json(order);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Update order status
router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const validStatuses = ['created', 'funded', 'delivered', 'released', 'disputed', 'resolved', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updateData: any = { status };
    if (status === 'funded') updateData.fundedAt = new Date();
    if (status === 'delivered') updateData.deliveredAt = new Date();
    if (status === 'released') updateData.releasedAt = new Date();
    if (status === 'cancelled') updateData.cancelledAt = new Date();

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: updateData,
    });

    res.json(order);
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Failed to update order' });
  }
});

// Check auto-release eligibility
router.get('/:id/auto-release', async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'delivered' || !order.deliveredAt) {
      return res.json({ canAutoRelease: false });
    }

    const now = new Date();
    const deliveredAt = order.deliveredAt;
    const releaseTime = new Date(deliveredAt.getTime() + order.releaseWindow * 1000);

    const canAutoRelease = now >= releaseTime;

    // Update order if eligible
    if (canAutoRelease && !order.canAutoRelease) {
      await prisma.order.update({
        where: { id: order.id },
        data: { canAutoRelease: true },
      });
    }

    res.json({
      canAutoRelease,
      deliveredAt: deliveredAt.toISOString(),
      releaseTime: releaseTime.toISOString(),
      releaseWindow: order.releaseWindow,
    });
  } catch (error) {
    console.error('Error checking auto-release:', error);
    res.status(500).json({ error: 'Failed to check auto-release' });
  }
});

export { router as ordersRouter };


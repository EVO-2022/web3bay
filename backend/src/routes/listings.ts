import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

const router = Router();

const createListingSchema = z.object({
  sellerId: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  price: z.number().positive(),
  itemType: z.enum(['Physical', 'Digital', 'NFT']),
  category: z.string().optional(),
  images: z.array(z.string().url()).optional(),
  digitalFileUrl: z.string().url().optional(),
  nftContractAddress: z.string().optional(),
  nftTokenId: z.string().optional(),
  nftStandard: z.enum(['ERC721', 'ERC1155']).optional(),
  shippingAddress: z.string().optional(),
  shippingCost: z.number().nonnegative().optional(),
});

// Get all listings
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, itemType, category, minPrice, maxPrice } = req.query;

    const where: any = {};
    if (status) where.status = status;
    if (itemType) where.itemType = itemType;
    if (category) where.category = category;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice as string);
      if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
    }

    const listings = await prisma.listing.findMany({
      where,
      include: {
        seller: {
          select: {
            id: true,
            walletAddress: true,
            username: true,
            reputationScore: true,
          },
        },
        orders: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(listings);
  } catch (error) {
    console.error('Error fetching listings:', error);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// Get single listing
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
      include: {
        seller: {
          select: {
            id: true,
            walletAddress: true,
            username: true,
            reputationScore: true,
            totalSales: true,
            positiveReviews: true,
            negativeReviews: true,
          },
        },
      },
    });

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    res.json(listing);
  } catch (error) {
    console.error('Error fetching listing:', error);
    res.status(500).json({ error: 'Failed to fetch listing' });
  }
});

// Create listing
router.post('/', async (req: Request, res: Response) => {
  try {
    const data = createListingSchema.parse(req.body);

    // Validate item type specific fields
    if (data.itemType === 'Digital' && !data.digitalFileUrl) {
      return res.status(400).json({ error: 'Digital listings require digitalFileUrl' });
    }
    if (data.itemType === 'NFT') {
      if (!data.nftContractAddress || !data.nftTokenId || !data.nftStandard) {
        return res.status(400).json({ error: 'NFT listings require contract address, token ID, and standard' });
      }
    }
    if (data.itemType === 'Physical' && !data.shippingAddress) {
      return res.status(400).json({ error: 'Physical listings require shipping address' });
    }

    // Check for prohibited items
    const prohibitedKeywords = ['weapon', 'drug', 'financial instrument', 'crypto currency', 'token sale'];
    const titleLower = data.title.toLowerCase();
    const descLower = data.description.toLowerCase();
    const isProhibited = prohibitedKeywords.some(keyword => 
      titleLower.includes(keyword) || descLower.includes(keyword)
    );

    const listing = await prisma.listing.create({
      data: {
        ...data,
        isProhibited,
        status: isProhibited ? 'cancelled' : 'active',
      },
      include: {
        seller: {
          select: {
            id: true,
            walletAddress: true,
            username: true,
            reputationScore: true,
          },
        },
      },
    });

    res.status(201).json(listing);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Error creating listing:', error);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

// Update listing
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
    });

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const updateData: any = {};
    if (req.body.title) updateData.title = req.body.title;
    if (req.body.description) updateData.description = req.body.description;
    if (req.body.price !== undefined) updateData.price = req.body.price;
    if (req.body.status) updateData.status = req.body.status;
    if (req.body.images) updateData.images = req.body.images;

    const updated = await prisma.listing.update({
      where: { id: req.params.id },
      data: updateData,
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating listing:', error);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

// Delete listing
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.listing.update({
      where: { id: req.params.id },
      data: { status: 'cancelled' },
    });

    res.json({ message: 'Listing cancelled' });
  } catch (error) {
    console.error('Error deleting listing:', error);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
});

export { router as listingsRouter };


import { Router, Request, Response } from 'express';
import { startIndexer } from '../services/indexer';

const router = Router();

// Start indexer
router.post('/start', async (req: Request, res: Response) => {
  try {
    startIndexer();
    res.json({ message: 'Indexer started' });
  } catch (error) {
    console.error('Error starting indexer:', error);
    res.status(500).json({ error: 'Failed to start indexer' });
  }
});

// Get indexer status
router.get('/status', async (req: Request, res: Response) => {
  res.json({ status: 'running' });
});

export { router as indexerRouter };


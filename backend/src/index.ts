import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { listingsRouter } from './routes/listings';
import { ordersRouter } from './routes/orders';
import { disputesRouter } from './routes/disputes';
import { usersRouter } from './routes/users';
import { nftRouter } from './routes/nft';
import { indexerRouter } from './routes/indexer';
import { startIndexer } from './services/indexer';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/listings', listingsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/disputes', disputesRouter);
app.use('/api/users', usersRouter);
app.use('/api/nft', nftRouter);
app.use('/api/indexer', indexerRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
  
  // Start indexer
  if (process.env.ENABLE_INDEXER === 'true') {
    startIndexer();
  }
});


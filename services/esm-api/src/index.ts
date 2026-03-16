import express from 'express';
import dotenv from 'dotenv';
import eventRoutes from './routes/events.js';
import objectTypeRegistry from './services/objectTypeRegistry.js';

dotenv.config();

const app = express();
const PORT = process.env.ESM_PORT || 5100;

app.use(express.json());

app.use('/event', eventRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'esm-api' });
});

objectTypeRegistry.loadFromDB().then(() => {
  app.listen(PORT, () => {
    console.log(`ESM API running on port ${PORT}`);
  });
});

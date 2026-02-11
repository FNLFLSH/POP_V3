import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

console.log('Loading environment...');
dotenv.config();

console.log('Loading routes...');
import publicRoutes from './routes/public.js';
import hostRoutes from './routes/host.js';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import webhookRoutes from './routes/webhooks.js';

console.log('Routes loaded');

console.log('Creating Express app...');
const app = express();
const PORT = process.env.PORT || 5000;
console.log(`Port set to ${PORT}`);

// Middleware
console.log('Setting up middleware...');
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Webhook routes must be before body parsing middleware for Stripe
console.log('Setting up routes...');
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

// Regular routes
app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/host', hostRoutes);
app.use('/api/admin', adminRoutes);
console.log('Routes configured');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

console.log('Starting server...');
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


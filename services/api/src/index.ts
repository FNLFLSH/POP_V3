import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { setupWebSocketServer } from './websocket/server.js';
import redisService from './services/redis.js';
import { initializeMCP } from './mcp/server.js';

console.log('Loading environment...');
dotenv.config();

console.log('Loading routes...');
import publicRoutes from './routes/public.js';
import hostRoutes from './routes/host.js';
import adminRoutes from './routes/admin.js';
import authRoutes from './routes/auth.js';
import webhookRoutes from './routes/webhooks.js';
import spatialRoutes from './routes/spatial.js';
import aiRoutes from './routes/ai.js';

console.log('Routes loaded');

console.log('Creating Express app...');
const app = express();
const httpServer = createServer(app);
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
app.use('/api/host', spatialRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
console.log('Routes configured');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Initialize Redis
console.log('Connecting to Redis...');
redisService.connect().catch((err) => {
  console.error('Failed to connect to Redis:', err);
  console.log('Continuing without Redis (some features may be limited)');
});

// Initialize MCP server
console.log('Initializing MCP server...');
initializeMCP().catch((err) => {
  console.error('Failed to initialize MCP:', err);
  console.log('Continuing without MCP (AI agent features will be disabled)');
});

// Setup WebSocket server
console.log('Setting up WebSocket server...');
setupWebSocketServer(httpServer);

console.log('Starting server...');
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server available at ws://localhost:${PORT}/socket.io`);
});


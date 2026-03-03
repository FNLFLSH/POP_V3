import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { authenticateToken } from '../middleware/auth.js';
import jwt from 'jsonwebtoken';
import spatialSync from './spatialSync.js';
import roomManager from './roomManager.js';
import { setupAgentHandlers } from './agentHandler.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  businessId?: string;
}

export function setupWebSocketServer(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*', // Configure appropriately for production
      methods: ['GET', 'POST'],
    },
    path: '/socket.io',
  });

  // Authentication middleware for socket connections
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as any;
      socket.userId = decoded.id;
      socket.businessId = decoded.business_id;
      
      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`Client connected: ${socket.id} (User: ${socket.userId})`);

    // Setup agent handlers for this socket
    if (socket.userId && socket.businessId) {
      setupAgentHandlers(socket, socket.userId, socket.businessId);
    }

    // Join event room
    socket.on('join:event', (eventId: string) => {
      if (!socket.userId || !socket.businessId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      const room = `event:${eventId}`;
      socket.join(room);
      roomManager.addUserToRoom(room, socket.id, socket.userId!, socket.businessId!);
      
      console.log(`User ${socket.userId} joined room ${room}`);
      socket.emit('joined', { room, eventId });
    });

    // Leave event room
    socket.on('leave:event', (eventId: string) => {
      const room = `event:${eventId}`;
      socket.leave(room);
      roomManager.removeUserFromRoom(room, socket.id);
      
      console.log(`User ${socket.userId} left room ${room}`);
    });

    // Handle spatial updates
    socket.on('spatial:update', async (data: { eventId: string; type: string; payload: any }) => {
      if (!socket.userId || !socket.businessId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      try {
        await spatialSync.handleSpatialUpdate(
          socket.userId,
          socket.businessId,
          data.eventId,
          data.type,
          data.payload
        );

        // Broadcast to other users in the room
        const room = `event:${data.eventId}`;
        socket.to(room).emit('spatial:updated', {
          userId: socket.userId,
          type: data.type,
          payload: data.payload,
          timestamp: new Date().toISOString(),
        });
      } catch (error: any) {
        socket.emit('error', { message: error.message });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
      roomManager.removeUser(socket.id);
    });
  });

  return io;
}


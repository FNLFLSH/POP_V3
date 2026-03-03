import { Socket } from 'socket.io';
import { processMessage, isInitialized } from '../mcp/server.js';
import { AgentContext } from '../mcp/agents/eventPlanner.js';
import analyticsService from '../services/analytics.js';

/**
 * WebSocket Agent Handler
 * Connects frontend chat to MCP Event Planner Agent
 */

// Store conversation contexts per socket
const conversationContexts = new Map<string, AgentContext>();

export function setupAgentHandlers(socket: Socket, userId: string, businessId: string) {
  // Initialize conversation context for this socket
  const contextKey = socket.id;
  conversationContexts.set(contextKey, {
    userId,
    businessId,
    conversationHistory: [],
  });

  // Handle agent messages from frontend
  socket.on('agent:message', async (data: { type: string; content: string }) => {
    try {
      if (!isInitialized()) {
        socket.emit('agent:response', {
          content:
            'Sorry, the AI agent is not available right now. Please check your server configuration.',
          error: true,
        });
        return;
      }

      const context = conversationContexts.get(contextKey);
      if (!context) {
        throw new Error('Conversation context not found');
      }

      console.log(`Processing agent message from user ${userId}: "${data.content}"`);

      // Process message through MCP
      const response = await processMessage({
        message: data.content,
        context,
      });

      // Update stored context
      conversationContexts.set(contextKey, response.updatedContext);

      // Send response back to frontend
      socket.emit('agent:response', {
        content: response.content,
        toolCalls: response.toolCalls,
      });

      // If event was created or updated, emit metrics update
      if (response.updatedContext.currentEventId) {
        const eventId = response.updatedContext.currentEventId;

        try {
          const metrics = await analyticsService.getEventMetrics(eventId, businessId);
          if (metrics) {
            // Emit to this socket
            socket.emit('metrics:update', { metrics });

            // Also emit to all sockets in this event's room
            socket.to(`event:${eventId}`).emit('metrics:update', { metrics });
          }
        } catch (metricsError) {
          console.error('Failed to fetch metrics after agent update:', metricsError);
        }
      }

      // If spatial config was updated via tools, emit spatial:updated event
      const spatialToolCalls = response.toolCalls?.filter(
        (tc) => tc.name === 'updateSpatialConfig' || tc.name === 'getSpatialConfig'
      );

      if (spatialToolCalls && spatialToolCalls.length > 0 && response.updatedContext.currentEventId) {
        const eventId = response.updatedContext.currentEventId;
        const spatialUpdate = spatialToolCalls[spatialToolCalls.length - 1]?.result;

        if (spatialUpdate?.spatial_config) {
          socket.emit('spatial:updated', spatialUpdate.spatial_config);
          socket.to(`event:${eventId}`).emit('spatial:updated', spatialUpdate.spatial_config);
        }
      }
    } catch (error: any) {
      console.error('Error handling agent message:', error);
      socket.emit('agent:response', {
        content: `Sorry, I encountered an error: ${error.message}. Please try again.`,
        error: true,
      });
    }
  });

  // Handle disconnect - clean up context
  socket.on('disconnect', () => {
    conversationContexts.delete(contextKey);
    console.log(`Cleaned up conversation context for socket ${contextKey}`);
  });

  // Send welcome message
  socket.emit('agent:response', {
    content: 'Welcome to POP! Tell me about your event.',
    initial: true,
  });
}

// Utility function to get current conversation context (for debugging)
export function getConversationContext(socketId: string): AgentContext | undefined {
  return conversationContexts.get(socketId);
}

// Utility function to reset conversation (if user wants to start over)
export function resetConversation(socketId: string, userId: string, businessId: string) {
  conversationContexts.set(socketId, {
    userId,
    businessId,
    conversationHistory: [],
  });
}

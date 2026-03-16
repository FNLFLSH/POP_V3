import { Socket } from 'socket.io';
import { processMessage, isInitialized } from '../mcp/server.js';
import { AgentContext } from '../mcp/agents/eventPlanner.js';
import analyticsService from '../services/analytics.js';
import pool from '../db/connection.js';

/**
 * WebSocket Agent Handler
 * Connects frontend chat to MCP Event Planner Agent
 * Conversation context is persisted to DB so it survives reconnects
 */

// In-memory cache per socket (fast access during active session)
const conversationContexts = new Map<string, AgentContext>();

// ==================== DB HELPERS ====================

async function loadSession(userId: string, businessId: string): Promise<AgentContext> {
  const result = await pool.query(
    `SELECT event_id, conversation_history
     FROM agent_sessions
     WHERE user_id = $1 AND business_id = $2
     LIMIT 1`,
    [userId, businessId]
  );

  if (result.rows.length > 0) {
    const row = result.rows[0];
    return {
      userId,
      businessId,
      currentEventId: row.event_id ?? undefined,
      conversationHistory: row.conversation_history ?? [],
    };
  }

  return { userId, businessId, conversationHistory: [] };
}

async function saveSession(context: AgentContext): Promise<void> {
  await pool.query(
    `INSERT INTO agent_sessions (user_id, business_id, event_id, conversation_history, updated_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id, business_id)
     DO UPDATE SET
       event_id = EXCLUDED.event_id,
       conversation_history = EXCLUDED.conversation_history,
       updated_at = now()`,
    [
      context.userId,
      context.businessId,
      context.currentEventId ?? null,
      JSON.stringify(context.conversationHistory),
    ]
  );
}

// ==================== SOCKET HANDLERS ====================

export async function setupAgentHandlers(socket: Socket, userId: string, businessId: string) {
  const contextKey = socket.id;

  // Load existing session from DB (restores history across reconnects)
  try {
    const context = await loadSession(userId, businessId);
    conversationContexts.set(contextKey, context);
  } catch (err) {
    console.error('Failed to load agent session from DB, starting fresh:', err);
    conversationContexts.set(contextKey, { userId, businessId, conversationHistory: [] });
  }

  // Handle agent messages from frontend
  socket.on('agent:message', async (data: { type: string; content: string }) => {
    try {
      if (!isInitialized()) {
        socket.emit('agent:response', {
          content: 'Sorry, the AI agent is not available right now. Please check your server configuration.',
          error: true,
        });
        return;
      }

      const context = conversationContexts.get(contextKey);
      if (!context) {
        throw new Error('Conversation context not found');
      }

      console.log(`Processing agent message from user ${userId}: "${data.content}"`);

      const response = await processMessage({ message: data.content, context });

      // Persist updated context to DB and in-memory cache
      conversationContexts.set(contextKey, response.updatedContext);
      await saveSession(response.updatedContext).catch((err) =>
        console.error('Failed to save agent session:', err)
      );

      // Send response back to frontend
      socket.emit('agent:response', {
        content: response.content,
        toolCalls: response.toolCalls,
      });

      // Emit metrics update if an event is active
      if (response.updatedContext.currentEventId) {
        const eventId = response.updatedContext.currentEventId;
        try {
          const metrics = await analyticsService.getEventMetrics(eventId, businessId);
          if (metrics) {
            socket.emit('metrics:update', { metrics });
            socket.to(`event:${eventId}`).emit('metrics:update', { metrics });
          }
        } catch (metricsError) {
          console.error('Failed to fetch metrics after agent update:', metricsError);
        }
      }

      // Emit spatial updates if spatial tools were called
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

  // Clean up in-memory cache on disconnect (DB state is preserved)
  socket.on('disconnect', () => {
    conversationContexts.delete(contextKey);
    console.log(`Cleaned up in-memory context for socket ${contextKey}`);
  });

  // Send welcome message (with history hint if session exists)
  const existingContext = conversationContexts.get(contextKey);
  const hasHistory = (existingContext?.conversationHistory?.length ?? 0) > 0;

  socket.emit('agent:response', {
    content: hasHistory
      ? 'Welcome back! I remember where we left off. What would you like to do next?'
      : 'Welcome to POP! Tell me about your event.',
    initial: true,
  });
}

export function getConversationContext(socketId: string): AgentContext | undefined {
  return conversationContexts.get(socketId);
}

export async function resetConversation(socketId: string, userId: string, businessId: string) {
  const fresh: AgentContext = { userId, businessId, conversationHistory: [] };
  conversationContexts.set(socketId, fresh);
  await saveSession(fresh).catch((err) => console.error('Failed to reset agent session:', err));
}

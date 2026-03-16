-- Migration: 005_conversation_context.sql
-- Purpose: Persist agent conversation sessions across reconnects
-- Covers: Agent Planner Experience - "Persist Conversation Context" (P1)

CREATE TABLE IF NOT EXISTS agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  conversation_history JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One active session per user per business
CREATE UNIQUE INDEX IF NOT EXISTS agent_sessions_user_business_idx
  ON agent_sessions(user_id, business_id);

CREATE INDEX IF NOT EXISTS agent_sessions_business_idx
  ON agent_sessions(business_id);

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. businesses (Multi-tenant root)
CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_email TEXT,
  status TEXT DEFAULT 'active', -- active | paused | banned
  metadata JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- 2. events (The thing tickets are sold for)
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  status TEXT DEFAULT 'draft', -- draft | live | ended
  metadata JSONB, -- AR configs, sponsors, layouts
  created_at TIMESTAMP DEFAULT now()
);

-- 3. ticket_types (Pricing tiers + capacity)
CREATE TABLE ticket_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- GA, VIP, Early Bird
  price_cents INT NOT NULL,
  quantity_total INT, -- NULL = unlimited
  quantity_sold INT DEFAULT 0,
  sale_start TIMESTAMP,
  sale_end TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- 4. attendees (People buying tickets - not auth users)
CREATE TABLE attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  source TEXT, -- checkout, landing_page, qr_signup
  metadata JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- 5. consents (Explicit, auditable permission records)
CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendee_id UUID NOT NULL REFERENCES attendees(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL, -- sms_marketing | email_marketing | platform_updates
  consent_given BOOLEAN NOT NULL,
  consent_source TEXT NOT NULL, -- checkout | landing_page | qr
  consent_version TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- 6. tickets (The access asset - QR-based)
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id),
  attendee_id UUID NOT NULL REFERENCES attendees(id),
  status TEXT DEFAULT 'valid', -- valid | used | refunded | cancelled
  qr_code TEXT UNIQUE NOT NULL,
  transferable BOOLEAN DEFAULT false,
  metadata JSONB,
  purchased_at TIMESTAMP DEFAULT now()
);

-- 7. payments (Financial truth + audits)
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  provider TEXT NOT NULL, -- stripe
  provider_reference TEXT, -- payment_intent_id
  amount_cents INT NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT NOT NULL, -- pending | paid | failed | refunded
  metadata JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- 8. scans (Event entry + fraud prevention - append-only)
CREATE TABLE scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  device_id TEXT,
  scanned_at TIMESTAMP DEFAULT now()
);

-- 9. event_metrics (Fast dashboards - denormalized, optional but recommended)
CREATE TABLE event_metrics (
  event_id UUID PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  tickets_sold INT DEFAULT 0,
  revenue_cents INT DEFAULT 0,
  scans_count INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT now()
);

-- 10. event_activity_log (Universal analytics + future ML - append-only)
CREATE TABLE event_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL, -- ticket_purchased | ticket_scanned | refund_issued
  entity_type TEXT NOT NULL, -- ticket | attendee | event
  entity_id UUID NOT NULL,
  payload JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_events_business_id ON events(business_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_ticket_types_event_id ON ticket_types(event_id);
CREATE INDEX idx_tickets_event_id ON tickets(event_id);
CREATE INDEX idx_tickets_attendee_id ON tickets(attendee_id);
CREATE INDEX idx_tickets_qr_code ON tickets(qr_code);
CREATE INDEX idx_tickets_status ON tickets(status);
CREATE INDEX idx_payments_ticket_id ON payments(ticket_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_scans_ticket_id ON scans(ticket_id);
CREATE INDEX idx_scans_scanned_at ON scans(scanned_at);
CREATE INDEX idx_consents_attendee_id ON consents(attendee_id);
CREATE INDEX idx_consents_consent_type ON consents(consent_type);
CREATE INDEX idx_activity_log_event_type ON event_activity_log(event_type);
CREATE INDEX idx_activity_log_entity_type_id ON event_activity_log(entity_type, entity_id);
CREATE INDEX idx_activity_log_created_at ON event_activity_log(created_at);

-- Add users table for business owners (needed for auth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'host', -- host | admin
  magic_link_token TEXT,
  magic_link_expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_business_id ON users(business_id);
CREATE INDEX idx_users_magic_link_token ON users(magic_link_token);


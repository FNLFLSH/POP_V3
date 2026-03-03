-- ESM (Event Space Management) Schema
-- Separate from the ticketing system. Tables are prefixed esm_ to avoid collisions.

-- esm_events: the top-level event container
CREATE TABLE esm_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  location     TEXT,
  date         TIMESTAMP,
  layout_state JSONB DEFAULT '{}',
  created_at   TIMESTAMP DEFAULT now()
);

-- esm_roles: staff roles scoped to an event
CREATE TABLE esm_roles (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       UUID NOT NULL REFERENCES esm_events(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  tools          JSONB DEFAULT '[]',   -- string[]
  assigned_users JSONB DEFAULT '[]',   -- string[] (user ids or names)
  created_at     TIMESTAMP DEFAULT now()
);

-- esm_objects: physical objects placed in the space
CREATE TABLE esm_objects (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id         UUID NOT NULL REFERENCES esm_events(id) ON DELETE CASCADE,
  type             TEXT NOT NULL CHECK (type IN ('bartenderStation', 'vendorBooth', 'ticketStation')),
  position_x       FLOAT NOT NULL DEFAULT 0,
  position_y       FLOAT NOT NULL DEFAULT 0,
  position_z       FLOAT NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('ready', 'issue', 'pending')),
  assigned_role_id UUID REFERENCES esm_roles(id) ON DELETE SET NULL,
  created_at       TIMESTAMP DEFAULT now()
);

-- esm_permissions: per-role access rules
CREATE TABLE esm_permissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id         UUID NOT NULL REFERENCES esm_roles(id) ON DELETE CASCADE,
  allowed_actions JSONB DEFAULT '[]',  -- string[]
  hidden_fields   JSONB DEFAULT '[]',  -- string[]
  created_at      TIMESTAMP DEFAULT now()
);

-- Indexes
CREATE INDEX idx_esm_roles_event_id        ON esm_roles(event_id);
CREATE INDEX idx_esm_objects_event_id      ON esm_objects(event_id);
CREATE INDEX idx_esm_objects_role_id       ON esm_objects(assigned_role_id);
CREATE INDEX idx_esm_permissions_role_id   ON esm_permissions(role_id);

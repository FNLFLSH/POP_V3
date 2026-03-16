-- Spatial schema extensions for POP

-- Event roles table
CREATE TABLE IF NOT EXISTS event_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- host, vendor, door, dj, stage_manager, security, bartender
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name TEXT,
  permissions JSONB DEFAULT '[]'::jsonb,
  accessible_modules JSONB DEFAULT '[]'::jsonb,
  object_interaction_rights JSONB DEFAULT '[]'::jsonb,
  data_visibility JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP DEFAULT now()
);

-- Event objects table
CREATE TABLE IF NOT EXISTS event_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- ticket, inventory_item, performance_slot, etc.
  position JSONB NOT NULL, -- [x, y, z]
  state JSONB NOT NULL DEFAULT '{"current": "active", "history": [], "machine": {}}'::jsonb,
  owner_id UUID,
  role_id UUID REFERENCES event_roles(id) ON DELETE SET NULL,
  zone_id UUID,
  permissions JSONB DEFAULT '[]'::jsonb,
  relationships JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Event actions table
CREATE TABLE IF NOT EXISTS event_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  actor_id UUID NOT NULL,
  actor_role TEXT NOT NULL,
  target_object_id UUID REFERENCES event_objects(id) ON DELETE SET NULL,
  target_zone_id UUID,
  payload JSONB DEFAULT '{}'::jsonb,
  result JSONB,
  timestamp TIMESTAMP DEFAULT now()
);

-- Zones table
CREATE TABLE IF NOT EXISTS zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bounds JSONB NOT NULL, -- {min_x, max_x, min_z, max_z}
  role_ids JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP DEFAULT now()
);

-- Add spatial_layout column to events table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'events' AND column_name = 'spatial_layout'
  ) THEN
    ALTER TABLE events ADD COLUMN spatial_layout JSONB DEFAULT '{"venue_footprint": {"size": 20, "wall_height": 3, "wall_thickness": 0.2}, "objects": [], "zones": []}'::jsonb;
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_event_roles_event_id ON event_roles(event_id);
CREATE INDEX IF NOT EXISTS idx_event_roles_user_id ON event_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_event_objects_event_id ON event_objects(event_id);
CREATE INDEX IF NOT EXISTS idx_event_objects_type ON event_objects(type);
CREATE INDEX IF NOT EXISTS idx_event_objects_zone_id ON event_objects(zone_id);
CREATE INDEX IF NOT EXISTS idx_event_actions_event_id ON event_actions(event_id);
CREATE INDEX IF NOT EXISTS idx_event_actions_timestamp ON event_actions(timestamp);
CREATE INDEX IF NOT EXISTS idx_zones_event_id ON zones(event_id);

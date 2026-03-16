-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 005: Design Labs
--
-- Adds the venue-level layer on top of the existing ticketing system.
-- Key principles:
--   • Venues are permanent spaces — they outlive any single event
--   • Roles are defined by permission_level (0–100), not hardcoded types
--   • Object types are fully dynamic — no hardcoded CHECK constraints
--   • Works whether the venue owner is active or completely uninvolved
-- ─────────────────────────────────────────────────────────────────────────────


-- ─── 0. Platform role expansion ──────────────────────────────────────────────
-- Add 'member' to platform-level users.role
-- admin  = POP platform admin
-- host   = can create venues and businesses
-- member = invited user, gets permissions through venue_role_assignments

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'host', 'member'));

-- Backfill: any existing non-admin users become 'host' (preserves current behavior)
UPDATE users SET role = 'host' WHERE role NOT IN ('admin', 'host', 'member');


-- ─── 1. object_type_definitions ──────────────────────────────────────────────
-- DB-backed equivalent of the in-memory objectTypeRegistry.
-- Replaces the hardcoded CHECK on esm_objects.type.
-- Anyone can register new types without a migration.

CREATE TABLE object_type_definitions (
  key              TEXT PRIMARY KEY,             -- 'studio_room', 'bar_station', etc.
  display_name     TEXT NOT NULL,
  category         TEXT NOT NULL,                -- studio | beverage | retail | entry | stage | lounge | support
  default_status   TEXT NOT NULL DEFAULT 'pending'
                   CHECK (default_status IN ('ready', 'issue', 'pending')),
  capabilities     JSONB NOT NULL DEFAULT '[]',  -- ['book_session', 'serve_drinks', ...]
  allowed_roles    JSONB NOT NULL DEFAULT '[]',  -- role names that may interact
  icon             TEXT,                         -- icon identifier for UI
  default_config   JSONB NOT NULL DEFAULT '{}',  -- seed config values
  created_at       TIMESTAMP DEFAULT now()
);

-- Seed built-in types (mirrors objectTypeRegistry seeds + new venue types)
INSERT INTO object_type_definitions (key, display_name, category, default_status, capabilities, allowed_roles, default_config) VALUES
  ('studio_room',       'Studio Room',        'studio',   'pending', '["book_session","assign_engineer","flag_issue","view_schedule"]',  '["owner","manager","engineer","artist"]', '{"maxCapacity": 4}'),
  ('vocal_booth',       'Vocal Booth',        'studio',   'pending', '["book_session","assign_engineer","flag_issue"]',                  '["owner","manager","engineer","artist"]', '{"maxCapacity": 2}'),
  ('mastering_suite',   'Mastering Suite',    'studio',   'pending', '["book_session","assign_engineer","flag_issue"]',                  '["owner","manager","engineer"]',          '{"maxCapacity": 2}'),
  ('stage',             'Stage',              'stage',    'pending', '["schedule_performance","manage_lineup","flag_issue"]',            '["owner","manager","event_organizer"]',   '{"maxCapacity": 500}'),
  ('bar_station',       'Bar Station',        'beverage', 'pending', '["serve_drinks","manage_tab","void_order","view_sales"]',          '["owner","manager","bartender"]',         '{"maxCapacity": 2}'),
  ('vendor_booth',      'Vendor Booth',       'retail',   'pending', '["sell_items","process_payment","manage_inventory","view_sales"]', '["owner","manager","vendor"]',            '{"maxCapacity": 4}'),
  ('ticket_station',    'Ticket Station',     'entry',    'pending', '["scan_ticket","validate_entry","issue_wristband"]',               '["owner","manager","ticketer","security"]','{"maxCapacity": 1}'),
  ('lounge',            'Lounge',             'lounge',   'ready',   '["manage_seating","flag_issue"]',                                 '["owner","manager"]',                     '{}'),
  ('reception',         'Reception',          'support',  'ready',   '["check_in_guest","manage_bookings","flag_issue"]',                '["owner","manager","receptionist"]',      '{}'),
  ('garage',            'Garage',             'support',  'ready',   '["manage_access","flag_issue"]',                                  '["owner","manager"]',                     '{}'),
  ('event_space',       'Event Space',        'stage',    'pending', '["host_event","manage_capacity","view_sales","flag_issue"]',       '["owner","manager","event_organizer"]',   '{"maxCapacity": 200}'),
  ('green_room',        'Green Room',         'lounge',   'pending', '["manage_access","flag_issue"]',                                  '["owner","manager","engineer","artist"]', '{}'),
  ('control_room',      'Control Room',       'studio',   'pending', '["book_session","assign_engineer","flag_issue","view_schedule"]',  '["owner","manager","engineer"]',          '{"maxCapacity": 3}');


-- ─── 2. Fix esm_objects ───────────────────────────────────────────────────────
-- Drop the hardcoded type constraint, add width/height for canvas resizing

ALTER TABLE esm_objects
  DROP CONSTRAINT IF EXISTS esm_objects_type_check;

ALTER TABLE esm_objects
  ADD COLUMN IF NOT EXISTS width  FLOAT NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS height FLOAT NOT NULL DEFAULT 100;


-- ─── 3. venues ────────────────────────────────────────────────────────────────
-- Permanent spaces. Rod's studio exists independently of any event.
-- is_template = true  → shows in Design Labs library
-- is_partner  = true  → gets partner badge (Ndstry ATL, etc.)

CREATE TABLE venues (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id      UUID REFERENCES businesses(id) ON DELETE CASCADE,  -- nullable: space may not have a business account yet
  owner_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,       -- nullable: owner may not be actively involved
  name             TEXT NOT NULL,
  description      TEXT,
  figma_file_key   TEXT,               -- if floor plan was imported from Figma
  is_template      BOOLEAN DEFAULT false,
  is_partner       BOOLEAN DEFAULT false,
  cover_image_url  TEXT,
  address          TEXT,
  layout_state     JSONB DEFAULT '{}', -- full canvas state (room positions, shapes)
  metadata         JSONB DEFAULT '{}', -- extensible
  created_at       TIMESTAMP DEFAULT now(),
  updated_at       TIMESTAMP DEFAULT now()
);

-- Seed Ndstry ATL as first partner template
INSERT INTO venues (name, description, is_template, is_partner, address, metadata) VALUES
  (
    'Ndstry ATL',
    'Full-service music production studio in Atlanta. Recording studios, vocal booths, mastering suite, lounge, and event space.',
    true,
    true,
    'Atlanta, GA',
    '{"tags": ["music_studio", "recording", "atlanta"], "amenities": ["parking", "wifi", "lounge"]}'
  );


-- ─── 4. venue_rooms ───────────────────────────────────────────────────────────
-- Smart objects on the canvas. Each room is independently resizable and trackable.

CREATE TABLE venue_rooms (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id         UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,                         -- "Studio A", "Vocal Booth", "The Bar"
  object_type_key  TEXT NOT NULL REFERENCES object_type_definitions(key),
  position_x       FLOAT NOT NULL DEFAULT 0,
  position_y       FLOAT NOT NULL DEFAULT 0,
  width            FLOAT NOT NULL DEFAULT 150,
  height           FLOAT NOT NULL DEFAULT 100,
  shape_data       JSONB DEFAULT '{}',                    -- polygon points if not rectangle
  capabilities     JSONB DEFAULT '[]',                    -- overrides type defaults if set
  status           TEXT NOT NULL DEFAULT 'available'
                   CHECK (status IN ('available', 'occupied', 'needs_attention', 'closed')),
  display_order    INT DEFAULT 0,                         -- layer order on canvas
  metadata         JSONB DEFAULT '{}',
  created_at       TIMESTAMP DEFAULT now(),
  updated_at       TIMESTAMP DEFAULT now()
);

-- Seed Ndstry ATL rooms (matches the Figma floor plan)
WITH ndstry AS (SELECT id FROM venues WHERE name = 'Ndstry ATL' LIMIT 1)
INSERT INTO venue_rooms (venue_id, name, object_type_key, position_x, position_y, width, height) VALUES
  ((SELECT id FROM ndstry), 'Studio B',      'studio_room',    -228, -125, 164, 351),
  ((SELECT id FROM ndstry), 'Studio C',      'studio_room',    -228, -263, 164, 138),
  ((SELECT id FROM ndstry), 'A Room',        'studio_room',     159, -140,  97, 335),
  ((SELECT id FROM ndstry), 'Vocal Booth',   'vocal_booth',      50,  -93,  40,  68),
  ((SELECT id FROM ndstry), 'Stage',         'stage',          -228,  226, 484, 126),
  ((SELECT id FROM ndstry), 'Bar',           'bar_station',    -205,  262,  50,  62),
  ((SELECT id FROM ndstry), 'Reception',     'reception',       111, -263, 145, 138),
  ((SELECT id FROM ndstry), 'Living Room',   'lounge',          -64, -263,  94, 138),
  ((SELECT id FROM ndstry), 'Garage',        'garage',         -228, -263, 164, 138),
  ((SELECT id FROM ndstry), 'Control Room',  'control_room',    -64,  -88, 100, 100);


-- ─── 5. studio_sessions ───────────────────────────────────────────────────────
-- Bookings inside studio rooms. Rod's real-time view of who's in what room,
-- when they end, and who's coming next.

CREATE TABLE studio_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id            UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  room_id             UUID NOT NULL REFERENCES venue_rooms(id) ON DELETE CASCADE,
  artist_name         TEXT,
  engineer_name       TEXT,
  booked_by_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  start_time          TIMESTAMP NOT NULL,
  end_time            TIMESTAMP NOT NULL,
  status              TEXT NOT NULL DEFAULT 'scheduled'
                      CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled', 'no_show')),
  notes               TEXT,
  rate_cents          INT,
  paid                BOOLEAN DEFAULT false,
  created_at          TIMESTAMP DEFAULT now(),
  updated_at          TIMESTAMP DEFAULT now(),
  CONSTRAINT valid_session_window CHECK (end_time > start_time)
);


-- ─── 6. venue_events ──────────────────────────────────────────────────────────
-- Links a ticketing event to a venue. One event can use multiple rooms.
-- This is how "event in the back" connects to total ticket sales Rod can see.

CREATE TABLE venue_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id    UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  event_id    UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  room_ids    JSONB DEFAULT '[]',   -- which venue_rooms are in use for this event
  created_at  TIMESTAMP DEFAULT now(),
  UNIQUE (venue_id, event_id)
);


-- ─── 7. venue_roles ───────────────────────────────────────────────────────────
-- Fully custom roles per venue. No hardcoded types.
-- permission_level (0–100) drives the hierarchy.
-- Whoever is highest active = top of chain for that context.

CREATE TABLE venue_roles (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id              UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,            -- "Studio Owner", "House Engineer", "Event Owner" — anything
  permission_level      INT NOT NULL DEFAULT 50   -- 0=read-only guest, 100=full control
                        CHECK (permission_level BETWEEN 0 AND 100),
  scope                 TEXT NOT NULL DEFAULT 'venue'
                        CHECK (scope IN ('venue', 'event', 'room')),
  allowed_views         JSONB DEFAULT '[]',        -- ['floor_plan','studio_sessions','bar_sales','stage_schedule','door_count','vendor_sales','all']
  allowed_actions       JSONB DEFAULT '[]',        -- ['start_session','end_session','flag_issue','assign_room','invite_roles','manage_lineup','view_financials']
  hidden_fields         JSONB DEFAULT '[]',        -- fields redacted from this role's API responses
  scoped_to_room_types  JSONB DEFAULT '[]',        -- [] = all rooms | ['studio_room','vocal_booth'] = filtered
  can_invite_up_to      INT DEFAULT 0,             -- max permission_level this role can invite
  created_at            TIMESTAMP DEFAULT now()
);

-- Seed default role templates for Ndstry ATL
WITH ndstry AS (SELECT id FROM venues WHERE name = 'Ndstry ATL' LIMIT 1)
INSERT INTO venue_roles (venue_id, name, permission_level, scope, allowed_views, allowed_actions, can_invite_up_to) VALUES
  (
    (SELECT id FROM ndstry), 'Studio Owner', 100, 'venue',
    '["all"]',
    '["start_session","end_session","flag_issue","assign_room","invite_roles","manage_lineup","view_financials","manage_venue"]',
    99
  ),
  (
    (SELECT id FROM ndstry), 'House Manager', 80, 'venue',
    '["floor_plan","studio_sessions","bar_sales","stage_schedule","door_count"]',
    '["start_session","end_session","flag_issue","assign_room","invite_roles"]',
    60
  ),
  (
    (SELECT id FROM ndstry), 'Event Owner', 75, 'event',
    '["floor_plan","bar_sales","stage_schedule","door_count","vendor_sales"]',
    '["flag_issue","manage_lineup","invite_roles"]',
    50
  ),
  (
    (SELECT id FROM ndstry), 'House Engineer', 50, 'room',
    '["studio_sessions"]',
    '["start_session","end_session","flag_issue"]',
    0
  ),
  (
    (SELECT id FROM ndstry), 'Bartender', 40, 'room',
    '["bar_sales"]',
    '["flag_issue"]',
    0
  ),
  (
    (SELECT id FROM ndstry), 'Vendor', 30, 'room',
    '["vendor_sales"]',
    '["flag_issue"]',
    0
  ),
  (
    (SELECT id FROM ndstry), 'Artist', 20, 'room',
    '["studio_sessions"]',
    '["flag_issue"]',
    0
  );


-- ─── 8. venue_role_assignments ────────────────────────────────────────────────
-- Maps users (or pending invites) to roles.
-- scoped_room_id / scoped_event_id narrow down what context the role applies to.
-- NULL scope = applies across the whole venue.

CREATE TABLE venue_role_assignments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id         UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  user_id          UUID REFERENCES users(id) ON DELETE CASCADE,  -- null until invite accepted
  invited_email    TEXT,                                          -- for pre-signup invites
  role_id          UUID NOT NULL REFERENCES venue_roles(id) ON DELETE CASCADE,
  scoped_room_id   UUID REFERENCES venue_rooms(id) ON DELETE SET NULL,   -- null = whole venue
  scoped_event_id  UUID REFERENCES events(id) ON DELETE SET NULL,         -- null = all events
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'active', 'revoked')),
  invited_by       UUID REFERENCES users(id) ON DELETE SET NULL,
  invited_at       TIMESTAMP DEFAULT now(),
  accepted_at      TIMESTAMP,
  CONSTRAINT must_have_user_or_email CHECK (user_id IS NOT NULL OR invited_email IS NOT NULL)
);


-- ─── 9. venue_needs ───────────────────────────────────────────────────────────
-- Requests and flags raised from any room, visible to the right roles instantly.
-- This is Rod's "what does my venue need right now" feed.

CREATE TABLE venue_needs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id            UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  room_id             UUID NOT NULL REFERENCES venue_rooms(id) ON DELETE CASCADE,
  raised_by_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  need_type           TEXT NOT NULL
                      CHECK (need_type IN ('equipment', 'maintenance', 'supplies', 'staff', 'other')),
  description         TEXT NOT NULL,
  priority            TEXT NOT NULL DEFAULT 'normal'
                      CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status              TEXT NOT NULL DEFAULT 'open'
                      CHECK (status IN ('open', 'acknowledged', 'in_progress', 'resolved')),
  acknowledged_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  acknowledged_at     TIMESTAMP,
  resolved_at         TIMESTAMP,
  created_at          TIMESTAMP DEFAULT now()
);


-- ─── 10. Indexes ──────────────────────────────────────────────────────────────

CREATE INDEX idx_venues_business_id          ON venues(business_id);
CREATE INDEX idx_venues_owner_user_id        ON venues(owner_user_id);
CREATE INDEX idx_venues_is_template          ON venues(is_template);
CREATE INDEX idx_venues_is_partner           ON venues(is_partner);

CREATE INDEX idx_venue_rooms_venue_id        ON venue_rooms(venue_id);
CREATE INDEX idx_venue_rooms_type            ON venue_rooms(object_type_key);
CREATE INDEX idx_venue_rooms_status          ON venue_rooms(status);

CREATE INDEX idx_studio_sessions_room_id     ON studio_sessions(room_id);
CREATE INDEX idx_studio_sessions_venue_id    ON studio_sessions(venue_id);
CREATE INDEX idx_studio_sessions_status      ON studio_sessions(status);
CREATE INDEX idx_studio_sessions_start_time  ON studio_sessions(start_time);
CREATE INDEX idx_studio_sessions_end_time    ON studio_sessions(end_time);

CREATE INDEX idx_venue_events_venue_id       ON venue_events(venue_id);
CREATE INDEX idx_venue_events_event_id       ON venue_events(event_id);

CREATE INDEX idx_venue_roles_venue_id        ON venue_roles(venue_id);
CREATE INDEX idx_venue_roles_level           ON venue_roles(permission_level);

CREATE INDEX idx_venue_role_assignments_venue_id  ON venue_role_assignments(venue_id);
CREATE INDEX idx_venue_role_assignments_user_id   ON venue_role_assignments(user_id);
CREATE INDEX idx_venue_role_assignments_role_id   ON venue_role_assignments(role_id);
CREATE INDEX idx_venue_role_assignments_status    ON venue_role_assignments(status);
CREATE INDEX idx_venue_role_assignments_email     ON venue_role_assignments(invited_email);

CREATE INDEX idx_venue_needs_venue_id        ON venue_needs(venue_id);
CREATE INDEX idx_venue_needs_room_id         ON venue_needs(room_id);
CREATE INDEX idx_venue_needs_status          ON venue_needs(status);
CREATE INDEX idx_venue_needs_priority        ON venue_needs(priority);

CREATE INDEX idx_object_type_defs_category  ON object_type_definitions(category);

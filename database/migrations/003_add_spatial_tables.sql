-- Migration: Add spatial configuration tables for ESM
-- This migration adds tables for storing spatial data (zones, assets, roles)

-- Spatial configurations table
CREATE TABLE IF NOT EXISTS spatial_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    zones JSONB DEFAULT '[]'::jsonb,
    assets JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(event_id)
);

-- Role configurations table
CREATE TABLE IF NOT EXISTS role_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    capabilities JSONB DEFAULT '[]'::jsonb,
    visibility_rules JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_spatial_configs_event_id ON spatial_configs(event_id);
CREATE INDEX IF NOT EXISTS idx_role_configs_event_id ON role_configs(event_id);
CREATE INDEX IF NOT EXISTS idx_role_configs_type ON role_configs(type);

-- Add comments
COMMENT ON TABLE spatial_configs IS 'Stores spatial configuration (zones, assets) for events';
COMMENT ON TABLE role_configs IS 'Stores role configurations with permissions and visibility rules for events';
COMMENT ON COLUMN spatial_configs.zones IS 'JSON array of zone definitions';
COMMENT ON COLUMN spatial_configs.assets IS 'JSON array of asset definitions with positions';
COMMENT ON COLUMN role_configs.capabilities IS 'JSON array of capability strings';
COMMENT ON COLUMN role_configs.visibility_rules IS 'JSON object with visibility rules (visibleZones, visibleAssets, cameraBounds, fogEnabled, greyedZones)';


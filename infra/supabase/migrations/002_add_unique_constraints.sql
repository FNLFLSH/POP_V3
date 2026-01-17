-- Add unique constraint to business names
-- This prevents duplicate business names in the database
ALTER TABLE businesses ADD CONSTRAINT businesses_name_unique UNIQUE (name);

-- Note: users.email already has UNIQUE constraint from initial schema


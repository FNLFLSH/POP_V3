-- Create Admin User Script
-- Run this in Supabase SQL Editor to create your first admin user
-- Replace the email and password with your desired admin credentials

-- First, create a business (required for users)
INSERT INTO businesses (name, owner_email, status)
VALUES ('POP Platform', 'admin@pop.com', 'active')
ON CONFLICT DO NOTHING
RETURNING id;

-- Get the business ID (you'll need to replace this with the actual ID from above)
-- Or use this to get it:
-- SELECT id FROM businesses WHERE name = 'POP Platform' LIMIT 1;

-- Create admin user
-- Replace 'admin@pop.com' with your email
-- Replace 'your_secure_password' with your desired password
-- The password will be hashed using bcrypt (you'll need to hash it first)

-- To hash password, you can use: node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('your_password', 10).then(hash => console.log(hash))"
-- Or use an online bcrypt generator

-- Example (you need to replace the password_hash with a bcrypt hash):
INSERT INTO users (email, password_hash, business_id, role)
VALUES (
  'admin@pop.com',
  '$2a$10$YourBcryptHashHere', -- Replace with actual bcrypt hash
  (SELECT id FROM businesses WHERE name = 'POP Platform' LIMIT 1),
  'admin'
)
ON CONFLICT (email) DO UPDATE SET role = 'admin';

-- Verify the user was created
SELECT id, email, role, business_id FROM users WHERE email = 'admin@pop.com';


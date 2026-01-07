import bcrypt from 'bcryptjs';

const email = process.argv[2] || 'admin@pop.com';
const password = process.argv[3] || 'admin123';

bcrypt.hash(password, 10).then(hash => {
  console.log('\n=== Admin User Setup ===\n');
  console.log('Email:', email);
  console.log('Password:', password);
  console.log('Password Hash:', hash);
  console.log('\nRun this SQL in Supabase SQL Editor:\n');
  console.log(`
-- Create business first
INSERT INTO businesses (name, owner_email, status)
VALUES ('POP Platform', '${email}', 'active')
ON CONFLICT DO NOTHING;

-- Create admin user
INSERT INTO users (email, password_hash, business_id, role)
VALUES (
  '${email}',
  '${hash}',
  (SELECT id FROM businesses WHERE name = 'POP Platform' LIMIT 1),
  'admin'
)
ON CONFLICT (email) DO UPDATE SET role = 'admin';

-- Verify
SELECT id, email, role FROM users WHERE email = '${email}';
  `);
});


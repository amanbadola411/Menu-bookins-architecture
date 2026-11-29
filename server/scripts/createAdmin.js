const bcrypt = require('bcryptjs');
const { db } = require('../config/database');
const { initDatabase } = require('../db/migrations');
require('dotenv').config();

async function createAdmin() {
  await initDatabase();

  const args = process.argv.slice(2);
  const email = args[0] || process.env.ADMIN_EMAIL || 'admin@restaurant.com';
  const password = args[1] || process.env.ADMIN_PASSWORD || 'admin123';
  const name = args[2] || process.env.ADMIN_NAME || 'Restaurant Administrator';

  if (!email || !password) {
    console.error('Usage: node createAdmin.js <email> <password> [name]');
    process.exit(1);
  }

  const existing = await db('users').where({ email }).first();
  const password_hash = await bcrypt.hash(password, 10);

  if (existing) {
    await db('users').where({ id: existing.id }).update({
      password_hash,
      role: 'admin',
      name
    });
    console.log(`✓ Existing user updated to admin: ${email}`);
  } else {
    await db('users').insert({
      email,
      password_hash,
      role: 'admin',
      name
    });
    console.log(`✓ New admin created successfully: ${email}`);
  }

  await db.destroy();
}

createAdmin().catch(err => {
  console.error('Failed to create admin:', err);
  process.exit(1);
});

require('dotenv').config();
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { query, ensureDatabase, closeDatabase } = require('../config/database');

async function main() {
  await ensureDatabase();
  const email = process.env.SNOWY_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.SNOWY_ADMIN_NAME?.trim();
  const password = process.env.SNOWY_ADMIN_PASSWORD;
  if (!email || !name || !password || password.length < 12) {
    throw new Error('Set SNOWY_ADMIN_EMAIL, SNOWY_ADMIN_NAME, and a SNOWY_ADMIN_PASSWORD of at least 12 characters.');
  }
  const password_hash = await bcrypt.hash(password, 12);
  await query(`
    INSERT INTO admin_users (id, email, name, password_hash)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (email) DO UPDATE
    SET name = excluded.name, password_hash = excluded.password_hash, updated_at = CURRENT_TIMESTAMP
  `, [crypto.randomUUID(), email, name, password_hash]);
  console.log(`Administrator ${email} is ready.`);
}

main().catch((error) => {
  console.error('Unable to create administrator:', error);
  process.exitCode = 1;
}).finally(async () => {
  await closeDatabase();
});

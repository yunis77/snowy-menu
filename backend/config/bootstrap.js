const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { query } = require('./database');

async function ensureInitialAdmin() {
  const count = query('SELECT count(*) AS count FROM admin_users').rows[0].count;
  if (count) return;

  const configuredEmail = process.env.SNOWY_ADMIN_EMAIL?.trim().toLowerCase();
  const configuredName = process.env.SNOWY_ADMIN_NAME?.trim();
  const configuredPassword = process.env.SNOWY_ADMIN_PASSWORD;
  const isConfigured = configuredEmail || configuredName || configuredPassword;
  if (isConfigured && (!configuredEmail || !configuredName || !configuredPassword || configuredPassword.length < 12)) {
    throw new Error('Set SNOWY_ADMIN_EMAIL, SNOWY_ADMIN_NAME, and a SNOWY_ADMIN_PASSWORD of at least 12 characters.');
  }

  const email = configuredEmail || 'owner@snowy.local';
  const name = configuredName || 'SNOWY Owner';
  const password = configuredPassword || crypto.randomBytes(18).toString('base64url');
  const passwordHash = await bcrypt.hash(password, 12);
  query(
    'INSERT INTO admin_users (id, email, name, password_hash) VALUES ($1, $2, $3, $4)',
    [crypto.randomUUID(), email, name, passwordHash]
  );

  const credentialFile = path.resolve(__dirname, '..', '..', 'database', 'admin-credentials.txt');
  if (configuredPassword) {
    console.log(`Created the first SNOWY administrator: ${email}`);
    return;
  }

  try {
    await fs.writeFile(credentialFile, [
      'SNOWY first administrator',
      `Email: ${email}`,
      `Password: ${password}`,
      'Keep this file private. Delete it after saving the password securely.'
    ].join('\n') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    query('DELETE FROM admin_users WHERE email = $1', [email]);
    throw error;
  }
  console.log(`Created the first SNOWY administrator. Credentials saved to ${credentialFile}`);
}

module.exports = { ensureInitialAdmin };

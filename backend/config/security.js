const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const databaseDirectory = path.resolve(__dirname, '..', '..', 'database');
const secretFile = path.join(databaseDirectory, '.jwt-secret');

function ensureJwtSecret() {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.length >= 32 &&
      !/(placeholder|change.?me|your.?secret|example|replace)/i.test(configured)) return;

  if (process.env.VERCEL) {
    throw new Error('Set a strong JWT_SECRET in the Vercel project environment variables.');
  }

  fs.mkdirSync(databaseDirectory, { recursive: true });
  if (fs.existsSync(secretFile)) {
    process.env.JWT_SECRET = fs.readFileSync(secretFile, 'utf8').trim();
    return;
  }

  const secret = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(secretFile, `${secret}\n`, { flag: 'wx', mode: 0o600 });
  process.env.JWT_SECRET = secret;
}

module.exports = { ensureJwtSecret };

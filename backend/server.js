require('dotenv').config();
const path = require('node:path');
const { ensureJwtSecret } = require('./config/security');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const uploadDirectory = require('./config/uploads');
ensureJwtSecret();
const { checkConnection, closeDatabase } = require('./config/database');
const { ensureInitialAdmin } = require('./config/bootstrap');

const app = express();
app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"]
    }
  }
}));
app.use(cors({
  origin: process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(compression());
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(uploadDirectory, { immutable: true, maxAge: '1y' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), require('./routes/auth'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), require('./routes/orders'));
app.use('/api/tables', require('./routes/tables'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/qr', require('./routes/qr'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.get('/api/health', async (req, res) => {
  try {
    await checkConnection();
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('SQLite health check failed:', error);
    res.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
      error: 'SQLite database check failed.'
    });
  }
});
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/api', notFound);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 3000;
let server;

async function shutdown(signal) {
  console.log(`${signal} received; closing SNOWY and SQLite.`);
  if (!server) {
    closeDatabase();
    return;
  }
  server.close(async (error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
    closeDatabase();
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

async function start() {
  checkConnection();
  await ensureInitialAdmin();
  server = app.listen(port, () => console.log(`SNOWY is ready at http://localhost:${port}`));
}

start().catch((error) => {
  console.error('SNOWY could not start:', error);
  closeDatabase();
  process.exitCode = 1;
});

require('dotenv').config();
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { ensureJwtSecret } = require('./config/security');
const { ensureDatabase, checkConnection } = require('./config/database');
const { ensureInitialAdmin } = require('./config/bootstrap');
const { validateConfiguration: validateStorageConfiguration } = require('./services/storageService');
const uploadDirectory = require('./config/uploads');
const { notFound, errorHandler } = require('./middleware/errorHandler');

ensureJwtSecret();

const app = express();
let initialization;
const allowedOrigins = new Set([
  process.env.APP_ORIGIN,
  process.env.RENDER_EXTERNAL_URL,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  'http://localhost:3000'
].filter(Boolean).map((origin) => origin.replace(/\/+$/, '')));

function initializeApp() {
  if (!initialization) {
    initialization = (async () => {
      if (process.env.VERCEL) validateStorageConfiguration();
      await ensureDatabase();
      await ensureInitialAdmin();
    })()
      .catch((error) => {
        initialization = undefined;
        throw error;
      });
  }
  return initialization;
}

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
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) return callback(null, true);
    return callback(new Error('This origin is not allowed by CORS.'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(compression());
app.use(express.json({ limit: '100kb' }));
if (!process.env.SUPABASE_URL) {
  app.use('/uploads', express.static(uploadDirectory, { immutable: true, maxAge: '1y' }));
}
app.use((req, res, next) => {
  initializeApp().then(() => next(), next);
});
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
    console.error('Database health check failed:', error);
    res.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
      error: 'Database check failed.'
    });
  }
});
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/api', notFound);
app.use(notFound);
app.use(errorHandler);

module.exports = { app, initializeApp };

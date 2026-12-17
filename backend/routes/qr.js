const express = require('express');
const QRCode = require('qrcode');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();
router.get('/menu', asyncRoute(async (req, res) => {
  const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;
  const origin = (process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL || vercelOrigin || 'http://localhost:3000')
    .replace(/\/+$/, '');
  const menuUrl = `${origin}/menu.html`;
  const image = await QRCode.toDataURL(menuUrl, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 320,
    color: { dark: '#20241f', light: '#ffffff' }
  });
  res.json({ menuUrl, image });
}));

module.exports = router;

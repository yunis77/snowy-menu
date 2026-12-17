const express = require('express');
const { z } = require('zod');
const { query } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();
const parseJson = (value) => typeof value === 'string' ? JSON.parse(value) : value;
const webUrlSchema = z.string().url().refine((value) => /^https?:\/\//i.test(value), 'URL must use http or https.');
const currencySchema = z.string().trim().length(3).transform((value) => value.toUpperCase())
  .refine((value) => Intl.supportedValuesOf('currency').includes(value), 'Use a valid ISO 4217 currency code.');
const settingsSchema = z.object({
  restaurant_name: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().max(200).optional(),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().email().max(254).nullable().optional(),
  opening_hours: z.record(z.string(), z.string()).optional(),
  social_links: z.record(z.string(), webUrlSchema).optional(),
  logo_url: webUrlSchema.nullable().optional(),
  currency: currencySchema.optional()
}).refine((value) => Object.keys(value).length > 0);

router.get('/', asyncRoute(async (req, res) => {
  const { rows } = await query('SELECT * FROM restaurant_settings WHERE id = 1');
  if (!rows[0]) return res.status(404).json({ error: 'Restaurant settings are not initialized.' });
  const settings = { ...rows[0] };
  settings.opening_hours = parseJson(settings.opening_hours);
  settings.social_links = parseJson(settings.social_links);
  res.json(settings);
}));

router.patch('/', requireAuth, validate(settingsSchema), asyncRoute(async (req, res) => {
  const jsonFields = new Set(['opening_hours', 'social_links']);
  const fields = Object.keys(req.body);
  const values = fields.map((field) => jsonFields.has(field) ? JSON.stringify(req.body[field]) : req.body[field]);
  const setters = fields.map((field, index) => `${field} = $${index + 1}`);
  const { rows } = await query(
    `UPDATE restaurant_settings SET ${setters.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = 1 RETURNING *`,
    values
  );
  if (!rows[0]) return res.status(404).json({ error: 'Restaurant settings are not initialized.' });
  const settings = { ...rows[0] };
  settings.opening_hours = parseJson(settings.opening_hours);
  settings.social_links = parseJson(settings.social_links);
  res.json(settings);
}));

module.exports = router;

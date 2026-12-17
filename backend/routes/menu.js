const express = require('express');
const crypto = require('node:crypto');
const { z } = require('zod');
const { query } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncRoute = require('../utils/asyncRoute');
const { listItems, listCategories, createItem, updateItem, deleteItem } = require('../services/menuService');

const router = express.Router();
const webUrlSchema = z.string().url().refine((value) => /^https?:\/\//i.test(value), 'URL must use http or https.');
const customizationOptionSchema = z.union([
  z.string().trim().min(1).max(60),
  z.object({
    name: z.string().trim().min(1).max(60),
    price_delta: z.number().min(0).max(100000).default(0)
  })
]);
const itemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(1200),
  price: z.number().positive().max(100000),
  category_id: z.string().uuid(),
  image_url: webUrlSchema.nullable().optional(),
  ingredients: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  customizations: z.array(z.object({
    name: z.string().trim().min(1).max(60),
    options: z.array(customizationOptionSchema).min(1).max(12)
  })).max(8).default([]),
  available: z.boolean().default(true),
  popular: z.boolean().default(false),
  featured: z.boolean().default(false)
});
const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sort_order: z.number().int().default(0)
});
const categoryPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  sort_order: z.number().int().optional()
}).refine((value) => Object.keys(value).length > 0);
const itemPatchSchema = itemSchema.partial().refine((value) => Object.keys(value).length > 0);
const idSchema = z.object({ id: z.string().uuid() });

router.get('/categories', asyncRoute(async (req, res) => {
  res.json(await listCategories());
}));

router.post('/categories', requireAuth, validate(categorySchema), asyncRoute(async (req, res) => {
  const { rows } = await query(
    'INSERT INTO categories (id, name, slug, sort_order) VALUES ($1, $2, $3, $4) RETURNING *',
    [crypto.randomUUID(), req.body.name, req.body.slug, req.body.sort_order]
  );
  res.status(201).json(rows[0]);
}));

router.patch('/categories/:id', requireAuth, validate(idSchema, 'params'), validate(categoryPatchSchema), asyncRoute(async (req, res) => {
  const fields = Object.keys(req.body);
  const values = fields.map((field) => req.body[field]);
  const setters = fields.map((field, index) => `${field} = $${index + 2}`);
  const { rows } = await query(
    `UPDATE categories SET ${setters.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
    [req.params.id, ...values]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Category not found.' });
  res.json(rows[0]);
}));

router.delete('/categories/:id', requireAuth, validate(idSchema, 'params'), asyncRoute(async (req, res) => {
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Category not found.' });
  res.status(204).end();
}));

router.get('/', (req, res, next) => {
  if (req.query.admin !== 'true') return next();
  return requireAuth(req, res, next);
}, asyncRoute(async (req, res) => {
  const query = {
    search: typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '',
    category: typeof req.query.category === 'string' ? req.query.category : '',
    sort: ['price-asc', 'price-desc'].includes(req.query.sort) ? req.query.sort : 'name',
    includeUnavailable: req.query.admin === 'true'
  };
  res.json(await listItems(query));
}));

router.post('/', requireAuth, validate(itemSchema), asyncRoute(async (req, res) => {
  res.status(201).json(await createItem(req.body));
}));

router.patch('/:id', requireAuth, validate(idSchema, 'params'), validate(itemPatchSchema), asyncRoute(async (req, res) => {
  const item = await updateItem(req.params.id, req.body);
  if (!item) return res.status(404).json({ error: 'Menu item not found.' });
  res.json(item);
}));

router.delete('/:id', requireAuth, validate(idSchema, 'params'), asyncRoute(async (req, res) => {
  if (!await deleteItem(req.params.id)) return res.status(404).json({ error: 'Menu item not found.' });
  res.status(204).end();
}));

module.exports = router;

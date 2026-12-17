const express = require('express');
const { z } = require('zod');
const { query, transaction } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();
const idSchema = z.object({ id: z.string().uuid() });
const statusSchema = z.object({
  status: z.enum(['available', 'occupied', 'needs_cleaning'])
});
const activeOrderStatuses = ['pending', 'accepted', 'preparing', 'ready'];

router.get('/', (req, res, next) => {
  if (req.query.admin !== 'true') return next();
  return requireAuth(req, res, next);
}, asyncRoute(async (req, res) => {
  const { rows: tables } = await query('SELECT id, table_number, status FROM restaurant_tables ORDER BY table_number');
  const result = tables.map((table) => {
    const activeOrder = query(`
      SELECT id, order_number, customer_name, status
      FROM orders
      WHERE table_id = $1 AND status IN ($2, $3, $4, $5)
      ORDER BY created_at DESC LIMIT 1
    `, [table.id, ...activeOrderStatuses]).rows[0] || null;
    const status = activeOrder ? 'has_active_order' : table.status;
    return {
      ...table,
      status,
      available: status === 'available',
      ...(req.query.admin === 'true' ? { active_order: activeOrder } : {})
    };
  });
  res.json(result);
}));

router.patch('/:id/status', requireAuth, validate(idSchema, 'params'), validate(statusSchema), asyncRoute(async (req, res) => {
  const result = transaction(() => {
    const table = query('SELECT id, table_number, status FROM restaurant_tables WHERE id = $1', [req.params.id]).rows[0];
    if (!table) return { error: 'missing' };
    if (table.status === 'has_active_order') return { error: 'active' };
    const activeOrder = query(`
      SELECT id FROM orders
      WHERE table_id = $1 AND status IN ($2, $3, $4, $5)
      LIMIT 1
    `, [table.id, ...activeOrderStatuses]).rows[0];
    if (activeOrder) return { error: 'active' };
    query('UPDATE restaurant_tables SET status = $2 WHERE id = $1', [table.id, req.body.status]);
    return { table: { ...table, status: req.body.status } };
  });
  if (result.error === 'missing') return res.status(404).json({ error: 'Restaurant table not found.' });
  if (result.error === 'active') {
    return res.status(409).json({ error: 'Resolve the active order before changing this table status.' });
  }
  res.json(result.table);
}));

module.exports = router;

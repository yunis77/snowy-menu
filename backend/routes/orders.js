const express = require('express');
const { z } = require('zod');
const { query, transaction } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncRoute = require('../utils/asyncRoute');
const { createOrder, trackOrder } = require('../services/orderService');

const router = express.Router();
const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  contact: z.string().trim().min(5).max(40),
  serviceType: z.enum(['dine-in', 'takeaway', 'delivery']),
  tableId: z.string().uuid().nullable().optional(),
  address: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
  items: z.array(z.object({
    menuItemId: z.string().uuid(),
    quantity: z.number().int().min(1).max(50),
    customizations: z.record(z.string(), z.string()).optional()
  })).min(1).max(50)
}).superRefine((order, context) => {
  if (order.serviceType === 'delivery' && !order.address) {
    context.addIssue({ code: 'custom', path: ['address'], message: 'A delivery address is required.' });
  }
  if (order.serviceType === 'dine-in' && !order.tableId) {
    context.addIssue({ code: 'custom', path: ['tableId'], message: 'Choose an available table for dine-in.' });
  }
  if (order.serviceType !== 'dine-in' && order.tableId) {
    context.addIssue({ code: 'custom', path: ['tableId'], message: 'Tables are only available for dine-in orders.' });
  }
});
const idSchema = z.object({ id: z.string().uuid() });
const statusSchema = z.object({ status: z.enum(['pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected']) });
const trackSchema = z.object({
  orderNumber: z.string().trim().min(8).max(40),
  contact: z.string().trim().min(5).max(40)
});

router.post('/', validate(orderSchema), asyncRoute(async (req, res) => {
  const order = await createOrder(req.body);
  res.status(201).json(order);
}));

router.post('/track', validate(trackSchema), asyncRoute(async (req, res) => {
  const order = await trackOrder(req.body.orderNumber, req.body.contact);
  if (!order) return res.status(404).json({ error: 'Order not found. Check the order number and contact information.' });
  res.json(order);
}));

router.get('/', requireAuth, asyncRoute(async (req, res) => {
  const { rows } = await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100');
  const orders = await Promise.all(rows.map(async (order) => ({
    ...order,
    order_items: (await query(
      'SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at, id',
      [order.id]
    )).rows.map((item) => ({
      ...item,
      customizations: typeof item.customizations === 'string'
        ? JSON.parse(item.customizations)
        : item.customizations
    })),
    restaurant_tables: order.table_id
      ? (await query('SELECT table_number FROM restaurant_tables WHERE id = $1', [order.table_id])).rows[0] || null
      : null
  })));
  res.json(orders);
}));

router.patch('/:id/status', requireAuth, validate(idSchema, 'params'), validate(statusSchema), asyncRoute(async (req, res) => {
  const order = await transaction(async (tx) => {
    const updated = (await tx.query(
      'UPDATE orders SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [req.params.id, req.body.status]
    )).rows[0];
    if (!updated) return null;
    if (updated.service_type === 'dine-in' && updated.table_id) {
      const tableStatus = updated.status === 'completed' ? 'needs_cleaning'
        : updated.status === 'rejected' ? 'available'
          : 'has_active_order';
      await tx.query(
        'UPDATE restaurant_tables SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [updated.table_id, tableStatus]
      );
    }
    return updated;
  });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
}));

module.exports = router;

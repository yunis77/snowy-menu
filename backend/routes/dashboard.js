const express = require('express');
const { query } = require('../config/database');
const { requireAuth } = require('../middleware/auth');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();
router.get('/', requireAuth, asyncRoute(async (req, res) => {
  const [orders, total, pending, completed, items] = await Promise.all([
    query('SELECT id, status, total, created_at FROM orders ORDER BY created_at DESC LIMIT 6'),
    query('SELECT count(*) AS count FROM orders'),
    query("SELECT count(*) AS count FROM orders WHERE status = 'pending'"),
    query("SELECT count(*) AS count FROM orders WHERE status = 'completed'"),
    query('SELECT count(*) AS count FROM menu_items')
  ]);
  res.json({
    totalOrders: Number(total.rows[0].count),
    pendingOrders: Number(pending.rows[0].count),
    completedOrders: Number(completed.rows[0].count),
    menuItems: Number(items.rows[0].count),
    recentOrders: orders.rows
  });
}));

module.exports = router;

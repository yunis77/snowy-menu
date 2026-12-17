const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { query } = require('../config/database');
const validate = require('../middleware/validate');
const asyncRoute = require('../utils/asyncRoute');

const router = express.Router();
const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200)
});

router.post('/login', validate(loginSchema), asyncRoute(async (req, res) => {
  const { rows } = await query(
    'SELECT id, email, password_hash, name FROM admin_users WHERE email = $1',
    [req.body.email.toLowerCase()]
  );
  const admin = rows[0];
  if (!admin || !(await bcrypt.compare(req.body.password, admin.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  const token = jwt.sign(
    { sub: admin.id, email: admin.email, name: admin.name },
    process.env.JWT_SECRET,
    { expiresIn: '8h', issuer: 'snowy-api' }
  );
  res.json({ token, admin: { name: admin.name, email: admin.email } });
}));

module.exports = router;

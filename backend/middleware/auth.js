const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Authentication required.' });

  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'snowy-api' });
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Session is invalid or expired.' });
  }
}

module.exports = { requireAuth };

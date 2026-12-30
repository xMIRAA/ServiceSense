const { createSecretKey } = require('node:crypto');
const jwt = require('jsonwebtoken');

// Made once and kept, because making it for every visit is slow.
let secretKey;

function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({ error: 'Server error' });
  }

  try {
    secretKey ??= createSecretKey(Buffer.from(process.env.JWT_SECRET));
    const payload = jwt.verify(token, secretKey);
    if (
      typeof payload !== 'object' ||
      typeof payload.id !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    req.user = payload;
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Authentication required' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return next();
  };
}

module.exports = { requireAuth, requireRole };

import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'nutriflex-fyp-secret-2026';

export function signToken(userId) {
  return jwt.sign({ sub: userId }, SECRET, { expiresIn: '7d' });
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(header.slice(7), SECRET);
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/** Sets req.userId when a valid token is present; continues without auth otherwise */
export function authOptional(req, _res, next) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), SECRET);
      req.userId = payload.sub;
    } catch {
      /* ignore invalid token — metrics-only diet still allowed */
    }
  }
  next();
}

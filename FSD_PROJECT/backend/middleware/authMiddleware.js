import jwt from 'jsonwebtoken';

export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401);
    return next(new Error('Not authorized, token missing'));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500);
    return next(new Error('Server authentication secret is not configured'));
  }

  try {
    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401);
      return next(new Error('Not authorized, token missing'));
    }

    const decoded = jwt.verify(token, secret);
    if (!decoded?.id || !decoded?.role) {
      res.status(401);
      return next(new Error('Not authorized, invalid token payload'));
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401);
    next(new Error('Not authorized, invalid token'));
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    return next(new Error('Forbidden: insufficient role permissions'));
  }
  next();
};

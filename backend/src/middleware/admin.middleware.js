export const requireAdmin = (req, res, next) => {
  if (!req.user || !['SUPER_ADMIN', 'ADMIN', 'SUPPORT'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
  }
  next();
};

export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ error: 'Access denied. Super Admin privileges required.' });
  }
  next();
};

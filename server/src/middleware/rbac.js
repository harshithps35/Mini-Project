function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthenticated.' });
    }

    if (allowedRoles.includes(req.user.role) || req.user.role === 'ADMIN') {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
    });
  };
}

module.exports = {
  authorize,
};

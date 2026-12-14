const { PROPERTY_STATUS } = require('../config/constants');

function can(user, action, resource) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;

  switch (action) {
    case 'property:edit':
      if (user.role === 'SELLER' && resource.sellerId === user.id) {
        return [PROPERTY_STATUS.DRAFT, PROPERTY_STATUS.CORRECTION_REQUIRED].includes(resource.status);
      }
      return false;

    case 'property:read':
      if (resource.status === PROPERTY_STATUS.VERIFIED) return true;
      if (resource.sellerId === user.id) return true;
      if (['SUPERVISOR', 'SENIOR_SUPERVISOR'].includes(user.role)) return true;
      return false;

    case 'inspection:perform':
      if (['SUPERVISOR', 'SENIOR_SUPERVISOR'].includes(user.role)) {
        return resource.supervisorId === user.id;
      }
      return false;

    case 'document:view':
      if (resource.property && resource.property.sellerId === user.id) return true;
      if (['SUPERVISOR', 'SENIOR_SUPERVISOR'].includes(user.role)) return true;
      return false;

    case 'report:view':
      if (['SUPERVISOR', 'SENIOR_SUPERVISOR'].includes(user.role)) return true;
      if (resource.reporterId === user.id) return true;
      if (resource.property && resource.property.sellerId === user.id) return true;
      return false;

    default:
      return false;
  }
}

function checkPolicy(action, getResourceFn) {
  return async (req, res, next) => {
    try {
      const resource = await getResourceFn(req);
      if (!resource) {
        return res.status(404).json({ success: false, message: 'Resource not found' });
      }

      if (!can(req.user, action, resource)) {
        return res.status(403).json({
          success: false,
          message: 'Policy rejection: You do not have permission to perform this action on this resource.',
        });
      }

      req.resource = resource;
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  can,
  checkPolicy,
};

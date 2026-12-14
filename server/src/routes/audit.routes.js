const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const prisma = require('../config/database');
const auditService = require('../services/audit.service');

router.get('/', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const where = {};
    // Supervisors can only view their own logs unless ADMIN
    if (req.user.role !== 'ADMIN') {
      where.userId = req.user.id;
    }

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { fullName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
});

router.get('/verify-chain', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const result = await auditService.verifyChain();
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

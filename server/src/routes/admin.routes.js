const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const prisma = require('../config/database');
const auditService = require('../services/audit.service');

router.use(authenticate, authorize('ADMIN'));

// 1. List users
router.get('/users', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        kycStatus: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// 2. Update user (role, active status)
router.put('/users/:id', async (req, res, next) => {
  try {
    const { role, isActive, kycStatus } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role, isActive, kycStatus },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'ADMIN_USER_UPDATED',
      entityType: 'User',
      entityId: user.id,
      newState: { role, isActive, kycStatus },
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// 3. Manual KYC review
router.put('/kyc/:userId/review', async (req, res, next) => {
  try {
    const { kycStatus, notes } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.userId },
      data: {
        kycStatus,
        kycReviewedById: req.user.id,
        kycVerifiedAt: kycStatus === 'VERIFIED' ? new Date() : null,
      },
    });

    await auditService.log({
      userId: req.user.id,
      action: `ADMIN_KYC_${kycStatus}`,
      entityType: 'User',
      entityId: user.id,
      reason: notes,
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// 4. Get runtime configs
router.get('/config', async (req, res, next) => {
  try {
    const configs = await prisma.adminConfig.findMany();
    res.json({ success: true, data: configs });
  } catch (err) {
    next(err);
  }
});

// 5. Update runtime config
router.put('/config', async (req, res, next) => {
  try {
    const { key, value, description } = req.body;
    const config = await prisma.adminConfig.upsert({
      where: { key },
      update: { value, description, updatedById: req.user.id },
      create: { key, value, description, updatedById: req.user.id },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'ADMIN_CONFIG_UPDATED',
      entityType: 'AdminConfig',
      entityId: key,
      newState: { key, value },
    });

    res.json({ success: true, data: config });
  } catch (err) {
    next(err);
  }
});

// 6. Platform stats overview
router.get('/stats', async (req, res, next) => {
  try {
    const [totalUsers, totalProperties, verifiedProperties, pendingReviews, openReports] = await Promise.all([
      prisma.user.count(),
      prisma.property.count(),
      prisma.property.count({ where: { status: 'VERIFIED' } }),
      prisma.property.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.buyerReport.count({ where: { status: { in: ['SUBMITTED', 'UNDER_INVESTIGATION'] } } }),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalProperties,
        verifiedProperties,
        pendingReviews,
        openReports,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

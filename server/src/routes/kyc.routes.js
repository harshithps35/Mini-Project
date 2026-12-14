const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const prisma = require('../config/database');
const auditService = require('../services/audit.service');

router.post('/start', authenticate, async (req, res, next) => {
  try {
    const { kycMethod = 'DIGILOCKER', declaredName } = req.body;
    const providerRef = `KYC-REF-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        kycStatus: 'VERIFIED',
        kycMethod,
        kycProviderRef: providerRef,
        kycVerifiedName: declaredName || req.user.fullName,
        kycVerifiedAt: new Date(),
      },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'KYC_VERIFIED',
      entityType: 'User',
      entityId: req.user.id,
      newState: { method: kycMethod, providerRef },
    });

    res.json({
      success: true,
      message: 'KYC verification successful via mock provider.',
      data: {
        kycStatus: updated.kycStatus,
        kycMethod: updated.kycMethod,
        kycVerifiedAt: updated.kycVerifiedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/status', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      kycStatus: true,
      kycMethod: true,
      kycVerifiedName: true,
      kycVerifiedAt: true,
    },
  });
  res.json({ success: true, data: user });
});

module.exports = router;

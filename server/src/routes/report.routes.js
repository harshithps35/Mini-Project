const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const prisma = require('../config/database');
const reportService = require('../services/report.service');
const auditService = require('../services/audit.service');

// 1. Report queue for supervisors
router.get('/', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const reports = await prisma.buyerReport.findMany({
      include: {
        property: {
          select: { id: true, title: true, propertyCode: true, status: true, district: true, taluk: true },
        },
        reporter: {
          select: { id: true, fullName: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
});

// 2. Report detail
router.get('/:id', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const report = await prisma.buyerReport.findUnique({
      where: { id: req.params.id },
      include: {
        property: {
          include: { seller: true, district: true, taluk: true },
        },
        reporter: true,
      },
    });
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

// 3. Triage report
router.put('/:id/triage', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { action, notes } = req.body; // action: 'INVESTIGATE' or 'DISMISS'
    const updated = await reportService.triageReport({
      reportId: req.params.id,
      supervisorId: req.user.id,
      action,
      notes,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// 4. Resolve report
router.put('/:id/resolve', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { resolution, substantiated, status = 'RESOLVED_CORRECTED' } = req.body;
    const report = await prisma.buyerReport.update({
      where: { id: req.params.id },
      data: {
        status,
        resolution,
        substantiated: !!substantiated,
        resolvedAt: new Date(),
      },
    });

    // Reset hasOpenReport on property if no other active reports
    const openCount = await prisma.buyerReport.count({
      where: {
        propertyId: report.propertyId,
        status: { in: ['SUBMITTED', 'UNDER_INVESTIGATION', 'REVERIFICATION_TRIGGERED'] },
      },
    });

    if (openCount === 0) {
      await prisma.property.update({
        where: { id: report.propertyId },
        data: { hasOpenReport: false },
      });
    }

    await auditService.log({
      userId: req.user.id,
      action: 'REPORT_RESOLVED',
      entityType: 'BuyerReport',
      entityId: report.id,
      newState: { status, substantiated, resolution },
    });

    res.json({ success: true, message: 'Report resolved.', data: report });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

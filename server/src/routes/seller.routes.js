const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const prisma = require('../config/database');
const reportService = require('../services/report.service');

// 1. Received enquiries
router.get('/enquiries', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const enquiries = await prisma.enquiry.findMany({
      where: {
        property: { sellerId: req.user.id },
      },
      include: {
        property: { select: { id: true, title: true, propertyCode: true } },
        sender: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: enquiries });
  } catch (err) {
    next(err);
  }
});

// 2. Reply to enquiry
router.put('/enquiries/:id/reply', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const enquiry = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: {
        reply: req.body.reply,
        repliedAt: new Date(),
      },
    });
    res.json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
});

// 3. Received site visits
router.get('/site-visits', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const visits = await prisma.siteVisitRequest.findMany({
      where: {
        property: { sellerId: req.user.id },
      },
      include: {
        property: { select: { id: true, title: true, propertyCode: true } },
        buyer: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { preferredDate: 'asc' },
    });
    res.json({ success: true, data: visits });
  } catch (err) {
    next(err);
  }
});

// 4. Confirm site visit
router.put('/site-visits/:id/confirm', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const visit = await prisma.siteVisitRequest.update({
      where: { id: req.params.id },
      data: { status: 'CONFIRMED' },
    });
    res.json({ success: true, data: visit });
  } catch (err) {
    next(err);
  }
});

// 5. Decline site visit
router.put('/site-visits/:id/decline', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const visit = await prisma.siteVisitRequest.update({
      where: { id: req.params.id },
      data: { status: 'DECLINED' },
    });
    res.json({ success: true, data: visit });
  } catch (err) {
    next(err);
  }
});

// 6. Respond to buyer report (seller sees redacted copy)
router.post('/reports/:id/response', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const updated = await reportService.submitSellerResponse({
      reportId: req.params.id,
      sellerId: req.user.id,
      response: req.body.response,
    });
    res.json({ success: true, message: 'Response submitted.', data: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

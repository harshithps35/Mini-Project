const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const inspectionService = require('../services/inspection.service');
const upload = require('../config/multer');
const localStorageProvider = require('../services/storage/local.provider');
const prisma = require('../config/database');

// 1. Schedule inspection
router.post('/', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { propertyId, supervisorId, scheduledDate } = req.body;
    const targetSupervisorId = supervisorId || req.user.id;

    const inspection = await inspectionService.scheduleInspection({
      propertyId,
      supervisorId: targetSupervisorId,
      scheduledDate,
      assignedById: req.user.id,
    });

    res.status(201).json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
});

// 2. Supervisor's assigned inspections
router.get('/mine', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const inspections = await prisma.inspection.findMany({
      where: { supervisorId: req.user.id },
      include: {
        property: {
          include: {
            district: true,
            taluk: true,
          },
        },
        evidence: true,
      },
      orderBy: { scheduledDate: 'asc' },
    });
    res.json({ success: true, data: inspections });
  } catch (err) {
    next(err);
  }
});

// 3. Inspection details
router.get('/:id', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const inspection = await prisma.inspection.findUnique({
      where: { id: req.params.id },
      include: {
        property: {
          include: { district: true, taluk: true, seller: true },
        },
        evidence: true,
        assignment: true,
      },
    });
    if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found' });
    res.json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
});

// 4. Start inspection
router.put('/:id/start', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const inspection = await prisma.inspection.update({
      where: { id: req.params.id },
      data: { status: 'IN_PROGRESS' },
    });

    await prisma.property.update({
      where: { id: inspection.propertyId },
      data: { status: 'INSPECTION_IN_PROGRESS' },
    });

    res.json({ success: true, data: inspection });
  } catch (err) {
    next(err);
  }
});

// 5. Upload evidence (Online photo capture with GPS accuracy validation)
router.post('/:id/evidence', authenticate, upload.single('photo'), async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ success: false, message: 'No photo uploaded' });

    const key = `inspections/${req.params.id}/${Date.now()}-${file.originalname}`;
    await localStorageProvider.put(key, file.buffer, { mimeType: file.mimetype });

    const { caption, gpsLatitude, gpsLongitude, gpsAccuracyM } = req.body;

    const result = await inspectionService.recordEvidence({
      inspectionId: req.params.id,
      fileUrl: key,
      type: 'PHOTO',
      caption,
      gpsLatitude,
      gpsLongitude,
      gpsAccuracyM,
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// 6. Complete inspection with recommendation
router.put('/:id/complete', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { checklist, observations, recommendation, gpsLatitude, gpsLongitude, gpsAccuracyM } = req.body;

    const completed = await inspectionService.completeInspection({
      inspectionId: req.params.id,
      supervisorId: req.user.id,
      checklist,
      observations,
      recommendation,
      gpsLatitude,
      gpsLongitude,
      gpsAccuracyM,
    });

    res.json({
      success: true,
      message: 'Inspection completed and observation record saved. Returned to UNDER_REVIEW for final sign-off.',
      data: completed,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

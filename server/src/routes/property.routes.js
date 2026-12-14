const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const propertyService = require('../services/property.service');
const upload = require('../config/multer');
const localStorageProvider = require('../services/storage/local.provider');
const prisma = require('../config/database');
const auditService = require('../services/audit.service');

// 1. Create listing (Seller only)
router.post('/', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const property = await propertyService.createProperty(req.user.id, req.body);
    res.status(201).json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
});

// 2. Seller's own properties
router.get('/mine', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const properties = await prisma.property.findMany({
      where: { sellerId: req.user.id },
      include: {
        district: true,
        taluk: true,
        images: true,
        documents: {
          where: { isActive: true },
          include: {
            versions: {
              orderBy: { version: 'desc' },
              take: 1,
            },
          },
        },
        trustPassport: {
          include: {
            versions: { orderBy: { version: 'desc' }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: properties });
  } catch (err) {
    next(err);
  }
});

// 3. Property details by ID
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: req.params.id },
      include: {
        seller: {
          select: { id: true, fullName: true, phone: true, email: true, kycStatus: true },
        },
        district: true,
        taluk: true,
        images: true,
        documents: {
          where: { isActive: true },
          include: {
            versions: {
              include: { abstract: true },
              orderBy: { version: 'desc' },
            },
          },
        },
        trustPassport: {
          include: {
            versions: { orderBy: { version: 'desc' } },
            events: { orderBy: { createdAt: 'desc' } },
          },
        },
        inspections: {
          include: { evidence: true },
        },
        riskAssessments: {
          orderBy: { assessedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }

    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
});

// 4. Update listing (DRAFT or CORRECTION_REQUIRED only)
router.put('/:id', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({ where: { id: req.params.id } });
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (!['DRAFT', 'CORRECTION_REQUIRED'].includes(property.status)) {
      return res.status(400).json({
        success: false,
        message: 'Material edits are only permitted in DRAFT or CORRECTION_REQUIRED state. Use change-request for VERIFIED listings.',
      });
    }

    const updated = await prisma.property.update({
      where: { id: req.params.id },
      data: req.body,
    });

    await auditService.log({
      userId: req.user.id,
      action: 'PROPERTY_UPDATED',
      entityType: 'Property',
      entityId: property.id,
      previousState: property,
      newState: updated,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// 5. Submit for verification
router.post('/:id/submit', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const updated = await propertyService.submitForVerification(req.params.id, req.user.id);
    res.json({ success: true, message: 'Property submitted for verification.', data: updated });
  } catch (err) {
    next(err);
  }
});

// 6. Withdraw listing
router.post('/:id/withdraw', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const updated = await propertyService.withdrawProperty(req.params.id, req.user.id, req.body.reason);
    res.json({ success: true, message: 'Property withdrawn.', data: updated });
  } catch (err) {
    next(err);
  }
});

// 7. Material change request on verified listing -> bumps cycle & moves to UNDER_REVIEW
router.post('/:id/change-request', authenticate, authorize('SELLER', 'ADMIN'), async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({ where: { id: req.params.id } });
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    if (property.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (property.status !== 'VERIFIED') {
      return res.status(400).json({ success: false, message: 'Change request only applicable to VERIFIED properties.' });
    }

    const nextCycle = property.currentCycle + 1;
    const updated = await prisma.property.update({
      where: { id: req.params.id },
      data: {
        status: 'UNDER_REVIEW',
        currentCycle: nextCycle,
        ...req.body,
      },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'CHANGE_REQUEST_SUBMITTED',
      entityType: 'Property',
      entityId: property.id,
      newState: { status: 'UNDER_REVIEW', currentCycle: nextCycle, changes: req.body },
    });

    res.json({ success: true, message: 'Change request accepted; property moved to review cycle ' + nextCycle, data: updated });
  } catch (err) {
    next(err);
  }
});

// 8. Upload document (versioned)
router.post('/:id/documents', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    const { docType, replaceReason } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    if (!docType) return res.status(400).json({ success: false, message: 'docType is required' });

    const key = `properties/${propertyId}/docs/${Date.now()}-${file.originalname}`;
    await localStorageProvider.put(key, file.buffer, { mimeType: file.mimetype });

    let document = await prisma.document.findFirst({
      where: { propertyId, docType, isActive: true },
    });

    let versionNumber = 1;
    if (!document) {
      document = await prisma.document.create({
        data: {
          propertyId,
          docType,
          currentVersion: 1,
        },
      });
    } else {
      versionNumber = document.currentVersion + 1;
      await prisma.document.update({
        where: { id: document.id },
        data: { currentVersion: versionNumber },
      });
    }

    const docVersion = await prisma.documentVersion.create({
      data: {
        documentId: document.id,
        version: versionNumber,
        fileName: file.originalname,
        fileUrl: key,
        fileSizeBytes: file.size,
        mimeType: file.mimetype,
        uploadedById: req.user.id,
        replaceReason,
      },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'DocumentVersion',
      entityId: docVersion.id,
      newState: { docType, version: versionNumber, fileName: file.originalname },
    });

    res.status(201).json({ success: true, data: docVersion });
  } catch (err) {
    next(err);
  }
});

// 9. Upload images
router.post('/:id/images', authenticate, upload.array('images', 10), async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'No image files uploaded' });
    }

    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    const addedAfterVerification = property.status === 'VERIFIED';
    const imagesCreated = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const key = `properties/${propertyId}/images/${Date.now()}-${file.originalname}`;
      await localStorageProvider.put(key, file.buffer, { mimeType: file.mimetype });

      const img = await prisma.propertyImage.create({
        data: {
          propertyId,
          imageUrl: key,
          caption: req.body.caption || '',
          isPrimary: i === 0 && !addedAfterVerification,
          addedAfterVerification,
        },
      });
      imagesCreated.push(img);
    }

    res.status(201).json({ success: true, data: imagesCreated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

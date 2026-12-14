const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const localStorageProvider = require('../services/storage/local.provider');
const prisma = require('../config/database');
const auditService = require('../services/audit.service');

router.get('/versions/:id/url', authenticate, async (req, res, next) => {
  try {
    const version = await prisma.documentVersion.findUnique({
      where: { id: req.params.id },
      include: {
        document: {
          include: { property: true },
        },
      },
    });

    if (!version) {
      return res.status(404).json({ success: false, message: 'Document version not found' });
    }

    // Check policy authorization: owner, supervisor, or admin
    const isOwner = version.document.property.sellerId === req.user.id;
    const isSupervisor = ['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'].includes(req.user.role);

    if (!isOwner && !isSupervisor) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this document.' });
    }

    const url = await localStorageProvider.getSignedUrl(version.fileUrl);

    await auditService.log({
      userId: req.user.id,
      action: 'DOCUMENT_URL_REQUESTED',
      entityType: 'DocumentVersion',
      entityId: version.id,
    });

    res.json({ success: true, data: { url, fileName: version.fileName, mimeType: version.mimeType } });
  } catch (err) {
    next(err);
  }
});

router.get('/download/:key', async (req, res, next) => {
  try {
    const key = decodeURIComponent(req.params.key);
    const buffer = await localStorageProvider.get(key);
    res.send(buffer);
  } catch (err) {
    res.status(404).json({ success: false, message: 'File not found' });
  }
});

module.exports = router;

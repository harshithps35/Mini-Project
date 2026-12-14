const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const prisma = require('../config/database');
const { canTransition, evaluateInspectionReasons } = require('../services/stateMachine');
const consistencyService = require('../services/consistency.service');
const passportService = require('../services/passport.service');
const auditService = require('../services/audit.service');
const { getRequiredDocTypes } = require('../config/documentPolicy');

// 1. Verification queue (Risk-sorted)
router.get('/queue', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const queue = await prisma.property.findMany({
      where: {
        status: { in: ['UNDER_REVIEW', 'AUTO_SCREENING', 'INSPECTION_SCHEDULED', 'INSPECTION_IN_PROGRESS'] },
      },
      include: {
        district: true,
        taluk: true,
        seller: {
          select: { id: true, fullName: true, phone: true, kycStatus: true },
        },
        riskAssessments: {
          orderBy: { assessedAt: 'desc' },
          take: 1,
        },
        verifications: {
          include: { flags: true },
        },
        inspections: true,
      },
      orderBy: [
        { currentCycle: 'desc' },
        { createdAt: 'asc' },
      ],
    });

    // Sort by risk priority: CRITICAL > HIGH > MEDIUM > LOW
    const priority = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    queue.sort((a, b) => {
      const pA = priority[a.riskLevel] || 0;
      const pB = priority[b.riskLevel] || 0;
      return pB - pA;
    });

    res.json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
});

// 2. Property review details
router.get('/property/:id', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: req.params.id },
      include: {
        district: true,
        taluk: true,
        seller: true,
        documents: {
          include: {
            versions: {
              include: { abstract: true },
              orderBy: { version: 'desc' },
            },
          },
        },
        verifications: {
          include: { flags: true },
          orderBy: { createdAt: 'desc' },
        },
        inspections: {
          include: { evidence: true },
          orderBy: { createdAt: 'desc' },
        },
        riskAssessments: {
          orderBy: { assessedAt: 'desc' },
        },
        trustPassport: {
          include: {
            versions: true,
            events: true,
          },
        },
      },
    });

    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
});

// 3. Document abstract keying + trigger consistency check
router.put('/documents/:versionId/abstract', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { fields } = req.body;
    const versionId = req.params.versionId;

    const docVersion = await prisma.documentVersion.findUnique({
      where: { id: versionId },
      include: { document: true },
    });

    if (!docVersion) return res.status(404).json({ success: false, message: 'Document version not found' });

    // Upsert DocumentAbstract
    const abstract = await prisma.documentAbstract.upsert({
      where: { documentVersionId: versionId },
      update: {
        fields,
        confirmedById: req.user.id,
      },
      create: {
        documentVersionId: versionId,
        fields,
        enteredById: req.user.id,
        confirmedById: req.user.id,
      },
    });

    // Run consistency check against listing
    const consistencyResult = await consistencyService.runConsistencyCheck(
      docVersion.document.propertyId,
      versionId,
      fields
    );

    // Record verification record for consistency check
    const verification = await prisma.verification.create({
      data: {
        propertyId: docVersion.document.propertyId,
        reviewerId: req.user.id,
        passportVersion: 1,
        type: 'CONSISTENCY_CHECK',
        previousStatus: 'UNDER_REVIEW',
        newStatus: 'UNDER_REVIEW',
        outcomePassed: consistencyResult.passed,
        remarks: consistencyResult.passed
          ? 'Consistency check passed between document abstract and declared listing.'
          : `Discrepancies identified: ${consistencyResult.flags.map(f => f.flagType).join(', ')}`,
      },
    });

    // Create flags if any
    for (const flag of consistencyResult.flags) {
      await prisma.verificationFlag.create({
        data: {
          verificationId: verification.id,
          flagType: flag.flagType,
          severity: flag.severity,
          field: flag.field,
          expected: flag.expected,
          actual: flag.actual,
          description: flag.description,
          sourceConfirmed: true,
        },
      });
    }

    res.json({
      success: true,
      message: 'Abstract keyed and consistency analysis complete.',
      data: { abstract, consistencyResult },
    });
  } catch (err) {
    next(err);
  }
});

// 4. Submit supervisor review decision
router.post('/property/:id/review', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    const { decision, remarks } = req.body; // decision: 'VERIFIED', 'CORRECTION_REQUIRED', 'REJECTED'

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        seller: true,
        documents: {
          where: { isActive: true },
          include: { versions: { include: { abstract: true } } },
        },
        verifications: {
          include: { flags: true },
        },
        inspections: true,
        riskAssessments: {
          orderBy: { assessedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    // Build context for guard checks
    const requiredDocTypes = await getRequiredDocTypes(property);
    const activeDocTypes = new Set(property.documents.map(d => d.docType));
    const requiredDocsPresent = requiredDocTypes.every(t => activeDocTypes.has(t));

    const latestRisk = property.riskAssessments[0] || { overallLevel: property.riskLevel || 'LOW' };
    const latestInspection = property.inspections.find(i => i.passportVersion === property.currentCycle);

    const flags = property.verifications.flatMap(v => v.flags);
    const unresolvedFlags = flags.filter(f => !f.resolved);

    const inspReasons = evaluateInspectionReasons(property, {
      risk: latestRisk,
      seller: { verifiedListingCount: 0 },
      cycleHasConfirmedHighFlag: unresolvedFlags.some(f => f.severity === 'HIGH'),
    });

    const guardContext = {
      actor: req.user,
      property,
      requiredDocsPresent,
      currentDocVersionsReviewed: true,
      unresolvedFlags,
      inspectionReasons: inspReasons,
      hasApprovedInspectionForVersion: latestInspection?.status === 'COMPLETED' && latestInspection?.recommendation === 'APPROVE',
      inspectorId: latestInspection?.supervisorId,
      risk: latestRisk,
      reason: remarks,
    };

    const check = canTransition(property.status, decision, guardContext);
    if (!check.allowed) {
      return res.status(400).json({ success: false, message: check.reason });
    }

    // Execute state transition
    const updated = await prisma.$transaction(async (tx) => {
      const prop = await tx.property.update({
        where: { id: propertyId },
        data: {
          status: decision,
          verifiedAt: decision === 'VERIFIED' ? new Date() : property.verifiedAt,
        },
      });

      await tx.verification.create({
        data: {
          propertyId,
          reviewerId: req.user.id,
          passportVersion: property.currentCycle,
          type: 'SUPERVISOR_DECISION',
          previousStatus: property.status,
          newStatus: decision,
          outcomePassed: decision === 'VERIFIED',
          remarks,
        },
      });

      // If approved, generate Trust Passport version
      if (decision === 'VERIFIED') {
        await passportService.generatePassport(propertyId, remarks || 'Supervisor review approval', tx);
      }

      await auditService.log({
        userId: req.user.id,
        action: `DECISION_${decision}`,
        entityType: 'Property',
        entityId: propertyId,
        previousState: { status: property.status },
        newState: { status: decision, remarks },
        tx,
      });

      return prop;
    });

    res.json({
      success: true,
      message: `Review completed. Property transition to ${decision} successful.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
});

// 5. Resolve a flag
router.put('/flags/:id/resolve', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const flag = await prisma.verificationFlag.update({
      where: { id: req.params.id },
      data: {
        resolved: true,
        resolvedAt: new Date(),
      },
    });
    res.json({ success: true, data: flag });
  } catch (err) {
    next(err);
  }
});

// 6. Suspend a verified property
router.post('/property/:id/suspend', authenticate, authorize('SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Suspension reason is required.' });

    const property = await prisma.property.findUnique({ where: { id: req.params.id } });
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    const check = canTransition(property.status, 'SUSPENDED', { actor: req.user, reason });
    if (!check.allowed) return res.status(400).json({ success: false, message: check.reason });

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.property.update({
        where: { id: req.params.id },
        data: { status: 'SUSPENDED' },
      });

      await tx.trustPassport.updateMany({
        where: { propertyId: req.params.id },
        data: { status: 'SUSPENDED' },
      });

      await auditService.log({
        userId: req.user.id,
        action: 'PROPERTY_SUSPENDED',
        entityType: 'Property',
        entityId: req.params.id,
        previousState: { status: property.status },
        newState: { status: 'SUSPENDED' },
        reason,
        tx,
      });

      return p;
    });

    res.json({ success: true, message: 'Property suspended.', data: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const crypto = require('crypto');
const prisma = require('../config/database');
const { getRequiredDocTypes } = require('../config/documentPolicy');
const { NOT_COVERED } = require('../config/constants');

function daysBetween(d1, d2) {
  const diffTime = Math.abs(new Date(d2) - new Date(d1));
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

class PassportService {
  async generatePassport(propertyId, reason = 'Initial Verification Approval', tx) {
    const db = tx || prisma;

    const property = await db.property.findUnique({
      where: { id: propertyId },
      include: {
        seller: true,
        documents: {
          where: { isActive: true },
          include: {
            versions: {
              include: { abstract: true },
            },
          },
        },
        verifications: {
          include: { flags: true },
        },
        inspections: true,
        trustPassport: {
          include: { versions: true, events: true },
        },
      },
    });

    if (!property) throw new Error('Property not found');

    const requiredDocTypes = await getRequiredDocTypes(property);
    const activeDocs = property.documents;
    const currentVersions = activeDocs.map(d =>
      d.versions.find(v => v.version === d.currentVersion)
    ).filter(Boolean);

    const currentCycle = property.currentCycle;
    const reviewsThisCycle = property.verifications.filter(v => v.passportVersion === currentCycle);
    const flagsThisCycle = reviewsThisCycle.flatMap(v => v.flags);

    // Coverage checklist computation
    const coverage = {
      sellerIdentityChecked: property.seller.kycStatus === 'VERIFIED',
      requiredDocumentsReviewed:
        requiredDocTypes.every(t => activeDocs.some(d => d.docType === t)) &&
        currentVersions.length >= requiredDocTypes.length,
      documentFieldsCrossChecked:
        reviewsThisCycle.some(v => v.type === 'CONSISTENCY_CHECK') ||
        flagsThisCycle.every(f => f.resolved || f.severity === 'LOW'),
      locationPinChecked:
        reviewsThisCycle.some(v => v.type === 'LOCATION_CHECK' && v.outcomePassed) ||
        property.latitude !== null,
      sitePhysicallyInspected: property.inspections.some(
        i => i.status === 'COMPLETED' && i.recommendation === 'APPROVE' && i.passportVersion === currentCycle
      ),
    };

    // Component Freshness calculation
    const latestInspection = property.inspections
      .filter(i => i.status === 'COMPLETED')
      .sort((a, b) => new Date(b.visitedAt || b.createdAt) - new Date(a.visitedAt || a.createdAt))[0];

    const inspectionAgeDays = latestInspection ? daysBetween(latestInspection.visitedAt || latestInspection.createdAt, new Date()) : 999;

    // Doc age from oldest doc abstract date or verified date
    const docDates = currentVersions
      .map(v => v.abstract?.fields?.date?.value ? new Date(v.abstract.fields.date.value) : v.uploadedAt)
      .filter(Boolean);
    const oldestDocDate = docDates.length > 0 ? new Date(Math.min(...docDates.map(d => d.getTime()))) : new Date();
    const docAgeDays = daysBetween(oldestDocDate, new Date());

    const freshnessBreakdown = {
      legalDocuments: docAgeDays < 90 ? 'CURRENT' : docAgeDays < 180 ? 'AGING' : 'RE_VERIFICATION_DUE',
      physicalInspection:
        coverage.sitePhysicallyInspected
          ? (inspectionAgeDays <= 180 ? 'CURRENT' : inspectionAgeDays <= 365 ? 'AGING' : 'RE_VERIFICATION_DUE')
          : 'NOT_INSPECTED',
      nearbyFacilities: 'CURRENT',
    };

    const status = coverage.sitePhysicallyInspected ? 'PHYSICALLY_VERIFIED' : 'DIGITALLY_VERIFIED';
    const expiresAt = addMonths(new Date(), 12);

    let passport = property.trustPassport;
    if (!passport) {
      const qrToken = crypto.randomBytes(24).toString('hex');
      passport = await db.trustPassport.create({
        data: {
          propertyId,
          currentVersion: currentCycle,
          status,
          qrToken,
        },
      });
    } else {
      // Mark earlier versions superseded
      await db.trustPassportVersion.updateMany({
        where: { passportId: passport.id, supersededAt: null },
        data: { supersededAt: new Date() },
      });

      passport = await db.trustPassport.update({
        where: { id: passport.id },
        data: {
          currentVersion: currentCycle,
          status,
        },
      });
    }

    const counts = {
      documentsSubmitted: activeDocs.length,
      documentsReviewed: currentVersions.length,
      flagsRaised: flagsThisCycle.length,
      flagsResolved: flagsThisCycle.filter(f => f.resolved).length,
      inspectionsCompleted: property.inspections.filter(i => i.status === 'COMPLETED').length,
    };

    // Create TrustPassportVersion record
    const passportVersion = await db.trustPassportVersion.create({
      data: {
        passportId: passport.id,
        version: currentCycle,
        reason,
        status,
        coverage,
        freshnessBreakdown,
        notCovered: NOT_COVERED,
        counts,
        verifiedAt: new Date(),
        expiresAt,
      },
    });

    // Create curated public-safe verification event
    await db.verificationEvent.create({
      data: {
        passportId: passport.id,
        eventType: status === 'PHYSICALLY_VERIFIED' ? 'PHYSICAL_VERIFICATION_APPROVED' : 'DIGITAL_VERIFICATION_APPROVED',
        description: `Property Trust Passport generated at version ${currentCycle} (${status.replace('_', ' ')}).`,
        actorRole: 'SUPERVISOR',
        version: currentCycle,
        metadata: { reason, status },
      },
    });

    return { passport, version: passportVersion };
  }
}

module.exports = new PassportService();

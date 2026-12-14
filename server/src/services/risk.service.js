const prisma = require('../config/database');

const RISK_LEVELS = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

const LEVEL_SEVERITY = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

function maxRiskLevel(l1, l2) {
  if (!l1) return l2;
  if (!l2) return l1;
  return LEVEL_SEVERITY[l1] >= LEVEL_SEVERITY[l2] ? l1 : l2;
}

class RiskAssessmentService {
  async assessProperty(propertyId, cycle = 1) {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        seller: {
          include: {
            properties: {
              where: { status: 'VERIFIED' },
              select: { id: true },
            },
          },
        },
        documents: {
          where: { isActive: true },
          include: {
            versions: {
              where: { version: { equals: 1 } },
              include: { abstract: true },
            },
          },
        },
        verifications: {
          where: { passportVersion: cycle },
          include: { flags: true },
        },
        buyerReports: {
          where: { status: 'RESOLVED_CORRECTED', substantiated: true },
        },
      },
    });

    if (!property) {
      throw new Error(`Property ${propertyId} not found`);
    }

    const verifiedListingsCount = property.seller.properties.length;
    const isFirstTimeSeller = verifiedListingsCount === 0;

    // 1. Seller Signals
    let sellerScore = 10;
    const sellerReasons = [];
    if (isFirstTimeSeller) {
      sellerScore += 30;
      sellerReasons.push('First-time seller with no previously verified listings');
    }
    if (property.seller.kycStatus !== 'VERIFIED') {
      sellerScore += 40;
      sellerReasons.push('Seller KYC status is unverified');
    }

    // 2. Document Signals
    let docScore = 10;
    const docReasons = [];
    if (property.documents.length < 3) {
      docScore += 30;
      docReasons.push('Limited documentation provided for initial screening');
    }

    // 3. Location Signals
    let locationScore = 10;
    const locationReasons = [];
    if (!property.pincode || !property.village) {
      locationScore += 20;
      locationReasons.push('Sparse village or pincode postal identifiers');
    }

    // 4. Duplicate Signals
    let duplicateScore = 10;
    const duplicateReasons = [];
    if (property.surveyNumber) {
      const dupCount = await prisma.property.count({
        where: {
          surveyNumber: property.surveyNumber,
          districtId: property.districtId,
          talukId: property.talukId,
          id: { not: property.id },
          status: { notIn: ['WITHDRAWN', 'REJECTED'] },
        },
      });
      if (dupCount > 0) {
        duplicateScore += 40;
        duplicateReasons.push(`Survey number ${property.surveyNumber} is shared with ${dupCount} other listing(s) in this taluk`);
      }
    }

    // 5. History Signals
    let historyScore = 10;
    const historyReasons = [];
    if (cycle > 1) {
      historyScore += 15 * (cycle - 1);
      historyReasons.push(`Listing undergoing review cycle ${cycle} after corrections/resubmission`);
    }

    // Weighted index
    const WEIGHTS = { seller: 0.25, document: 0.25, location: 0.20, duplicate: 0.20, history: 0.10 };
    const internalIndex =
      WEIGHTS.seller * sellerScore +
      WEIGHTS.document * docScore +
      WEIGHTS.location * locationScore +
      WEIGHTS.duplicate * duplicateScore +
      WEIGHTS.history * historyScore;

    let overallLevel =
      internalIndex < 25
        ? RISK_LEVELS.LOW
        : internalIndex < 50
        ? RISK_LEVELS.MEDIUM
        : internalIndex < 75
        ? RISK_LEVELS.HIGH
        : RISK_LEVELS.CRITICAL;

    // Apply Floors and Hard Gates
    const floorsApplied = [];
    const allFlags = property.verifications.flatMap((v) => v.flags);
    const hasUnresolvedCritical = allFlags.some((f) => !f.resolved && f.severity === 'CRITICAL');
    const hasUnresolvedHigh = allFlags.some((f) => !f.resolved && f.severity === 'HIGH');

    if (hasUnresolvedCritical) {
      overallLevel = maxRiskLevel(overallLevel, RISK_LEVELS.CRITICAL);
      floorsApplied.push('FLOOR_UNRESOLVED_CRITICAL_FLAG');
    }
    if (hasUnresolvedHigh) {
      overallLevel = maxRiskLevel(overallLevel, RISK_LEVELS.HIGH);
      floorsApplied.push('FLOOR_UNRESOLVED_HIGH_FLAG');
    }
    if (property.seller.kycStatus !== 'VERIFIED') {
      overallLevel = maxRiskLevel(overallLevel, RISK_LEVELS.MEDIUM);
      floorsApplied.push('FLOOR_UNVERIFIED_SELLER_KYC');
    }

    // Gather primary reasons
    const primaryReasons = [
      ...sellerReasons,
      ...docReasons,
      ...locationReasons,
      ...duplicateReasons,
      ...historyReasons,
    ];

    // Determine mandatory actions
    const mandatoryActions = [];
    if (['HIGH', 'CRITICAL'].includes(overallLevel) || isFirstTimeSeller) {
      mandatoryActions.push('MANDATORY_PHYSICAL_SITE_INSPECTION');
    }
    if (['MEDIUM', 'HIGH', 'CRITICAL'].includes(overallLevel)) {
      mandatoryActions.push('SUPERVISOR_MANUAL_ABSTRACT_CROSSCHECK');
    }
    if (overallLevel === RISK_LEVELS.CRITICAL) {
      mandatoryActions.push('SENIOR_SUPERVISOR_SIGN_OFF');
      mandatoryActions.push('DUAL_PERSON_REVIEW_REQUIRED');
    }

    let recommendedWorkflow = 'STANDARD_REVIEW';
    if (overallLevel === RISK_LEVELS.CRITICAL) recommendedWorkflow = 'ESCALATION';
    else if (overallLevel === RISK_LEVELS.HIGH) recommendedWorkflow = 'PHYSICAL_INSPECTION';
    else if (overallLevel === RISK_LEVELS.MEDIUM) recommendedWorkflow = 'ENHANCED_REVIEW';

    // Store in RiskAssessment table
    const assessment = await prisma.riskAssessment.create({
      data: {
        propertyId,
        cycle,
        overallLevel,
        primaryReasons,
        mandatoryActions,
        floorsApplied,
        sellerSignals: { score: sellerScore, reasons: sellerReasons },
        documentSignals: { score: docScore, reasons: docReasons },
        locationSignals: { score: locationScore, reasons: locationReasons },
        duplicateSignals: { score: duplicateScore, reasons: duplicateReasons },
        historySignals: { score: historyScore, reasons: historyReasons },
        explanation: {
          summary: `Evaluated risk level ${overallLevel} with ${primaryReasons.length} key observations.`,
          internalIndex: Math.round(internalIndex),
        },
        recommendedWorkflow,
      },
    });

    // Update Property riskLevel and inspectionRequired
    await prisma.property.update({
      where: { id: propertyId },
      data: {
        riskLevel: overallLevel,
        inspectionRequired: mandatoryActions.includes('MANDATORY_PHYSICAL_SITE_INSPECTION'),
      },
    });

    return assessment;
  }
}

module.exports = new RiskAssessmentService();

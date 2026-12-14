const { PROPERTY_STATUS, ROLES } = require('../config/constants');

const VALID_TRANSITIONS = {
  [PROPERTY_STATUS.DRAFT]: [PROPERTY_STATUS.SUBMITTED, PROPERTY_STATUS.WITHDRAWN],
  [PROPERTY_STATUS.SUBMITTED]: [PROPERTY_STATUS.AUTO_SCREENING],
  [PROPERTY_STATUS.AUTO_SCREENING]: [PROPERTY_STATUS.UNDER_REVIEW, PROPERTY_STATUS.CORRECTION_REQUIRED],
  [PROPERTY_STATUS.UNDER_REVIEW]: [
    PROPERTY_STATUS.CORRECTION_REQUIRED,
    PROPERTY_STATUS.INSPECTION_SCHEDULED,
    PROPERTY_STATUS.VERIFIED,
    PROPERTY_STATUS.REJECTED,
  ],
  [PROPERTY_STATUS.CORRECTION_REQUIRED]: [
    PROPERTY_STATUS.SUBMITTED,
    PROPERTY_STATUS.WITHDRAWN,
    PROPERTY_STATUS.REJECTED,
  ],
  [PROPERTY_STATUS.INSPECTION_SCHEDULED]: [
    PROPERTY_STATUS.INSPECTION_IN_PROGRESS,
    PROPERTY_STATUS.UNDER_REVIEW,
  ],
  [PROPERTY_STATUS.INSPECTION_IN_PROGRESS]: [PROPERTY_STATUS.UNDER_REVIEW],
  [PROPERTY_STATUS.VERIFIED]: [
    PROPERTY_STATUS.SUSPENDED,
    PROPERTY_STATUS.EXPIRED,
    PROPERTY_STATUS.SOLD,
    PROPERTY_STATUS.UNDER_REVIEW, // when change request approved
  ],
  [PROPERTY_STATUS.SUSPENDED]: [PROPERTY_STATUS.UNDER_REVIEW, PROPERTY_STATUS.REJECTED],
  [PROPERTY_STATUS.EXPIRED]: [PROPERTY_STATUS.UNDER_REVIEW, PROPERTY_STATUS.WITHDRAWN],
  [PROPERTY_STATUS.REJECTED]: [],
  [PROPERTY_STATUS.WITHDRAWN]: [],
  [PROPERTY_STATUS.SOLD]: [],
};

const GUARDS = {
  'AUTO_SCREENING->CORRECTION_REQUIRED': (ctx) => {
    // Only automatic transition to CORRECTION_REQUIRED if missing required docs
    return ctx.screening && ctx.screening.onlyMissingRequiredDocs;
  },

  'UNDER_REVIEW->VERIFIED': (ctx) => {
    const isSupervisor = [ROLES.SUPERVISOR, ROLES.SENIOR_SUPERVISOR].includes(ctx.actor.role);
    if (!isSupervisor) return false;

    // Independent approver: actor cannot be the seller
    if (ctx.actor.id === ctx.property.sellerId) return false;

    // All required docs must be present
    if (!ctx.requiredDocsPresent) return false;

    // Current document versions must be reviewed
    if (!ctx.currentDocVersionsReviewed) return false;

    // No unresolved HIGH or CRITICAL flags
    const hasUnresolvedHighOrCritical = (ctx.unresolvedFlags || []).some(f =>
      ['HIGH', 'CRITICAL'].includes(f.severity)
    );
    if (hasUnresolvedHighOrCritical) return false;

    // Mandatory inspection check
    if (ctx.inspectionReasons && ctx.inspectionReasons.length > 0) {
      if (!ctx.hasApprovedInspectionForVersion) return false;
    }

    // Dual verification: approver cannot be the same as inspector for HIGH/CRITICAL
    if (['HIGH', 'CRITICAL'].includes(ctx.risk?.overallLevel || ctx.risk?.level)) {
      if (ctx.actor.id === ctx.inspectorId) return false;
    }

    // CRITICAL risk requires SENIOR_SUPERVISOR role
    if ((ctx.risk?.overallLevel || ctx.risk?.level) === 'CRITICAL') {
      if (ctx.actor.role !== ROLES.SENIOR_SUPERVISOR) return false;
    }

    return true;
  },

  'VERIFIED->SUSPENDED': (ctx) => {
    const isSupervisor = [ROLES.SUPERVISOR, ROLES.SENIOR_SUPERVISOR, ROLES.ADMIN].includes(ctx.actor.role);
    return isSupervisor && !!ctx.reason;
  },
};

function hashToPercent(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 100;
}

function evaluateInspectionReasons(property, ctx, cfg = {}) {
  const highValueThreshold = cfg.highValueThreshold || 10000000;
  const randomAuditPercent = cfg.randomAuditPercent || 5;

  const reasons = [];

  const riskLevel = ctx.risk?.overallLevel || ctx.risk?.level || property.riskLevel;
  if (['HIGH', 'CRITICAL'].includes(riskLevel)) {
    reasons.push('RISK_HIGH_OR_CRITICAL');
  }

  if (ctx.cycleHasConfirmedHighFlag) {
    reasons.push('CONFIRMED_MISMATCH');
  }

  if (ctx.seller && ctx.seller.verifiedListingCount === 0) {
    reasons.push('FIRST_LISTING');
  }

  if (['BUYER_REPORT', 'SUSPENSION_RECOVERY'].includes(ctx.cycleReason)) {
    reasons.push('REVERIFICATION');
  }

  if (Number(property.listingPrice) >= highValueThreshold) {
    reasons.push('HIGH_VALUE');
  }

  // Deterministic sampling
  if (hashToPercent(`${property.id}:${property.currentCycle}`) < randomAuditPercent) {
    reasons.push('RANDOM_AUDIT');
  }

  return reasons;
}

function canTransition(currentStatus, targetStatus, ctx = {}) {
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      allowed: false,
      reason: `Transition from ${currentStatus} to ${targetStatus} is not a valid state transition`,
    };
  }

  const guardKey = `${currentStatus}->${targetStatus}`;
  if (GUARDS[guardKey]) {
    const passed = GUARDS[guardKey](ctx);
    if (!passed) {
      return {
        allowed: false,
        reason: `Guard condition failed for transition ${guardKey}`,
      };
    }
  }

  return { allowed: true };
}

module.exports = {
  VALID_TRANSITIONS,
  GUARDS,
  canTransition,
  evaluateInspectionReasons,
};

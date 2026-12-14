const crypto = require('crypto');
const prisma = require('../config/database');
const logger = require('../utils/logger');

function canonicalJson(obj) {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  const sortedKeys = Object.keys(obj).sort();
  const sortedObj = {};
  for (const k of sortedKeys) {
    sortedObj[k] = obj[k];
  }
  return JSON.stringify(sortedObj);
}

class AuditService {
  async log({ userId, action, entityType, entityId, previousState, newState, ipAddress, userAgent, reason, tx }) {
    const db = tx || prisma;

    // Get the previous log entry to maintain the hash chain
    const lastEntry = await db.auditLog.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { hash: true },
    });

    const prevHash = lastEntry ? lastEntry.hash : 'GENESIS_HASH_KARNATAKA_LAND_TRUST_2026';

    const payload = {
      userId: userId || null,
      action,
      entityType,
      entityId,
      previousState: previousState || null,
      newState: newState || null,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
      reason: reason || null,
    };

    const hash = crypto
      .createHash('sha256')
      .update(prevHash + canonicalJson(payload))
      .digest('hex');

    const entry = await db.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        previousState,
        newState,
        ipAddress,
        userAgent,
        reason,
        prevHash,
        hash,
      },
    });

    logger.info(`[AUDIT] Action: ${action} on ${entityType}:${entityId} by User:${userId || 'SYSTEM'}`);
    return entry;
  }

  async verifyChain() {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'asc' },
    });

    let currentPrevHash = 'GENESIS_HASH_KARNATAKA_LAND_TRUST_2026';
    for (let i = 0; i < logs.length; i++) {
      const entry = logs[i];
      if (entry.prevHash !== currentPrevHash) {
        return {
          valid: false,
          brokenIndex: i,
          entryId: entry.id,
          expectedPrevHash: currentPrevHash,
          actualPrevHash: entry.prevHash,
        };
      }

      const payload = {
        userId: entry.userId || null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        previousState: entry.previousState || null,
        newState: entry.newState || null,
        ipAddress: entry.ipAddress || null,
        userAgent: entry.userAgent || null,
        reason: entry.reason || null,
      };

      const computedHash = crypto
        .createHash('sha256')
        .update(entry.prevHash + canonicalJson(payload))
        .digest('hex');

      if (computedHash !== entry.hash) {
        return {
          valid: false,
          brokenIndex: i,
          entryId: entry.id,
          expectedHash: computedHash,
          actualHash: entry.hash,
        };
      }

      currentPrevHash = entry.hash;
    }

    return { valid: true, totalEntries: logs.length };
  }
}

module.exports = new AuditService();

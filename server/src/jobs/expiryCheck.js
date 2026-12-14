const prisma = require('../config/database');
const auditService = require('../services/audit.service');
const logger = require('../utils/logger');

async function runExpiryCheck() {
  logger.info('[CRON] Running nightly property expiry check...');
  const now = new Date();

  // Find verified passports that have expired
  const expiredPassports = await prisma.trustPassport.findMany({
    where: {
      status: { in: ['DIGITALLY_VERIFIED', 'PHYSICALLY_VERIFIED'] },
      versions: {
        some: {
          expiresAt: { lt: now },
          supersededAt: null,
        },
      },
    },
    include: {
      property: true,
      versions: {
        where: { supersededAt: null },
      },
    },
  });

  for (const passport of expiredPassports) {
    await prisma.$transaction(async (tx) => {
      await tx.property.update({
        where: { id: passport.propertyId },
        data: { status: 'EXPIRED' },
      });

      await tx.trustPassport.update({
        where: { id: passport.id },
        data: { status: 'EXPIRED' },
      });

      await tx.verificationEvent.create({
        data: {
          passportId: passport.id,
          eventType: 'PASSPORT_EXPIRED',
          description: 'Trust Passport validity expired after 12 months. Requires re-verification cycle.',
          version: passport.currentVersion,
        },
      });

      await auditService.log({
        action: 'PROPERTY_EXPIRED',
        entityType: 'Property',
        entityId: passport.propertyId,
        newState: { status: 'EXPIRED' },
        reason: 'Nightly expiry job detected expiresAt < now()',
        tx,
      });
    });

    logger.info(`Expired property: ${passport.property.propertyCode}`);
  }

  logger.info(`[CRON] Expiry check complete. Expired ${expiredPassports.length} listings.`);
}

module.exports = {
  runExpiryCheck,
};

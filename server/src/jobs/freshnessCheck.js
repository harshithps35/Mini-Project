const prisma = require('../config/database');
const notificationService = require('../services/notification.service');
const logger = require('../utils/logger');

async function runFreshnessCheck() {
  logger.info('[CRON] Running nightly evidence freshness evaluation...');
  const now = new Date();
  const thresholdDays = 180;
  const staleThresholdDate = new Date(now.getTime() - thresholdDays * 24 * 60 * 60 * 1000);

  const activeProperties = await prisma.property.findMany({
    where: { status: 'VERIFIED' },
    include: {
      seller: true,
      inspections: {
        where: { status: 'COMPLETED' },
        orderBy: { visitedAt: 'desc' },
        take: 1,
      },
    },
  });

  for (const property of activeProperties) {
    const latestInspection = property.inspections[0];
    const isStale = !latestInspection || (latestInspection.visitedAt && latestInspection.visitedAt < staleThresholdDate);

    if (isStale) {
      await notificationService.send({
        userId: property.sellerId,
        propertyId: property.id,
        type: 'FRESHNESS_ALERT',
        title: 'Evidence Re-verification Recommended',
        message: `Property ${property.propertyCode} physical inspection is over 180 days old. Schedule an annual re-inspection to keep Trust Passport standing CURRENT.`,
        link: `/seller/listings`,
      });
    }
  }

  logger.info(`[CRON] Freshness check evaluated ${activeProperties.length} active listings.`);
}

module.exports = {
  runFreshnessCheck,
};

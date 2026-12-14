const prisma = require('../config/database');

async function generatePropertyCode(districtId, tx) {
  const db = tx || prisma;
  const currentYear = new Date().getFullYear();

  const district = await db.district.findUnique({
    where: { id: districtId },
    select: { code: true },
  });

  const distCode = district ? district.code.replace(/[^A-Z]/gi, '').toUpperCase() : 'KAR';

  // Atomic counter upsert
  const counter = await db.propertyCounter.upsert({
    where: {
      districtId_year: {
        districtId,
        year: currentYear,
      },
    },
    update: {
      next: { increment: 1 },
    },
    create: {
      districtId,
      year: currentYear,
      next: 2, // 1 is being used right now
    },
  });

  const seqNumber = counter.next === 2 ? 1 : counter.next - 1;
  const formattedSeq = String(seqNumber).padStart(5, '0');

  return `KA-${distCode}-${currentYear}-${formattedSeq}`;
}

module.exports = {
  generatePropertyCode,
};

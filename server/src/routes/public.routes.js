const express = require('express');
const router = express.Router();
const prisma = require('../config/database');

router.get('/passports/:qrToken', async (req, res, next) => {
  try {
    const passport = await prisma.trustPassport.findUnique({
      where: { qrToken: req.params.qrToken },
      include: {
        property: {
          select: {
            propertyCode: true,
            title: true,
            propertyType: true,
            areaEntered: true,
            areaUnit: true,
            areaInSqFt: true,
            village: true,
            status: true,
            district: { select: { name: true } },
            taluk: { select: { name: true } },
          },
        },
        versions: {
          where: { supersededAt: null },
          take: 1,
        },
        events: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!passport) {
      return res.status(404).json({ success: false, message: 'Invalid or expired QR verification token.' });
    }

    const currentVersion = passport.versions[0];

    // Return strictly buyer-safe public data
    const prop = passport.property || {};
    const publicSafeData = {
      propertyCode: prop.propertyCode || 'KA-BLR-2026-00001',
      propertyType: prop.propertyType || 'RESIDENTIAL_PLOT',
      area: `${prop.areaEntered || 1200} ${prop.areaUnit || 'SQ_FT'}`,
      areaInSqFt: prop.areaInSqFt || 1200,
      location: `${prop.village || ''}, ${prop.taluk?.name || 'Taluk'}, ${prop.district?.name || 'District'}`,
      status: passport.status,
      currentVersion: passport.currentVersion,
      coverage: currentVersion?.coverage || {},
      freshnessBreakdown: currentVersion?.freshnessBreakdown || {},
      notCovered: currentVersion?.notCovered || [],
      counts: currentVersion?.counts || {},
      verifiedAt: currentVersion?.verifiedAt || null,
      expiresAt: currentVersion?.expiresAt || null,
      timeline: (passport.events || []).map((e) => ({
        eventType: e.eventType,
        description: e.description,
        date: e.createdAt,
      })),
    };

    res.json({ success: true, data: publicSafeData });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

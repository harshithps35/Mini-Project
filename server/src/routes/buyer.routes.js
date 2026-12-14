const express = require('express');
const router = express.Router();
const { authenticate, optionalAuth } = require('../middleware/auth');
const prisma = require('../config/database');
const nearbyCache = require('../services/nearby/cache.layer');
const reportService = require('../services/report.service');
const auditService = require('../services/audit.service');

// 1. Search verified listings
router.get('/search', optionalAuth, async (req, res, next) => {
  try {
    const { districtId, talukId, propertyType, minPrice, maxPrice, minArea, maxArea, query } = req.query;

    const where = {
      status: 'VERIFIED', // Never return DRAFT, REJECTED, or EXPIRED in public search
    };

    if (districtId) where.districtId = Number(districtId);
    if (talukId) where.talukId = Number(talukId);
    if (propertyType) where.propertyType = propertyType;

    if (minPrice || maxPrice) {
      where.listingPrice = {};
      if (minPrice) where.listingPrice.gte = Number(minPrice);
      if (maxPrice) where.listingPrice.lte = Number(maxPrice);
    }

    if (minArea || maxArea) {
      where.areaInSqFt = {};
      if (minArea) where.areaInSqFt.gte = Number(minArea);
      if (maxArea) where.areaInSqFt.lte = Number(maxArea);
    }

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { village: { contains: query, mode: 'insensitive' } },
        { address: { contains: query, mode: 'insensitive' } },
        { propertyCode: { contains: query, mode: 'insensitive' } },
      ];
    }

    const properties = await prisma.property.findMany({
      where,
      include: {
        district: true,
        taluk: true,
        images: true,
        trustPassport: {
          include: {
            versions: {
              where: { supersededAt: null },
              take: 1,
            },
          },
        },
      },
      orderBy: { verifiedAt: 'desc' },
    });

    res.json({ success: true, count: properties.length, data: properties });
  } catch (err) {
    next(err);
  }
});

// 2. Verified Property Detail
router.get('/properties/:id', optionalAuth, async (req, res, next) => {
  try {
    const property = await prisma.property.findUnique({
      where: { id: req.params.id },
      include: {
        district: true,
        taluk: true,
        images: true,
        seller: {
          select: { id: true, fullName: true, kycStatus: true, createdAt: true },
        },
        trustPassport: {
          include: {
            versions: { orderBy: { version: 'desc' } },
            events: { orderBy: { createdAt: 'desc' } },
          },
        },
      },
    });

    if (!property || property.status !== 'VERIFIED') {
      return res.status(404).json({ success: false, message: 'Verified property listing not found.' });
    }

    res.json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
});

// 3. Nearby facilities
router.get('/properties/:id/nearby', async (req, res, next) => {
  try {
    const facilities = await nearbyCache.getFacilitiesForProperty(req.params.id);
    res.json({
      success: true,
      attribution: 'Data © OpenStreetMap contributors. Radial straight-line distance.',
      data: facilities,
    });
  } catch (err) {
    next(err);
  }
});

// 4. Trust Passport
router.get('/properties/:id/passport', async (req, res, next) => {
  try {
    const passport = await prisma.trustPassport.findUnique({
      where: { propertyId: req.params.id },
      include: {
        versions: {
          where: { supersededAt: null },
          take: 1,
        },
        events: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!passport) return res.status(404).json({ success: false, message: 'Trust Passport not found.' });
    res.json({ success: true, data: passport });
  } catch (err) {
    next(err);
  }
});

// 5. Site visit request
router.post('/site-visits', authenticate, async (req, res, next) => {
  try {
    const { propertyId, preferredDate, message } = req.body;
    const visit = await prisma.siteVisitRequest.create({
      data: {
        propertyId,
        buyerId: req.user.id,
        preferredDate: new Date(preferredDate),
        message,
        status: 'REQUESTED',
      },
    });

    await auditService.log({
      userId: req.user.id,
      action: 'SITE_VISIT_REQUESTED',
      entityType: 'SiteVisitRequest',
      entityId: visit.id,
    });

    res.status(201).json({ success: true, data: visit });
  } catch (err) {
    next(err);
  }
});

// 6. Enquiry
router.post('/enquiries', authenticate, async (req, res, next) => {
  try {
    const { propertyId, message } = req.body;
    const enquiry = await prisma.enquiry.create({
      data: {
        propertyId,
        senderId: req.user.id,
        message,
      },
    });
    res.status(201).json({ success: true, data: enquiry });
  } catch (err) {
    next(err);
  }
});

// 7. Buyer report
router.post('/reports', authenticate, async (req, res, next) => {
  try {
    const { propertyId, reportType, description, evidenceUrls } = req.body;
    const report = await reportService.submitReport({
      propertyId,
      reporterId: req.user.id,
      reportType,
      description,
      evidenceUrls,
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted for supervisor triage and investigation.',
      data: report,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

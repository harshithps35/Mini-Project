const prisma = require('../config/database');
const { toSqFt } = require('../utils/areaConversion');
const { generatePropertyCode } = require('./propertyCode.service');
const auditService = require('./audit.service');
const fraudService = require('./fraud.service');
const riskService = require('./risk.service');
const { canTransition } = require('./stateMachine');

class PropertyService {
  async createProperty(sellerId, data, tx) {
    const db = tx || prisma;

    const areaInSqFt = toSqFt(data.areaEntered, data.areaUnit || 'SQ_FT');
    const propertyCode = await generatePropertyCode(Number(data.districtId), db);

    const property = await db.property.create({
      data: {
        propertyCode,
        sellerId,
        title: data.title,
        description: data.description,
        propertyType: data.propertyType,
        listingPrice: data.listingPrice,
        areaEntered: data.areaEntered,
        areaUnit: data.areaUnit || 'SQ_FT',
        areaInSqFt,
        roadWidthFt: data.roadWidthFt,
        facing: data.facing,
        dimensions: data.dimensions,
        districtId: Number(data.districtId),
        talukId: Number(data.talukId),
        hobli: data.hobli,
        village: data.village,
        address: data.address,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        surveyNumber: data.surveyNumber,
        khataNumber: data.khataNumber,
        khataType: data.khataType || 'UNKNOWN',
        pid: data.pid,
        layoutName: data.layoutName,
        siteNumber: data.siteNumber,
        urbanLocalBody: data.urbanLocalBody,
        registeredOwnerNames: data.registeredOwnerNames || [data.sellerName || 'Owner'],
        sellerRelationship: data.sellerRelationship || 'OWNER',
        isConverted: !!data.isConverted,
        jurisdiction: data.jurisdiction || 'GRAM_PANCHAYAT_RURAL',
        status: 'DRAFT',
      },
      include: {
        district: true,
        taluk: true,
      },
    });

    await auditService.log({
      userId: sellerId,
      action: 'PROPERTY_CREATED',
      entityType: 'Property',
      entityId: property.id,
      newState: { propertyCode: property.propertyCode, status: 'DRAFT' },
      tx: db,
    });

    return property;
  }

  async submitForVerification(propertyId, userId) {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        documents: { where: { isActive: true } },
      },
    });

    if (!property) throw new Error('Property not found');
    if (property.sellerId !== userId) throw new Error('Unauthorized');

    // State machine check
    const transitionCheck = canTransition(property.status, 'SUBMITTED');
    if (!transitionCheck.allowed) {
      throw new Error(transitionCheck.reason);
    }

    // Move to SUBMITTED
    await prisma.property.update({
      where: { id: propertyId },
      data: { status: 'SUBMITTED' },
    });

    await auditService.log({
      userId,
      action: 'PROPERTY_SUBMITTED',
      entityType: 'Property',
      entityId: propertyId,
      previousState: { status: property.status },
      newState: { status: 'SUBMITTED' },
    });

    // Run auto-screening
    await prisma.property.update({
      where: { id: propertyId },
      data: { status: 'AUTO_SCREENING' },
    });

    const screening = await fraudService.runAutoScreening(propertyId);

    // Compute initial risk assessment
    const riskAssessment = await riskService.assessProperty(propertyId, property.currentCycle);

    let nextStatus = 'UNDER_REVIEW';
    if (!screening.passesScreening && screening.onlyMissingRequiredDocs) {
      nextStatus = 'CORRECTION_REQUIRED';
    }

    const updated = await prisma.property.update({
      where: { id: propertyId },
      data: { status: nextStatus },
      include: {
        district: true,
        taluk: true,
        riskAssessments: true,
      },
    });

    await auditService.log({
      userId,
      action: `SCREENING_${nextStatus}`,
      entityType: 'Property',
      entityId: propertyId,
      newState: { status: nextStatus, screening, riskLevel: riskAssessment.overallLevel },
    });

    return updated;
  }

  async withdrawProperty(propertyId, userId, reason) {
    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) throw new Error('Property not found');
    if (property.sellerId !== userId) throw new Error('Unauthorized');

    const transition = canTransition(property.status, 'WITHDRAWN');
    if (!transition.allowed) {
      throw new Error(transition.reason);
    }

    const updated = await prisma.property.update({
      where: { id: propertyId },
      data: { status: 'WITHDRAWN' },
    });

    await auditService.log({
      userId,
      action: 'PROPERTY_WITHDRAWN',
      entityType: 'Property',
      entityId: propertyId,
      previousState: { status: property.status },
      newState: { status: 'WITHDRAWN' },
      reason,
    });

    return updated;
  }
}

module.exports = new PropertyService();

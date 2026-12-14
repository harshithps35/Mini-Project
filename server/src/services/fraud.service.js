const prisma = require('../config/database');
const { getRequiredDocTypes } = require('../config/documentPolicy');

class FraudDetectionService {
  async runAutoScreening(propertyId) {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        documents: {
          where: { isActive: true },
        },
      },
    });

    if (!property) throw new Error('Property not found');

    const requiredDocTypes = await getRequiredDocTypes(property);
    const uploadedTypes = new Set(property.documents.map((d) => d.docType));

    const missingDocs = requiredDocTypes.filter((type) => !uploadedTypes.has(type));

    // Duplicate listing check
    const duplicateFlags = [];
    if (property.khataNumber && property.pid) {
      const existingKhataPid = await prisma.property.findFirst({
        where: {
          id: { not: property.id },
          khataNumber: property.khataNumber,
          pid: property.pid,
          status: { notIn: ['WITHDRAWN', 'REJECTED'] },
        },
      });
      if (existingKhataPid) {
        duplicateFlags.push({
          flagType: 'DUPLICATE_LISTING',
          severity: 'HIGH',
          field: 'khataNumber+pid',
          description: `Identical Khata Number (${property.khataNumber}) and PID (${property.pid}) exists in property ${existingKhataPid.propertyCode}.`,
        });
      }
    }

    if (property.surveyNumber && property.layoutName && property.siteNumber) {
      const existingSite = await prisma.property.findFirst({
        where: {
          id: { not: property.id },
          surveyNumber: property.surveyNumber,
          layoutName: property.layoutName,
          siteNumber: property.siteNumber,
          status: { notIn: ['WITHDRAWN', 'REJECTED'] },
        },
      });
      if (existingSite) {
        duplicateFlags.push({
          flagType: 'DUPLICATE_LISTING',
          severity: 'HIGH',
          field: 'surveyNumber+siteNumber',
          description: `Exact matching Survey No, Layout, and Site Number found in property ${existingSite.propertyCode}.`,
        });
      }
    }

    const passesScreening = missingDocs.length === 0 && duplicateFlags.length === 0;

    return {
      passesScreening,
      missingRequiredDocs: missingDocs,
      onlyMissingRequiredDocs: missingDocs.length > 0 && duplicateFlags.length === 0,
      duplicateFlags,
      requiredDocTypes,
    };
  }
}

module.exports = new FraudDetectionService();

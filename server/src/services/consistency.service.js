const { compareArea } = require('../utils/areaConversion');
const { compareOwnerNames } = require('../utils/nameNormalize');
const prisma = require('../config/database');

class ConsistencyService {
  async runConsistencyCheck(propertyId, documentVersionId, abstractFields) {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        seller: true,
      },
    });

    if (!property) throw new Error('Property not found');

    const flags = [];

    // 1. Area Check
    if (abstractFields.area && abstractFields.area.value) {
      const docAreaValue = abstractFields.area.value;
      const docAreaUnit = abstractFields.area.unit || property.areaUnit;
      const areaResult = compareArea(property.areaInSqFt, docAreaValue, docAreaUnit);

      if (!areaResult.ok) {
        flags.push({
          flagType: 'AREA_MISMATCH',
          severity: areaResult.severity,
          field: 'areaInSqFt',
          expected: `${property.areaEntered} ${property.areaUnit} (${property.areaInSqFt} sqft)`,
          actual: `${docAreaValue} ${docAreaUnit} (${areaResult.docSqFt} sqft)`,
          description: `Discrepancy of ${areaResult.diffPct}% between declared listing area and abstracted document area.`,
          sourceConfirmed: true,
        });
      }
    }

    // 2. Owner Name Check
    if (abstractFields.ownerNames && abstractFields.ownerNames.value) {
      const docOwners = Array.isArray(abstractFields.ownerNames.value)
        ? abstractFields.ownerNames.value
        : [abstractFields.ownerNames.value];

      const declaredOwners = Array.isArray(property.registeredOwnerNames)
        ? property.registeredOwnerNames
        : [property.registeredOwnerNames];

      const nameResult = compareOwnerNames(declaredOwners, docOwners);
      if (nameResult.match !== 'MATCH') {
        flags.push({
          flagType: 'NAME_MISMATCH',
          severity: nameResult.severity,
          field: 'registeredOwnerNames',
          expected: declaredOwners.join(', '),
          actual: docOwners.join(', '),
          description: `Document owner name(s) [${docOwners.join(', ')}] do not fully match declared owner name(s) [${declaredOwners.join(', ')}].`,
          sourceConfirmed: true,
        });
      }
    }

    // 3. Survey Number Check
    if (abstractFields.surveyNumber && abstractFields.surveyNumber.value && property.surveyNumber) {
      const docSurvey = String(abstractFields.surveyNumber.value).trim().toLowerCase();
      const listingSurvey = String(property.surveyNumber).trim().toLowerCase();

      if (docSurvey !== listingSurvey && !listingSurvey.includes(docSurvey)) {
        flags.push({
          flagType: 'SURVEY_MISMATCH',
          severity: 'HIGH',
          field: 'surveyNumber',
          expected: property.surveyNumber,
          actual: abstractFields.surveyNumber.value,
          description: `Survey number mismatch: Listing declared '${property.surveyNumber}', document indicates '${abstractFields.surveyNumber.value}'.`,
          sourceConfirmed: true,
        });
      }
    }

    return {
      passed: flags.length === 0,
      flags,
    };
  }
}

module.exports = new ConsistencyService();

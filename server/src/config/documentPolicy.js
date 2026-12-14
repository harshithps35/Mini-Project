const prisma = require('./database');

async function getRequiredDocTypes(property) {
  const rules = await prisma.documentRequirementRule.findMany({
    where: {
      propertyType: property.propertyType,
      jurisdiction: property.jurisdiction,
      isActive: true,
    },
  });

  const required = [];
  for (const rule of rules) {
    if (rule.requirement === 'REQUIRED') {
      required.push(rule.docType);
    } else if (rule.requirement === 'CONDITIONAL' && rule.conditionRule) {
      // Evaluate condition safely
      try {
        if (rule.conditionRule.includes('POA_HOLDER') && property.sellerRelationship === 'POA_HOLDER') {
          required.push(rule.docType);
        } else if (rule.conditionRule.includes('isConverted') && property.isConverted) {
          required.push(rule.docType);
        } else if (rule.conditionRule.includes('LAYOUT_SITE') && property.propertyType === 'LAYOUT_SITE') {
          required.push(rule.docType);
        }
      } catch (err) {
        console.error('Error evaluating conditionRule', rule.conditionRule, err);
      }
    }
  }

  // Fallback defaults if rules table hasn't been seeded yet
  if (required.length === 0) {
    if (property.propertyType === 'AGRICULTURAL_LAND') {
      return ['SALE_DEED', 'RTC_PAHANI', 'MUTATION_REGISTER', 'ENCUMBRANCE_CERTIFICATE'];
    }
    return ['SALE_DEED', 'KHATA_CERTIFICATE', 'ENCUMBRANCE_CERTIFICATE', 'TAX_RECEIPT'];
  }

  return required;
}

module.exports = {
  getRequiredDocTypes,
};

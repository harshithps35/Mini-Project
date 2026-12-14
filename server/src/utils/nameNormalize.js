function normalizeName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .toLowerCase()
    .replace(/\b(sri|smt|mr|mrs|dr|late|kumari|shri)\b/gi, '')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(name) {
  return normalizeName(name).split(' ').filter(Boolean);
}

function compareOwnerNames(declaredNames = [], documentNames = []) {
  if (!Array.isArray(declaredNames)) {
    declaredNames = [declaredNames].filter(Boolean);
  }
  if (!Array.isArray(documentNames)) {
    documentNames = [documentNames].filter(Boolean);
  }

  if (declaredNames.length === 0 || documentNames.length === 0) {
    return { match: 'MISMATCH', severity: 'HIGH', score: 0 };
  }

  const normDeclared = declaredNames.map(normalizeName);
  const normDocs = documentNames.map(normalizeName);

  let matchCount = 0;
  for (const dec of normDeclared) {
    const decTokens = tokenize(dec);
    for (const doc of normDocs) {
      const docTokens = tokenize(doc);
      // Check token overlap
      const common = decTokens.filter(t => docTokens.includes(t));
      if (common.length >= Math.min(decTokens.length, docTokens.length) && common.length > 0) {
        matchCount++;
        break;
      }
    }
  }

  const ratio = matchCount / declaredNames.length;
  if (ratio === 1) {
    return { match: 'MATCH', severity: null, score: 1.0 };
  } else if (ratio > 0) {
    return { match: 'PARTIAL', severity: 'MEDIUM', score: ratio };
  } else {
    return { match: 'MISMATCH', severity: 'HIGH', score: 0 };
  }
}

module.exports = {
  normalizeName,
  tokenize,
  compareOwnerNames,
};

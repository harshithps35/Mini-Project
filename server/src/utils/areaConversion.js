const SQFT_PER = {
  SQ_FT: 1,
  SQ_M: 10.76391,
  GUNTA: 1089,
  ACRE: 43560,
  CENT: 435.6,
};

function toSqFt(value, unit = 'SQ_FT') {
  const factor = SQFT_PER[unit] || 1;
  return Number(value) * factor;
}

function compareArea(listingSqFt, docValue, docUnit, cfg = { okPct: 3, highPct: 10 }) {
  const docSqFt = toSqFt(docValue, docUnit);
  const diff = Math.abs(docSqFt - Number(listingSqFt)) / Number(listingSqFt) * 100;
  
  if (diff <= cfg.okPct) {
    return { ok: true, diffPct: Number(diff.toFixed(2)) };
  }
  return {
    ok: false,
    severity: diff > cfg.highPct ? 'HIGH' : 'MEDIUM',
    diffPct: Number(diff.toFixed(2)),
    listingSqFt: Number(listingSqFt),
    docSqFt: Number(docSqFt.toFixed(2)),
  };
}

module.exports = {
  SQFT_PER,
  toSqFt,
  compareArea,
};

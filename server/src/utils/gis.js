function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function validateInspectionLocation(inspection, property, cfg = { maxAccuracyM: 30, marginM: 20, capM: 300 }) {
  const acc = Number(inspection.gpsAccuracyM);
  if (!(acc > 0)) {
    return { ok: false, code: 'MISSING_ACCURACY', note: 'GPS accuracy not recorded' };
  }
  if (acc > cfg.maxAccuracyM) {
    return {
      ok: false,
      code: 'ACCURACY_TOO_LOW',
      note: `Accuracy ${acc}m exceeds ${cfg.maxAccuracyM}m — retake outdoors`,
    };
  }

  const areaM2 = Number(property.areaInSqFt) / 10.7639;
  const parcelRadiusM = Math.sqrt(areaM2 / Math.PI);
  const toleranceM = Math.min(parcelRadiusM + acc + cfg.marginM, cfg.capM);
  const distanceM = haversineDistance(
    Number(inspection.gpsLatitude),
    Number(inspection.gpsLongitude),
    Number(property.latitude),
    Number(property.longitude)
  );

  return {
    ok: distanceM <= toleranceM,
    code: distanceM <= toleranceM ? 'OK' : 'TOO_FAR',
    distanceM,
    toleranceM: Math.round(toleranceM),
    gpsAccuracyM: acc,
  };
}

module.exports = {
  haversineDistance,
  validateInspectionLocation,
};

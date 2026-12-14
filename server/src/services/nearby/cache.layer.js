const prisma = require('../../config/database');
const overpassProvider = require('./overpass.provider');

class NearbyCacheLayer {
  async getFacilitiesForProperty(propertyId, radiusM = 3000) {
    const existing = await prisma.nearbyFacility.findMany({
      where: { propertyId },
      orderBy: { distanceM: 'asc' },
    });

    if (existing.length > 0) {
      return existing;
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { latitude: true, longitude: true },
    });

    if (!property || !property.latitude || !property.longitude) {
      return [];
    }

    const facilities = await overpassProvider.getNearbyFacilities(
      property.latitude,
      property.longitude,
      radiusM
    );

    const saved = [];
    for (const f of facilities) {
      const record = await prisma.nearbyFacility.upsert({
        where: {
          propertyId_source_sourceId: {
            propertyId,
            source: f.source,
            sourceId: f.sourceId,
          },
        },
        update: {
          distanceM: f.distanceM,
          lastVerifiedAt: f.lastVerifiedAt,
        },
        create: {
          propertyId,
          category: f.category,
          name: f.name,
          latitude: f.latitude,
          longitude: f.longitude,
          distanceM: f.distanceM,
          radiusM: f.radiusM,
          source: f.source,
          sourceId: f.sourceId,
          lastVerifiedAt: f.lastVerifiedAt,
        },
      });
      saved.push(record);
    }

    return saved.sort((a, b) => a.distanceM - b.distanceM);
  }
}

module.exports = new NearbyCacheLayer();

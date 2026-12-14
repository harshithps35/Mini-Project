class NearbyPlacesInterface {
  async getNearbyFacilities(latitude, longitude, radiusM = 3000) {
    throw new Error('getNearbyFacilities() not implemented');
  }
}

module.exports = NearbyPlacesInterface;

class StorageInterface {
  async put(key, buffer, metadata = {}) {
    throw new Error('put() not implemented');
  }

  async get(key) {
    throw new Error('get() not implemented');
  }

  async getSignedUrl(key, ttlSec = 900) {
    throw new Error('getSignedUrl() not implemented');
  }

  async delete(key) {
    throw new Error('delete() not implemented');
  }
}

module.exports = StorageInterface;

const fs = require('fs');
const path = require('path');
const StorageInterface = require('./storage.interface');

class LocalStorageProvider extends StorageInterface {
  constructor(baseDir = path.join(process.cwd(), 'uploads')) {
    super();
    this.baseDir = baseDir;
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  _getFilePath(key) {
    return path.join(this.baseDir, key);
  }

  async put(key, buffer, metadata = {}) {
    const filePath = this._getFilePath(key);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    await fs.promises.writeFile(filePath, buffer);
    return { key, size: buffer.length, metadata };
  }

  async get(key) {
    const filePath = this._getFilePath(key);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File ${key} not found`);
    }
    return await fs.promises.readFile(filePath);
  }

  async getSignedUrl(key, ttlSec = 900) {
    // For local dev, return local download route path
    return `/api/documents/download/${encodeURIComponent(key)}`;
  }

  async delete(key) {
    const filePath = this._getFilePath(key);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
    return true;
  }
}

module.exports = new LocalStorageProvider();

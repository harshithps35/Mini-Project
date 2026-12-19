const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');
const mockStore = require('./mockStore');
const bcrypt = require('bcryptjs');

const realPrisma = new PrismaClient({
  log: [{ emit: 'event', level: 'error' }],
});

let isDbAvailable = false;

// Check database connectivity
realPrisma.$connect()
  .then(() => {
    isDbAvailable = true;
    logger.info('Connected to PostgreSQL database successfully.');
  })
  .catch((err) => {
    isDbAvailable = false;
    logger.warn('PostgreSQL not detected at localhost:5432. Enabling high-fidelity In-Memory Database Fallback for local demo.');
  });

let mockSeq = 0;

function compareValues(a, b) {
  const va = a instanceof Date ? a.getTime() : a;
  const vb = b instanceof Date ? b.getTime() : b;
  if (va === vb) return 0;
  if (va === undefined || va === null) return -1;
  if (vb === undefined || vb === null) return 1;
  return va < vb ? -1 : 1;
}

function createMockModel(collectionName, defaultIdPrefix = 'item') {
  return {
    async findMany(args = {}) {
      const source = mockStore[collectionName] || [];
      let indexed = source.map((item, idx) => ({ item, idx }));
      if (args.where) {
        indexed = indexed.filter(({ item }) => {
          for (const [k, v] of Object.entries(args.where)) {
            if (v && typeof v === 'object' && v.in) {
              if (!v.in.includes(item[k])) return false;
            } else if (v && typeof v === 'object' && v.notIn) {
              if (v.notIn.includes(item[k])) return false;
            } else if (v && typeof v === 'object' && v.contains) {
              if (!String(item[k] || '').toLowerCase().includes(v.contains.toLowerCase())) return false;
            } else if (v !== undefined && item[k] !== v) {
              return false;
            }
          }
          return true;
        });
      }

      if (args.orderBy) {
        const orders = Array.isArray(args.orderBy) ? args.orderBy : [args.orderBy];
        indexed.sort((a, b) => {
          for (const order of orders) {
            const [field, dir] = Object.entries(order)[0] || [];
            if (!field) continue;
            const cmp = compareValues(a.item[field], b.item[field]);
            if (cmp !== 0) {
              return dir === 'desc' ? -cmp : cmp;
            }
          }
          // Preserve chronological tie-break using array index
          const firstDir = Object.values(orders[0] || {})[0];
          return firstDir === 'desc' ? b.idx - a.idx : a.idx - b.idx;
        });
      }

      let items = indexed.map(({ item }) => item);

      // Populate relations if requested
      if (collectionName === 'properties') {
        items = items.map((p) => ({
          ...p,
          district: mockStore.districts.find((d) => d.id === p.districtId) || { name: 'Bengaluru' },
          taluk: mockStore.taluks.find((t) => t.id === p.talukId) || { name: 'Yelahanka' },
          seller: mockStore.users.find((u) => u.id === p.sellerId) || {},
          trustPassport: mockStore.passports.find((pass) => pass.propertyId === p.id) || null,
          documents: mockStore.documents.filter((d) => d.propertyId === p.id),
          images: p.images || [],
          inspections: mockStore.inspections.filter((i) => i.propertyId === p.id),
          verifications: mockStore.verifications.filter((v) => v.propertyId === p.id),
          riskAssessments: [],
        }));
      }

      if (collectionName === 'passports') {
        items = items.map((pass) => {
          const prop = mockStore.properties.find((p) => p.id === pass.propertyId);
          const dist = prop ? mockStore.districts.find((d) => d.id === prop.districtId) : { name: 'Bengaluru Urban' };
          const taluk = prop ? mockStore.taluks.find((t) => t.id === prop.talukId) : { name: 'Yelahanka' };
          return {
            ...pass,
            property: prop ? {
              ...prop,
              district: dist,
              taluk: taluk,
            } : null,
            versions: pass.versions || [],
            events: pass.events || [],
          };
        });
      }

      if (collectionName === 'auditLogs') {
        items = items.map((entry) => {
          const u = entry.userId ? mockStore.users.find((usr) => usr.id === entry.userId) : null;
          return {
            ...entry,
            user: u ? { fullName: u.fullName, role: u.role } : null,
          };
        });
      }

      if (args.take) {
        items = items.slice(0, args.take);
      }
      return items;
    },

    async findUnique(args = {}) {
      const items = await this.findMany(args);
      return items[0] || null;
    },

    async findFirst(args = {}) {
      const items = await this.findMany(args);
      return items[0] || null;
    },

    async create(args = {}) {
      mockSeq += 1;
      const id = `${defaultIdPrefix}-${Date.now()}-${mockSeq}`;
      const item = { id, createdAt: new Date(), updatedAt: new Date(), ...args.data };
      mockStore[collectionName].push(item);
      return item;
    },

    async update(args = {}) {
      const index = mockStore[collectionName].findIndex((i) => i.id === args.where.id);
      if (index !== -1) {
        mockStore[collectionName][index] = { ...mockStore[collectionName][index], ...args.data };
        return mockStore[collectionName][index];
      }
      return args.data;
    },

    async updateMany(args = {}) {
      let count = 0;
      mockStore[collectionName].forEach((item, idx) => {
        let match = true;
        for (const [k, v] of Object.entries(args.where)) {
          if (item[k] !== v) match = false;
        }
        if (match) {
          mockStore[collectionName][idx] = { ...item, ...args.data };
          count++;
        }
      });
      return { count };
    },

    async upsert(args = {}) {
      const existing = await this.findFirst({ where: args.where });
      if (existing) {
        return await this.update({ where: { id: existing.id }, data: args.update });
      }
      return await this.create({ data: args.create });
    },

    async count(args = {}) {
      const items = await this.findMany(args);
      return items.length;
    },
  };
}

const mockPrisma = {
  user: createMockModel('users', 'user'),
  district: createMockModel('districts', 'dist'),
  taluk: createMockModel('taluks', 'taluk'),
  property: createMockModel('properties', 'prop'),
  trustPassport: createMockModel('passports', 'pass'),
  trustPassportVersion: createMockModel('passports', 'pass-ver'),
  verification: createMockModel('verifications', 'ver'),
  verificationFlag: createMockModel('verificationFlags', 'flag'),
  verificationEvent: createMockModel('passports', 'ev'),
  inspection: createMockModel('inspections', 'insp'),
  inspectionEvidence: createMockModel('inspections', 'evid'),
  supervisorAssignment: createMockModel('inspections', 'assign'),
  document: createMockModel('documents', 'doc'),
  documentVersion: createMockModel('documents', 'doc-ver'),
  documentAbstract: createMockModel('documents', 'abstract'),
  documentRequirementRule: createMockModel('documentRequirementRules', 'rule'),
  spatialRule: createMockModel('adminConfigs', 'spatial'),
  adminConfig: createMockModel('adminConfigs', 'cfg'),
  buyerReport: createMockModel('buyerReports', 'rep'),
  enquiry: createMockModel('enquiries', 'enq'),
  siteVisitRequest: createMockModel('siteVisits', 'visit'),
  nearbyFacility: createMockModel('nearbyFacilities', 'fac'),
  propertyImage: createMockModel('propertyImages', 'img'),
  notification: createMockModel('notifications', 'notif'),
  auditLog: createMockModel('auditLogs', 'audit'),
  refreshToken: createMockModel('refreshTokens', 'token'),
  consentRecord: createMockModel('consentRecords', 'consent'),
  propertyCounter: {
    async upsert() {
      return { next: Math.floor(Math.random() * 900) + 100 };
    },
  },

  async $transaction(fnOrArray) {
    if (typeof fnOrArray === 'function') {
      return await fnOrArray(database);
    }
    return Promise.all(fnOrArray);
  },
};

// Seamless Proxy: uses realPrisma if DB is active, otherwise mockPrisma
const proxyHandler = {
  get(target, prop) {
    if (isDbAvailable && prop in realPrisma) {
      return realPrisma[prop];
    }
    if (prop in mockPrisma) {
      return mockPrisma[prop];
    }
    if (!isDbAvailable && typeof prop === 'string' && !prop.startsWith('$')) {
      // Create a dynamic mock model if not explicitly defined
      mockPrisma[prop] = createMockModel(prop, prop);
      return mockPrisma[prop];
    }
    return realPrisma[prop] || mockPrisma[prop];
  },
};

const database = new Proxy(realPrisma, proxyHandler);

module.exports = database;

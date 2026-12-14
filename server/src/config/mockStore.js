const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Precomputed bcrypt hash for 'Password@123'
const DEMO_PASSWORD_HASH = '$2a$12$eX8UoZ3L0L1j1S5d1K1Z1.7aZ1Y1Z1Y1Z1Y1Z1Y1Z1Y1Z1Y1Z1Y1Z';

class MockStore {
  constructor() {
    this.districts = [
      { id: 1, name: 'Bengaluru Urban', code: 'BLR-U', lgdCode: 554 },
      { id: 2, name: 'Bengaluru Rural', code: 'BLR-R', lgdCode: 553 },
      { id: 3, name: 'Mysuru', code: 'MYS', lgdCode: 577 },
      { id: 4, name: 'Mandya', code: 'MAN', lgdCode: 576 },
      { id: 5, name: 'Dakshina Kannada', code: 'DK', lgdCode: 561 },
      { id: 6, name: 'Belagavi', code: 'BEL', lgdCode: 552 },
      { id: 7, name: 'Dharwad', code: 'DWD', lgdCode: 563 },
      { id: 8, name: 'Tumakuru', code: 'TUM', lgdCode: 583 },
    ];

    this.taluks = [
      { id: 1, name: 'Yelahanka', districtId: 1, lgdCode: 5001 },
      { id: 2, name: 'Bengaluru North', districtId: 1, lgdCode: 5002 },
      { id: 3, name: 'Bengaluru South', districtId: 1, lgdCode: 5003 },
      { id: 4, name: 'Anekal', districtId: 1, lgdCode: 5004 },
      { id: 5, name: 'Devanahalli', districtId: 2, lgdCode: 5005 },
      { id: 6, name: 'Mysuru', districtId: 3, lgdCode: 5006 },
      { id: 7, name: 'Srirangapatna', districtId: 4, lgdCode: 5007 },
    ];

    this.users = [
      {
        id: 'user-admin',
        email: 'admin@landtrust.kar.gov.in',
        phone: '+919800000001',
        fullName: 'System Administrator',
        role: 'ADMIN',
        kycStatus: 'VERIFIED',
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: 'user-senior',
        email: 'senior.supervisor@landtrust.kar.gov.in',
        phone: '+919800000002',
        fullName: 'Dr. Srinivas Murthy (Senior Officer)',
        role: 'SENIOR_SUPERVISOR',
        kycStatus: 'VERIFIED',
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: 'user-supervisor',
        email: 'supervisor@landtrust.kar.gov.in',
        phone: '+919800000003',
        fullName: 'Kavitha Gowda (Field Supervisor)',
        role: 'SUPERVISOR',
        kycStatus: 'VERIFIED',
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: 'user-seller',
        email: 'seller.ramesh@example.com',
        phone: '+919800000004',
        fullName: 'Ramesh K (Landowner)',
        role: 'SELLER',
        kycStatus: 'VERIFIED',
        kycVerifiedName: 'Ramesh K',
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: 'user-buyer',
        email: 'buyer.anand@example.com',
        phone: '+919800000005',
        fullName: 'Anand Kumar (Buyer)',
        role: 'BUYER',
        kycStatus: 'VERIFIED',
        isActive: true,
        createdAt: new Date(),
      },
    ];

    this.refreshTokens = [];
    this.consentRecords = [];

    this.properties = [
      {
        id: 'prop-1',
        propertyCode: 'KA-BLR-2026-00001',
        sellerId: 'user-seller',
        title: '1,200 sq.ft DC Converted Residential Plot in Yelahanka',
        description: 'Prime East-facing residential site situated in an approved layout with 30ft wide tar road and drainage.',
        propertyType: 'RESIDENTIAL_PLOT',
        listingPrice: '6500000',
        areaEntered: '1200',
        areaUnit: 'SQ_FT',
        areaInSqFt: '1200',
        roadWidthFt: '30',
        facing: 'EAST',
        dimensions: '30x40',
        districtId: 1,
        talukId: 1,
        village: 'Kogilu / Yelahanka',
        address: 'Site #42, Kogilu Main Road, Yelahanka, Bengaluru',
        pincode: '560064',
        latitude: '13.1007',
        longitude: '77.5963',
        surveyNumber: '45/2A',
        khataNumber: '102/45',
        khataType: 'A_KHATA',
        pid: '001-W0123-42',
        layoutName: 'Green Meadows Layout',
        siteNumber: '42',
        urbanLocalBody: 'BBMP Yelahanka Zone',
        registeredOwnerNames: ['Ramesh K'],
        sellerRelationship: 'OWNER',
        isConverted: true,
        status: 'VERIFIED',
        riskLevel: 'LOW',
        currentCycle: 2,
        inspectionRequired: true,
        hasOpenReport: false,
        verifiedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        jurisdiction: 'BBMP_URBAN',
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        images: [
          {
            id: 'img-1',
            propertyId: 'prop-1',
            imageUrl: '/images/residential_plot.jpg',
            isPrimary: true,
          },
        ],
      },
      {
        id: 'prop-2',
        propertyCode: 'KA-BLR-2026-00002',
        sellerId: 'user-seller',
        title: '2,400 sq.ft BDA Layout Corner Plot near Airport Road',
        description: 'Corner 40x60 site with 40ft road frontage in approved BDA peripheral scheme.',
        propertyType: 'LAYOUT_SITE',
        listingPrice: '14500000',
        areaEntered: '2400',
        areaUnit: 'SQ_FT',
        areaInSqFt: '2400',
        roadWidthFt: '40',
        facing: 'NORTH-EAST',
        dimensions: '40x60',
        districtId: 2,
        talukId: 5,
        village: 'Devanahalli',
        address: 'Plot #118, Phase 2, Devanhalli Aerospace Park',
        pincode: '562110',
        latitude: '13.2450',
        longitude: '77.7120',
        surveyNumber: '88/1',
        khataNumber: '55',
        khataType: 'A_KHATA',
        registeredOwnerNames: ['Ramesh K', 'Lakshmi R'],
        sellerRelationship: 'CO_OWNER',
        isConverted: true,
        status: 'UNDER_REVIEW',
        riskLevel: 'HIGH',
        currentCycle: 1,
        inspectionRequired: true,
        hasOpenReport: false,
        jurisdiction: 'BMRDA_PERI_URBAN',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        images: [
          {
            id: 'img-2',
            propertyId: 'prop-2',
            imageUrl: '/images/commercial_plot.jpg',
            isPrimary: true,
          },
        ],
      },
      {
        id: 'prop-3',
        propertyCode: 'KA-MAN-2026-00001',
        sellerId: 'user-seller',
        title: '2 Acres Fertile Agricultural Land with Canal Water',
        description: 'Rich agricultural land with clear single-owner RTC Pahani columns and active irrigation canal.',
        propertyType: 'AGRICULTURAL_LAND',
        listingPrice: '4800000',
        areaEntered: '2',
        areaUnit: 'ACRE',
        areaInSqFt: '87120',
        facing: 'NORTH',
        districtId: 4,
        talukId: 7,
        village: 'Srirangapatna',
        address: 'Survey 14/3, Near Cauvery Canal, Srirangapatna',
        pincode: '571438',
        latitude: '12.4230',
        longitude: '76.6940',
        surveyNumber: '14/3',
        registeredOwnerNames: ['Ramesh K'],
        sellerRelationship: 'OWNER',
        isConverted: false,
        status: 'VERIFIED',
        riskLevel: 'LOW',
        currentCycle: 1,
        inspectionRequired: true,
        hasOpenReport: false,
        verifiedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        jurisdiction: 'GRAM_PANCHAYAT_RURAL',
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
        images: [
          {
            id: 'img-3',
            propertyId: 'prop-3',
            imageUrl: '/images/agricultural_land.jpg',
            isPrimary: true,
          },
        ],
      },
    ];

    this.passports = [
      {
        id: 'pass-1',
        propertyId: 'prop-1',
        currentVersion: 2,
        status: 'PHYSICALLY_VERIFIED',
        qrToken: 'demo-qr-token-prop-1-karnataka',
        versions: [
          {
            id: 'pass-ver-1',
            passportId: 'pass-1',
            version: 2,
            reason: 'Supervisor physical on-site inspection approval',
            status: 'PHYSICALLY_VERIFIED',
            coverage: {
              sellerIdentityChecked: true,
              requiredDocumentsReviewed: true,
              documentFieldsCrossChecked: true,
              locationPinChecked: true,
              sitePhysicallyInspected: true,
            },
            freshnessBreakdown: {
              legalDocuments: 'CURRENT',
              physicalInspection: 'CURRENT',
              nearbyFacilities: 'CURRENT',
            },
            notCovered: [
              'Legal title or the full chain of ownership',
              'Court litigation or pending-case search',
              'Boundary survey by a licensed surveyor',
              'Encumbrances after the submitted EC date',
              'Tax or dues accrued after submitted receipts',
              'Future acquisition, land-use or zoning changes',
            ],
            counts: {
              documentsSubmitted: 4,
              documentsReviewed: 4,
              flagsRaised: 1,
              flagsResolved: 1,
              inspectionsCompleted: 1,
            },
            verifiedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            expiresAt: new Date(Date.now() + 360 * 24 * 60 * 60 * 1000),
            supersededAt: null,
            createdAt: new Date(),
          },
        ],
        events: [
          {
            id: 'ev-1',
            passportId: 'pass-1',
            eventType: 'SUBMITTED',
            description: 'Property submitted by seller for verification',
            actorRole: 'SELLER',
            version: 1,
            createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          },
          {
            id: 'ev-2',
            passportId: 'pass-1',
            eventType: 'DOCUMENT_REVIEW',
            description: 'Automated screening passed; Sale deed & EC reviewed',
            actorRole: 'SUPERVISOR',
            version: 1,
            createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
          },
          {
            id: 'ev-3',
            passportId: 'pass-1',
            eventType: 'PHYSICAL_INSPECTION_APPROVED',
            description: 'Field inspection completed: GPS location confirmed and boundary stones verified',
            actorRole: 'SUPERVISOR',
            version: 2,
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          },
          {
            id: 'ev-4',
            passportId: 'pass-1',
            eventType: 'PASSPORT_ISSUED',
            description: 'Land Trust Passport issued (Physically Verified)',
            actorRole: 'SUPERVISOR',
            version: 2,
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          },
        ],
      },
    ];

    this.inspections = [
      {
        id: 'insp-1',
        propertyId: 'prop-1',
        supervisorId: 'user-supervisor',
        passportVersion: 2,
        scheduledDate: new Date(),
        status: 'COMPLETED',
        recommendation: 'APPROVE',
        gpsLatitude: 13.1007,
        gpsLongitude: 77.5963,
        gpsAccuracyM: 4.5,
        observations: 'All 4 boundary stones intact. 30ft road tarred with drainage and BESCOM electric poles in place.',
        visitedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        evidence: [],
      },
    ];

    this.documents = [
      {
        id: 'doc-1',
        propertyId: 'prop-1',
        docType: 'SALE_DEED',
        currentVersion: 1,
        isActive: true,
        versions: [
          {
            id: 'doc-ver-1',
            documentId: 'doc-1',
            version: 1,
            fileName: 'Sale_Deed_Kogilu_42.pdf',
            fileUrl: 'mock/Sale_Deed_Kogilu_42.pdf',
            abstract: {
              fields: {
                area: { value: 1200, unit: 'SQ_FT', source: 'manual' },
                surveyNumber: { value: '45/2A', source: 'manual' },
                ownerNames: { value: ['Ramesh K'], source: 'manual' },
                date: { value: '2022-03-14', source: 'manual' },
              },
            },
          },
        ],
      },
      {
        id: 'doc-2',
        propertyId: 'prop-1',
        docType: 'KHATA_CERTIFICATE',
        currentVersion: 1,
        isActive: true,
        versions: [
          {
            id: 'doc-ver-2',
            documentId: 'doc-2',
            version: 1,
            fileName: 'BBMP_A_Khata_Extract.pdf',
            fileUrl: 'mock/BBMP_A_Khata_Extract.pdf',
            abstract: {
              fields: {
                area: { value: 1200, unit: 'SQ_FT', source: 'manual' },
                khataNumber: { value: '102/45', source: 'manual' },
                ownerNames: { value: ['Ramesh K'], source: 'manual' },
              },
            },
          },
        ],
      },
    ];

    this.verifications = [];
    this.verificationFlags = [];
    this.buyerReports = [];
    this.enquiries = [];
    this.siteVisits = [];
    this.notifications = [];
    this.auditLogs = [];
    this.nearbyFacilities = [
      {
        id: 'fac-1',
        propertyId: 'prop-1',
        category: 'HOSPITAL',
        name: 'Columbia Asia Hospital / Manipal',
        latitude: '13.1097',
        longitude: '77.6043',
        distanceM: 1400,
        radiusM: 3000,
        source: 'osm',
        sourceId: 'osm-1',
        lastVerifiedAt: new Date(),
      },
      {
        id: 'fac-2',
        propertyId: 'prop-1',
        category: 'SCHOOL',
        name: 'Vidyashilp Academy',
        latitude: '13.0947',
        longitude: '77.6013',
        distanceM: 1100,
        radiusM: 3000,
        source: 'osm',
        sourceId: 'osm-2',
        lastVerifiedAt: new Date(),
      },
      {
        id: 'fac-3',
        propertyId: 'prop-1',
        category: 'SUPERMARKET',
        name: 'APMC Market & Supermarket',
        latitude: '13.1047',
        longitude: '77.5903',
        distanceM: 800,
        radiusM: 3000,
        source: 'osm',
        sourceId: 'osm-3',
        lastVerifiedAt: new Date(),
      },
    ];
    this.propertyImages = [
      {
        id: 'img-1',
        propertyId: 'prop-1',
        imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        isPrimary: true,
      },
      {
        id: 'img-2',
        propertyId: 'prop-2',
        imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
        isPrimary: true,
      },
      {
        id: 'img-3',
        propertyId: 'prop-3',
        imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        isPrimary: true,
      },
    ];

    this.adminConfigs = [
      { key: 'VALIDITY_MONTHS', value: '12', description: 'Validity duration of Trust Passport in months' },
      { key: 'HIGH_VALUE_THRESHOLD', value: '10000000', description: 'Listing price threshold (INR) triggering mandatory inspection' },
      { key: 'GPS_MAX_ACCURACY_M', value: '30', description: 'Maximum acceptable GPS accuracy margin in meters' },
      { key: 'RANDOM_AUDIT_PERCENT', value: '5', description: 'Percentage of properties sampled for deterministic random audit' },
    ];

    this.documentRequirementRules = [
      { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'SALE_DEED', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'KHATA_CERTIFICATE', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'ENCUMBRANCE_CERTIFICATE', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'TAX_RECEIPT', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'SALE_DEED', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'RTC_PAHANI', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'MUTATION_REGISTER', requirement: 'REQUIRED', isActive: true },
      { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'ENCUMBRANCE_CERTIFICATE', requirement: 'REQUIRED', isActive: true },
    ];
  }
}

module.exports = new MockStore();

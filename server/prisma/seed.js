const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Karnataka Land Marketplace Database...');

  // 1. Seed Districts and Taluks (Karnataka LGD data)
  const districtsData = [
    {
      name: 'Bengaluru Urban',
      code: 'BLR-U',
      lgdCode: 554,
      taluks: ['Bengaluru North', 'Bengaluru South', 'Bengaluru East', 'Anekal', 'Yelahanka']
    },
    {
      name: 'Bengaluru Rural',
      code: 'BLR-R',
      lgdCode: 553,
      taluks: ['Devanahalli', 'Doddaballapura', 'Hosakote', 'Nelamangala']
    },
    {
      name: 'Ramanagara',
      code: 'RAM',
      lgdCode: 580,
      taluks: ['Channapatna', 'Kanakapura', 'Magadi', 'Ramanagara']
    },
    {
      name: 'Mysuru',
      code: 'MYS',
      lgdCode: 577,
      taluks: ['Mysuru', 'Hunsur', 'Nanjangud', 'Piriyapatna', 'T. Narasipura', 'H.D. Kote', 'Saligrama', 'Saragur']
    },
    {
      name: 'Tumakuru',
      code: 'TUM',
      lgdCode: 583,
      taluks: ['Tumakuru', 'Gubbi', 'Kunigal', 'Madhugiri', 'Pavagada', 'Sira', 'Tiptur', 'Chikkanayakanahalli', 'Turuvekere', 'Koratagere']
    },
    {
      name: 'Dharwad',
      code: 'DWD',
      lgdCode: 563,
      taluks: ['Dharwad', 'Hubballi Urban', 'Hubballi Rural', 'Kundgol', 'Navalgund', 'Kalghatgi', 'Alnavar']
    },
    {
      name: 'Dakshina Kannada',
      code: 'DK',
      lgdCode: 561,
      taluks: ['Mangaluru', 'Bantwal', 'Belthangady', 'Puttur', 'Sullia', 'Moodabidri', 'Kadaba']
    },
    {
      name: 'Belagavi',
      code: 'BEL',
      lgdCode: 552,
      taluks: ['Belagavi', 'Athani', 'Bailhongal', 'Chikkodi', 'Gokak', 'Hukkeri', 'Khanapur', 'Raibag', 'Ramdurg', 'Savadatti']
    },
    {
      name: 'Kalaburagi',
      code: 'KLB',
      lgdCode: 566,
      taluks: ['Kalaburagi', 'Afzalpur', 'Aland', 'Chincholi', 'Chittapur', 'Jevargi', 'Sedam']
    },
    {
      name: 'Ballari',
      code: 'BAL',
      lgdCode: 551,
      taluks: ['Ballari', 'Siruguppa', 'Kampli', 'Kurugodu', 'Sandur']
    },
    {
      name: 'Shivamogga',
      code: 'SHI',
      lgdCode: 582,
      taluks: ['Shivamogga', 'Bhadravathi', 'Hosanagara', 'Sagara', 'Shikaripura', 'Soraba', 'Thirthahalli']
    },
    {
      name: 'Udupi',
      code: 'UDP',
      lgdCode: 584,
      taluks: ['Udupi', 'Kundapura', 'Karkala', 'Byndoor', 'Brahmavara', 'Kapu', 'Hebri']
    },
    {
      name: 'Chikkamagaluru',
      code: 'CKM',
      lgdCode: 558,
      taluks: ['Chikkamagaluru', 'Kadur', 'Koppa', 'Mudigere', 'Narasimharajapura', 'Sringeri', 'Tarikere', 'Ajjampura']
    },
    {
      name: 'Hassan',
      code: 'HAS',
      lgdCode: 564,
      taluks: ['Hassan', 'Alur', 'Arkalgud', 'Arsikere', 'Belur', 'Channarayapatna', 'Holenarasipura', 'Sakleshpur']
    },
    {
      name: 'Mandya',
      code: 'MAN',
      lgdCode: 576,
      taluks: ['Mandya', 'Maddur', 'Malavalli', 'Nagamangala', 'Pandavapura', 'Krishnarajpet', 'Srirangapatna']
    },
    {
      name: 'Kolar',
      code: 'KOL',
      lgdCode: 572,
      taluks: ['Kolar', 'Bangarapet', 'Malur', 'Mulbagal', 'Srinivaspur']
    },
    {
      name: 'Chikkaballapura',
      code: 'CBP',
      lgdCode: 557,
      taluks: ['Chikkaballapura', 'Bagepalli', 'Chintamani', 'Gauribidanur', 'Gudibanda', 'Sidlaghatta']
    },
    {
      name: 'Uttara Kannada',
      code: 'UK',
      lgdCode: 585,
      taluks: ['Karwar', 'Ankola', 'Bhatkal', 'Haliyal', 'Honnavar', 'Joida', 'Kumta', 'Mundgod', 'Siddapur', 'Sirsi', 'Yellapur']
    },
    {
      name: 'Vijayapura',
      code: 'VIJ',
      lgdCode: 555,
      taluks: ['Vijayapura', 'Basavana Bagewadi', 'Indi', 'Muddebihal', 'Sindagi', 'Talikoti', 'Babaleshwar']
    },
    {
      name: 'Bagalkote',
      code: 'BGK',
      lgdCode: 550,
      taluks: ['Bagalkote', 'Badami', 'Bilagi', 'Hungund', 'Jamkhandi', 'Mudhol', 'Ilkal', 'Guledgudda']
    },
    {
      name: 'Gadag',
      code: 'GAD',
      lgdCode: 565,
      taluks: ['Gadag', 'Nargund', 'Ron', 'Shirhatti', 'Mundargi', 'Gajendragad']
    },
    {
      name: 'Haveri',
      code: 'HAV',
      lgdCode: 567,
      taluks: ['Haveri', 'Byadgi', 'Hangal', 'Hirekerur', 'Ranebennur', 'Shiggaon', 'Savanur']
    },
    {
      name: 'Koppal',
      code: 'KOP',
      lgdCode: 573,
      taluks: ['Koppal', 'Gangavathi', 'Kushtagi', 'Yelburga', 'Karatagi', 'Kukanur']
    },
    {
      name: 'Raichur',
      code: 'RAI',
      lgdCode: 579,
      taluks: ['Raichur', 'Devadurga', 'Lingsugur', 'Manvi', 'Sindhanur', 'Maski', 'Sirwar']
    },
    {
      name: 'Yadgir',
      code: 'YAD',
      lgdCode: 586,
      taluks: ['Yadgir', 'Shahapur', 'Shorapur', 'Gurmitkal', 'Hunsagi', 'Vadagera']
    },
    {
      name: 'Bidar',
      code: 'BID',
      lgdCode: 556,
      taluks: ['Bidar', 'Basavakalyan', 'Bhalki', 'Homnabad', 'Aurad', 'Kamalnagar', 'Hulsoor']
    },
    {
      name: 'Chitradurga',
      code: 'CTA',
      lgdCode: 559,
      taluks: ['Chitradurga', 'Challakere', 'Hiriyur', 'Holalkere', 'Hosadurga', 'Molakalmuru']
    },
    {
      name: 'Davanagere',
      code: 'DVG',
      lgdCode: 562,
      taluks: ['Davanagere', 'Harihara', 'Honnali', 'Channagiri', 'Jagalur', 'Nyamathi']
    },
    {
      name: 'Chamarajanagara',
      code: 'CRN',
      lgdCode: 560,
      taluks: ['Chamarajanagara', 'Gundlupet', 'Kollegal', 'Yelandur', 'Hanur']
    },
    {
      name: 'Kodagu',
      code: 'KOD',
      lgdCode: 571,
      taluks: ['Madikeri', 'Somwarpet', 'Virajpet', 'Kushalnagar', 'Ponnampet']
    },
    {
      name: 'Vijayanagara',
      code: 'VJR',
      lgdCode: 737,
      taluks: ['Hosapete', 'Hagaribommanahalli', 'Harapanahalli', 'Hoovina Hadagali', 'Kotturu', 'Kudligi']
    }
  ];

  let talukLgdCounter = 5000;
  for (const d of districtsData) {
    const district = await prisma.district.upsert({
      where: { code: d.code },
      update: { name: d.name, lgdCode: d.lgdCode },
      create: { name: d.name, code: d.code, lgdCode: d.lgdCode }
    });

    for (const talukName of d.taluks) {
      talukLgdCounter++;
      await prisma.taluk.upsert({
        where: { name_districtId: { name: talukName, districtId: district.id } },
        update: { lgdCode: talukLgdCounter },
        create: { name: talukName, lgdCode: talukLgdCounter, districtId: district.id }
      });
    }
  }
  console.log(`Seeded ${districtsData.length} districts and taluks.`);

  // 2. Seed DocumentRequirementRule Matrix
  const ruleMatrix = [
    // Residential Plot / Layout Site - BBMP / BDA Urban
    { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'SALE_DEED', requirement: 'REQUIRED', description: 'Registered Title Deed' },
    { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'KHATA_CERTIFICATE', requirement: 'REQUIRED', description: 'BBMP A/B Khata certificate' },
    { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'ENCUMBRANCE_CERTIFICATE', requirement: 'REQUIRED', description: '15+ years EC from Sub-Registrar' },
    { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'TAX_RECEIPT', requirement: 'REQUIRED', description: 'Latest Property Tax paid receipt' },
    { propertyType: 'RESIDENTIAL_PLOT', jurisdiction: 'BBMP_URBAN', docType: 'LAYOUT_APPROVAL', requirement: 'CONDITIONAL', conditionRule: "propertyType == 'LAYOUT_SITE'", description: 'BDA / BMRDA Sanctioned Layout Plan' },

    // Agricultural Land - Gram Panchayat Rural
    { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'SALE_DEED', requirement: 'REQUIRED', description: 'Registered Title or Mother Deed' },
    { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'RTC_PAHANI', requirement: 'REQUIRED', description: 'Current year RTC Form 16 columns' },
    { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'MUTATION_REGISTER', requirement: 'REQUIRED', description: 'Mutation Register Form 21' },
    { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'ENCUMBRANCE_CERTIFICATE', requirement: 'REQUIRED', description: 'Form 15/16 EC for 15+ years' },
    { propertyType: 'AGRICULTURAL_LAND', jurisdiction: 'GRAM_PANCHAYAT_RURAL', docType: 'SURVEY_SKETCH', requirement: 'REQUIRED', description: 'Tippani / Form 11E / Akarband' },

    // Converted Land - Peri-Urban / Rural
    { propertyType: 'CONVERTED_LAND', jurisdiction: 'BMRDA_PERI_URBAN', docType: 'SALE_DEED', requirement: 'REQUIRED', description: 'Registered Sale Deed' },
    { propertyType: 'CONVERTED_LAND', jurisdiction: 'BMRDA_PERI_URBAN', docType: 'CONVERSION_ORDER', requirement: 'REQUIRED', description: 'DC Official Conversion Order Section 95 KLR Act' },
    { propertyType: 'CONVERTED_LAND', jurisdiction: 'BMRDA_PERI_URBAN', docType: 'ENCUMBRANCE_CERTIFICATE', requirement: 'REQUIRED', description: 'Form 15 EC' },
    { propertyType: 'CONVERTED_LAND', jurisdiction: 'BMRDA_PERI_URBAN', docType: 'TAX_RECEIPT', requirement: 'REQUIRED', description: 'Conversion tax receipt' }
  ];

  for (const r of ruleMatrix) {
    await prisma.documentRequirementRule.upsert({
      where: {
        propertyType_jurisdiction_docType: {
          propertyType: r.propertyType,
          jurisdiction: r.jurisdiction,
          docType: r.docType
        }
      },
      update: { requirement: r.requirement, description: r.description },
      create: {
        propertyType: r.propertyType,
        jurisdiction: r.jurisdiction,
        docType: r.docType,
        requirement: r.requirement,
        conditionRule: r.conditionRule,
        description: r.description,
        ruleSource: 'Karnataka Land Revenue Act & ULB By-laws',
        ruleVersion: '2024-v1',
        legalReviewStatus: 'REVIEWED_CURRENT'
      }
    });
  }
  console.log('Seeded Document Requirement Rules.');

  // 3. Seed Spatial Rules (buffers & minimum widths)
  const spatialRules = [
    {
      ruleCode: 'LAKE_BUFFER_MAJOR',
      description: 'Major lake buffer zone setback',
      valueNumeric: 75.0,
      valueUnit: 'm',
      ruleSource: 'NGT Order OA 125/2016'
    },
    {
      ruleCode: 'LAKE_BUFFER_MINOR',
      description: 'Minor lake/waterbody buffer zone setback',
      valueNumeric: 50.0,
      valueUnit: 'm',
      ruleSource: 'NGT Order OA 125/2016'
    },
    {
      ruleCode: 'RAJAKALUVE_PRIMARY',
      description: 'Primary stormwater drain (Rajakaluve) setback',
      valueNumeric: 50.0,
      valueUnit: 'm',
      ruleSource: 'BBMP SWD Master Plan'
    },
    {
      ruleCode: 'RAJAKALUVE_SECONDARY',
      description: 'Secondary stormwater drain setback',
      valueNumeric: 25.0,
      valueUnit: 'm',
      ruleSource: 'BBMP SWD Master Plan'
    },
    {
      ruleCode: 'MIN_ROAD_WIDTH_RESIDENTIAL',
      description: 'Minimum road width for approved residential layout',
      valueNumeric: 30.0,
      valueUnit: 'ft',
      ruleSource: 'BDA Layout Regulations 2021'
    }
  ];

  for (const sr of spatialRules) {
    await prisma.spatialRule.upsert({
      where: { ruleCode: sr.ruleCode },
      update: { valueNumeric: sr.valueNumeric, valueUnit: sr.valueUnit },
      create: {
        ruleCode: sr.ruleCode,
        description: sr.description,
        valueNumeric: sr.valueNumeric,
        valueUnit: sr.valueUnit,
        ruleSource: sr.ruleSource,
        legalReviewStatus: 'PENDING_REVIEW'
      }
    });
  }
  console.log('Seeded Spatial Rules.');

  // 4. Seed Admin Config
  const configs = [
    { key: 'VALIDITY_MONTHS', value: '12', description: 'Default validity period of Trust Passport in months' },
    { key: 'HIGH_VALUE_THRESHOLD', value: '10000000', description: 'Listing price threshold (INR) triggering mandatory inspection' },
    { key: 'GPS_MAX_ACCURACY_M', value: '30', description: 'Maximum acceptable GPS accuracy margin in meters' },
    { key: 'RANDOM_AUDIT_PERCENT', value: '5', description: 'Percentage of properties sampled for deterministic random audit inspection' },
    { key: 'DOC_CURRENT_DAYS', value: '90', description: 'Days before document freshness turns AGING' },
    { key: 'DOC_AGING_DAYS', value: '180', description: 'Days before document freshness turns RE_VERIFICATION_DUE' },
    { key: 'INSP_CURRENT_DAYS', value: '180', description: 'Days before physical inspection freshness turns AGING' },
    { key: 'INSP_AGING_DAYS', value: '365', description: 'Days before physical inspection freshness turns RE_VERIFICATION_DUE' }
  ];

  for (const c of configs) {
    await prisma.adminConfig.upsert({
      where: { key: c.key },
      update: { value: c.value, description: c.description },
      create: c
    });
  }
  console.log('Seeded Admin Configs.');

  // 5. Seed Users for Immediate Demo and Testing
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash('Password@123', salt);

  const demoUsers = [
    {
      email: 'admin@landtrust.kar.gov.in',
      phone: '+919800000001',
      fullName: 'System Administrator',
      role: 'ADMIN',
      kycStatus: 'VERIFIED'
    },
    {
      email: 'senior.supervisor@landtrust.kar.gov.in',
      phone: '+919800000002',
      fullName: 'Dr. Srinivas Murthy (Senior Officer)',
      role: 'SENIOR_SUPERVISOR',
      kycStatus: 'VERIFIED'
    },
    {
      email: 'supervisor@landtrust.kar.gov.in',
      phone: '+919800000003',
      fullName: 'Kavitha Gowda (Field Supervisor)',
      role: 'SUPERVISOR',
      kycStatus: 'VERIFIED'
    },
    {
      email: 'seller.ramesh@example.com',
      phone: '+919800000004',
      fullName: 'Ramesh K (Landowner)',
      role: 'SELLER',
      kycStatus: 'VERIFIED',
      kycVerifiedName: 'Ramesh K'
    },
    {
      email: 'buyer.anand@example.com',
      phone: '+919800000005',
      fullName: 'Anand Kumar (Buyer)',
      role: 'BUYER',
      kycStatus: 'VERIFIED'
    }
  ];

  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { role: u.role, kycStatus: u.kycStatus, fullName: u.fullName },
      create: {
        email: u.email,
        phone: u.phone,
        passwordHash,
        fullName: u.fullName,
        role: u.role,
        kycStatus: u.kycStatus,
        kycVerifiedName: u.kycVerifiedName,
        kycVerifiedAt: new Date()
      }
    });
  }
  console.log('Seeded Demo Users (Admin, Senior Supervisor, Supervisor, Seller, Buyer). Password: Password@123');

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

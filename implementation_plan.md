# 🏗️ Karnataka Trusted Land Marketplace — Implementation Plan

> **Project Goal:** Build a verified digital property marketplace for Karnataka that combines seller evidence upload, AI-assisted document verification, physical site inspection, GIS intelligence, and a transparent buyer experience — culminating in a **Land Trust Passport** for every property.

> [!IMPORTANT]
> **Scope & Legal Disclaimer:** This platform does not itself guarantee legal title or replace government/legal registration processes. It provides an evidence-based verification workflow and transparent property information to help buyers make informed decisions. All legal ownership transfer, registration, and compliance remain subject to applicable Karnataka/Indian law.
>
> **Legal review required before launch:** wording such as "Verified", "Physically Verified", and the "Not covered" list in the Trust Passport should be reviewed by a lawyer. KYC method and DPDP Act compliance items need counsel sign-off on specifics.

---

## 📋 Table of Contents

1. [Project Overview & Core Innovation](#1-project-overview--core-innovation)
2. [Technology Stack](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [Database Schema Design](#4-database-schema-design)
5. [Phase 1 — Foundation (Weeks 1–2)](#5-phase-1--foundation-weeks-12)
6. [Phase 2 — Verification (Weeks 3–4)](#6-phase-2--verification-weeks-34)
7. [Phase 3 — Buyer (Weeks 5–6)](#7-phase-3--buyer-weeks-56)
8. [Phase 4 — Intelligence (Weeks 7–9)](#8-phase-4--intelligence-weeks-79)
9. [Phase 5 — Hardening (Weeks 10–11)](#9-phase-5--hardening-weeks-1011)
10. [Phase 6 — Demo & Deployment (Weeks 12–13)](#10-phase-6--demo--deployment-weeks-1213)
11. [Phase 7 — Advanced (Post-MVP)](#11-phase-7--advanced-post-mvp)
12. [API Design](#12-api-design)
13. [Frontend Pages & Components](#13-frontend-pages--components)
14. [Verification State Machine](#14-verification-state-machine)
15. [Risk Assessment Engine](#15-risk-assessment-engine)
16. [AI-Assisted Verification & Fraud Detection Pipeline](#16-ai-assisted-verification--fraud-detection-pipeline)
17. [GIS & Nearby Facilities Engine](#17-gis--nearby-facilities-engine)
18. [Physical Site Inspection Workflow](#18-physical-site-inspection-workflow)
19. [Offline Inspection Architecture](#19-offline-inspection-architecture)
20. [Land Trust Passport](#20-land-trust-passport)
21. [Security, Authorization & Privacy](#21-security-authorization--privacy)
22. [Karnataka Data Strategy](#22-karnataka-data-strategy)
23. [Deployment Architecture](#23-deployment-architecture)
24. [Testing Strategy](#24-testing-strategy)
25. [End-to-End Demo Scenarios](#25-end-to-end-demo-scenarios)
26. [Task Breakdown & Sprint Plan](#26-task-breakdown--sprint-plan)
27. [Feature Prioritization Tiers](#27-feature-prioritization-tiers)
28. [Measurable Success Metrics (KPIs)](#28-measurable-success-metrics-kpis)
29. [Operating Model](#29-operating-model)

---

## 1. Project Overview & Core Innovation

### Problem
Property marketplaces make discovery easy, but buyers still struggle to verify whether listing information is **consistent, genuine, and current**. Documents, survey details, location, boundaries, and physical conditions require separate, manual checks. Buyers also lack practical **location intelligence** (hospitals, schools, markets, transport).

### Solution — "Trust Before Transaction"
| Pillar | Description |
|--------|-------------|
| **Physical + Digital** | Combines documents, GIS, automated checks, and on-ground inspection |
| **Continuous Trust** | Verification ages, triggers re-verification, and changes status — tracked via versioned passport snapshots |
| **Location Intelligence** | Shows what living near the plot looks like via nearby facilities |
| **Auditable** | Every action is traceable from day 1 — append-only, hash-chained audit log |
| **Automated Checks, Human Decisions** | Automated tools extract, compare, and flag — supervisors investigate and decide |

### Three Portals
```
SELLER PORTAL              SUPERVISOR PORTAL              BUYER PORTAL
─────────────              ─────────────────              ────────────
Register / KYC             Verification queue (risk-sorted) Search / filter
Add plot                   Document review + abstract entry  Map & satellite
Upload evidence            Risk assessment                   Trust Passport (coverage)
Track verification         Physical inspection               Nearby facilities
Respond to enquiries       Decision + audit                  Site visit request
Respond to reports         Report investigation              Report property issue
Verification history       Escalation (SENIOR_SUPERVISOR)
Withdraw listing
```

### 🚫 Strict Architectural Boundaries — What We Deliberately Do NOT Build (Anti-Bloat)

To maintain high technical depth, execution speed, and practical feasibility, the following speculative abstractions are explicitly out of scope:
- ❌ **No Blockchain / Distributed Ledgers:** Immutability is solved with an append-only, SHA-256 hash-chained PostgreSQL audit trail.
- ❌ **No Cryptocurrencies / Smart Contracts:** Escrow, legal title, and transfers remain governed by Indian registration law and standard banking.
- ❌ **No Metaverse / Virtual Reality Land Tours:** High-resolution GPS-validated photography and map satellite layers solve verification effectively.
- ❌ **No Omni-AI Chatbots replacing workflows:** LLMs/OCR are scoped strictly to structured document extraction and consistency assistance.
- ❌ **No Custom Payment Gateways / Escrow Engines in MVP:** Commercial transactions and offer negotiations are Phase 7 post-MVP enhancements.
- ❌ **No Biometric / Facial Recognition:** Identity is verified via licensed KYC providers (DigiLocker / e-KYC) and supervisor credential review under DPDP Act compliance.

---

## 2. Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | React 18 + Vite | Fast build, component-based, role-based portal experiences |
| **Styling** | CSS + Material UI (MUI) | Premium look, responsive, accessible |
| **Maps** | Leaflet + keyed tile provider (e.g. MapTiler) | Satellite layers; do not use the public OSM tile server for production |
| **Backend** | Node.js + Express.js | JavaScript full-stack, large ecosystem |
| **Database** | PostgreSQL + PostGIS | Relational + geospatial queries natively |
| **ORM** | Prisma | Type-safe queries, migrations, schema management |
| **Auth** | JWT + bcrypt + refresh token rotation | Stateless access, secure refresh |
| **File Storage** | Storage interface: local (dev) / private S3-compatible bucket (prod) | Provider-agnostic from day 1 |
| **OCR** | OCR Service Interface (see below) | Provider-agnostic document extraction |
| **Nearby Places** | Nearby Places Service Interface (see below) | Provider-agnostic facility queries |
| **Deployment** | Railway / Render (MVP) → AWS/GCP (scale) | DB host must support PostGIS (Neon/Supabase do) |
| **Version Control** | Git + GitHub | Collaboration & CI/CD |

### Service Abstractions

All external integrations use provider interfaces so backends can be swapped without redesign:

```
Storage Interface              OCR Service Interface           Nearby Places Service Interface
       │                              │                                │
       ├── Local Provider (dev)       ├── Tesseract.js (MVP)          ├── Overpass Provider (MVP)
       └── S3 Provider (prod)         ├── Google Vision (Phase 4)     ├── Future licensed provider
                                      └── Future provider             └── Cached results layer
```

> [!TIP]
> The OCR interface returns structured fields (not just raw text), so a stronger extractor can be plugged in later:
> `extract(file, docType) → { language, rawText, fields: { [name]: { value, confidence } } }`

---

## 3. Project Structure

```
karnataka-land-marketplace/
├── client/                          # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/              # Button, Input, Modal, Card, Loader
│   │   │   ├── layout/              # Navbar, Sidebar, Footer
│   │   │   ├── maps/                # MapView, PropertyMarker, NearbyLayer
│   │   │   └── property/            # PropertyCard, VerificationBadge, CompareTable
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register, ForgotPassword
│   │   │   ├── seller/              # Dashboard, AddProperty, MyListings, Enquiries, Visits, WithdrawConfirm
│   │   │   ├── supervisor/          # Queue, PropertyReview, AbstractForm, InspectionForm, AuditLog, Reports
│   │   │   ├── buyer/               # Search, PropertyDetail, Compare, SiteVisit, ReportIssue
│   │   │   ├── admin/               # Users, Config, AuditViewer, ChainVerify
│   │   │   ├── public/              # QRPassportView (no auth)
│   │   │   └── shared/              # Home, NotFound, Profile
│   │   ├── contexts/                # AuthContext, ThemeContext
│   │   ├── hooks/
│   │   ├── services/                # API service layer (axios)
│   │   ├── utils/
│   │   ├── routes/                  # Route definitions + ProtectedRoute
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   │   └── 0001_add_postgis_geom.sql   # Raw SQL for geometry column + index
│   │   └── seed.js                  # Karnataka LGD districts/taluks + DocumentRequirementRule + SpatialRule seed
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   ├── multer.js
│   │   │   ├── documentPolicy.js    # Queries DocumentRequirementRule from DB; no static config file
│   │   │   └── constants.js
│   │   ├── middleware/
│   │   │   ├── auth.js              # JWT verification
│   │   │   ├── rbac.js              # Role-based access control
│   │   │   ├── policy.js            # Object-level authorization (can(user, action, resource))
│   │   │   ├── validate.js          # Request validation (Zod)
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── kyc.routes.js
│   │   │   ├── property.routes.js
│   │   │   ├── document.routes.js
│   │   │   ├── verification.routes.js
│   │   │   ├── inspection.routes.js
│   │   │   ├── buyer.routes.js
│   │   │   ├── seller.routes.js
│   │   │   ├── report.routes.js
│   │   │   ├── public.routes.js     # QR passport (no auth)
│   │   │   ├── admin.routes.js
│   │   │   ├── nearby.routes.js
│   │   │   ├── notification.routes.js
│   │   │   └── audit.routes.js
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── property.service.js
│   │   │   ├── propertyCode.service.js  # Atomic KA-BLR-2026-00001 generation
│   │   │   ├── verification.service.js
│   │   │   ├── stateMachine.js          # Transitions + guards
│   │   │   ├── risk.service.js
│   │   │   ├── consistency.service.js   # Listing-vs-abstract comparison
│   │   │   ├── storage/
│   │   │   │   ├── storage.interface.js # put(key, buffer, meta), getSignedUrl(key, ttl), delete(key)
│   │   │   │   ├── local.provider.js
│   │   │   │   └── s3.provider.js
│   │   │   ├── ocr/
│   │   │   │   ├── ocr.interface.js
│   │   │   │   ├── tesseract.provider.js
│   │   │   │   └── vision.provider.js
│   │   │   ├── fraud.service.js
│   │   │   ├── inspection.service.js
│   │   │   ├── nearby/
│   │   │   │   ├── nearby.interface.js
│   │   │   │   ├── overpass.provider.js
│   │   │   │   └── cache.layer.js
│   │   │   ├── passport.service.js
│   │   │   ├── report.service.js
│   │   │   ├── notification.service.js
│   │   │   └── audit.service.js        # Append-only, hash-chained
│   │   ├── jobs/
│   │   │   ├── expiryCheck.js          # Nightly: VERIFIED → EXPIRED when past expiresAt
│   │   │   └── freshnessCheck.js       # Nightly: Checks component staleness → dispatches re-verification alerts
│   │   ├── utils/
│   │   │   ├── gis.js
│   │   │   ├── areaConversion.js       # Unit conversion + tolerance comparison
│   │   │   ├── nameNormalize.js        # Owner-name normalization + fuzzy match
│   │   │   ├── token.js
│   │   │   └── logger.js              # Winston
│   │   └── app.js
│   ├── .env
│   ├── server.js
│   └── package.json
│
├── docs/
│   ├── api.md
│   ├── database.md
│   └── deployment.md
│
├── .gitignore
├── README.md
└── package.json
```

---

## 4. Database Schema Design

### Three Event Logs — Separation of Concerns

| Model | Purpose | Audience |
|-------|---------|----------|
| `AuditLog` | Every state-changing action. Append-only, hash-chained. | Internal / admin |
| `Verification` | One review round: reviewer, remarks, flags, passportVersion. | Supervisors |
| `VerificationEvent` | Curated, buyer-safe timeline lines. Written only by `passport.service`. | Buyers (public-safe) |

### Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : "lists"
    USERS ||--o{ INSPECTIONS : "conducts"
    USERS ||--o{ SITE_VISIT_REQUESTS : "requests"
    USERS ||--o{ ENQUIRIES : "sends"
    USERS ||--o{ BUYER_REPORTS : "files"
    USERS ||--o{ REFRESH_TOKENS : "has"
    USERS ||--o{ CONSENT_RECORDS : "grants"
    PROPERTIES ||--o{ DOCUMENTS : "has"
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : "versions"
    DOCUMENT_VERSIONS ||--o| DOCUMENT_ABSTRACTS : "abstracted"
    PROPERTIES ||--o{ PROPERTY_IMAGES : "has"
    PROPERTIES ||--o{ VERIFICATIONS : "undergoes"
    PROPERTIES ||--o{ INSPECTIONS : "inspected_in"
    PROPERTIES ||--o{ RISK_ASSESSMENTS : "assessed"
    PROPERTIES ||--|| TRUST_PASSPORTS : "has"
    TRUST_PASSPORTS ||--o{ PASSPORT_VERSIONS : "snapshots"
    TRUST_PASSPORTS ||--o{ VERIFICATION_EVENTS : "timeline"
    VERIFICATIONS ||--o{ VERIFICATION_FLAGS : "raises"
    INSPECTIONS ||--o{ INSPECTION_EVIDENCE : "captures"
    PROPERTIES }o--|| DISTRICTS : "in"
    PROPERTIES }o--|| TALUKS : "in"
    DISTRICTS ||--o{ TALUKS : "contains"
    USERS ||--o{ AUDIT_LOGS : "generates"
```

### Core Tables — Prisma Schema

```prisma
// ============ USERS, AUTH & CONSENT ============

model User {
  id              String    @id @default(uuid())
  email           String    @unique
  phone           String    @unique
  passwordHash    String
  fullName        String
  role            Role      @default(BUYER)
  avatarUrl       String?
  isActive        Boolean   @default(true)

  // KYC — no Aadhaar/PAN numbers stored; use authorized provider or supervisor review
  kycStatus       KycStatus @default(PENDING)
  kycMethod       KycMethod?
  kycProviderRef  String?               // Reference from the provider, NOT the ID number
  kycVerifiedName String?               // Name on record; used for owner-name checks
  kycVerifiedAt   DateTime?
  kycReviewedById String?

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  properties             Property[]
  inspections            Inspection[]
  siteVisits             SiteVisitRequest[]
  enquiries              Enquiry[]
  buyerReports           BuyerReport[]
  refreshTokens          RefreshToken[]
  consentRecords         ConsentRecord[]
  auditLogs              AuditLog[]
  verificationsReviewed  Verification[]        @relation("VerificationReviewer")
  documentsUploaded      DocumentVersion[]     @relation("DocUploader")
  reportsAssigned        BuyerReport[]         @relation("ReportAssignee")
  supervisorAssignments  SupervisorAssignment[] @relation("AssignedSupervisor")
  assignmentsCreated     SupervisorAssignment[] @relation("AssignmentCreator")
  notifications          Notification[]
}

enum Role {
  SELLER
  SUPERVISOR
  SENIOR_SUPERVISOR
  BUYER
  ADMIN
}

enum KycStatus {
  PENDING
  VERIFIED
  REJECTED
}

enum KycMethod {
  DIGILOCKER
  LICENSED_EKYC
  MANUAL_REVIEW
}

model RefreshToken {
  id           String    @id @default(uuid())
  userId       String
  user         User      @relation(fields: [userId], references: [id])
  tokenHash    String    @unique       // Store hash, never the raw token
  familyId     String                  // Rotation family; reuse of revoked token revokes entire family
  expiresAt    DateTime
  revokedAt    DateTime?
  replacedById String?
  userAgent    String?
  ip           String?
  createdAt    DateTime  @default(now())
}

model ConsentRecord {
  id            String    @id @default(uuid())
  userId        String
  purpose       String                  // "KYC", "listing_publication", "marketing"
  noticeVersion String
  grantedAt     DateTime  @default(now())
  withdrawnAt   DateTime?
}

// ============ KARNATAKA GEOGRAPHY ============
// Seed from the Local Government Directory (LGD). Do not hard-code counts.

model District {
  id        Int      @id @default(autoincrement())
  name      String   @unique
  code      String   @unique            // e.g., "BLR-U", "DK"
  lgdCode   Int      @unique            // Local Government Directory code
  taluks    Taluk[]
  properties Property[]
}

model Taluk {
  id         Int       @id @default(autoincrement())
  name       String
  lgdCode    Int       @unique          // LGD code
  districtId Int
  district   District  @relation(fields: [districtId], references: [id])
  properties Property[]

  @@unique([name, districtId])
}

// ============ PROPERTIES ============

model Property {
  id              String          @id @default(uuid())
  propertyCode    String          @unique          // KA-BLR-2026-00001, generated atomically via PropertyCounter
  sellerId        String
  seller          User            @relation(fields: [sellerId], references: [id])

  // Basic details
  title           String
  description     String?
  propertyType    PropertyType
  listingPrice    Decimal         @db.Decimal(15, 2)

  // Area: keep what the seller typed AND the canonical value
  areaEntered     Decimal         @db.Decimal(14, 4)
  areaUnit        AreaUnit        @default(SQ_FT)
  areaInSqFt      Decimal         @db.Decimal(14, 2)   // Derived: areaEntered × conversion factor

  roadWidthFt     Decimal?        @db.Decimal(6, 2)
  facing          String?
  dimensions      String?

  // Location
  districtId      Int
  district        District        @relation(fields: [districtId], references: [id])
  talukId         Int
  taluk           Taluk           @relation(fields: [talukId], references: [id])
  hobli           String?
  village         String?
  address         String
  pincode         String?
  latitude        Decimal         @db.Decimal(10, 8)
  longitude       Decimal         @db.Decimal(11, 8)
  // PostGIS: geometry column added via raw SQL migration (see below)

  // Karnataka-specific identifiers (urban = khata/PID/site; rural = survey number)
  surveyNumber    String?
  khataNumber     String?
  khataType       KhataType       @default(UNKNOWN)
  pid             String?                     // Property ID (BBMP/ULB)
  layoutName      String?
  siteNumber      String?
  urbanLocalBody  String?

  // Declared ownership: compared against documents, NOT against seller account name
  registeredOwnerNames Json                   // ["Ramesh K", "Lakshmi R"]
  sellerRelationship   SellerRelationship

  // Land status flags
  isConverted         Boolean         @default(false) // Agricultural → non-agricultural conversion

  // Verification
  status              PropertyStatus  @default(DRAFT)
  riskLevel           RiskLevel?
  currentCycle        Int             @default(1)     // Bumps on resubmission / re-verification
  inspectionRequired  Boolean         @default(false) // Recomputed each cycle by risk + rules
  hasOpenReport       Boolean         @default(false) // Buyer-facing banner only; never auto-suspends
  verifiedAt          DateTime?

  // Jurisdiction classification (for configurable document policy)
  jurisdiction        JurisdictionType @default(GRAM_PANCHAYAT_RURAL)

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  documents        Document[]
  images           PropertyImage[]
  verifications    Verification[]
  inspections      Inspection[]
  riskAssessments  RiskAssessment[]
  trustPassport    TrustPassport?
  siteVisits       SiteVisitRequest[]
  enquiries        Enquiry[]
  buyerReports     BuyerReport[]
  nearbyFacilities NearbyFacility[]
  assignments      SupervisorAssignment[]
  notifications    Notification[]       @relation("PropertyNotifications")
}

// Atomic property-code generator
model PropertyCounter {
  districtId Int
  year       Int
  next       Int   @default(1)
  @@id([districtId, year])
}

enum PropertyType {
  RESIDENTIAL_PLOT
  LAYOUT_SITE
  AGRICULTURAL_LAND
  CONVERTED_LAND
  COMMERCIAL_PLOT
  RESIDENTIAL_HOUSE
  APARTMENT
  VILLA
  FARMHOUSE
}

enum JurisdictionType {
  BBMP_URBAN
  BDA_URBAN
  BMRDA_PERI_URBAN
  DTCP_URBAN_LOCAL_BODY
  GRAM_PANCHAYAT_RURAL
  KIADB_INDUSTRIAL
}

enum PropertyStatus {
  DRAFT
  SUBMITTED
  AUTO_SCREENING
  UNDER_REVIEW
  CORRECTION_REQUIRED
  INSPECTION_SCHEDULED
  INSPECTION_IN_PROGRESS
  VERIFIED
  SUSPENDED
  EXPIRED
  REJECTED
  WITHDRAWN
  SOLD
}

enum RiskLevel {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum AreaUnit {
  SQ_FT
  SQ_M
  GUNTA
  ACRE
  CENT
}

enum KhataType {
  A_KHATA
  B_KHATA
  NOT_APPLICABLE
  UNKNOWN
}

enum SellerRelationship {
  OWNER
  CO_OWNER
  POA_HOLDER
  LEGAL_HEIR
  COMPANY_REPRESENTATIVE
}

// ============ PostGIS GEOMETRY (raw SQL migration) ============
// Prisma cannot model geometry natively. Add via raw migration:
//
//   ALTER TABLE "Property"
//     ADD COLUMN geom geometry(Point, 4326)
//     GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude::float8, latitude::float8), 4326)) STORED;
//   CREATE INDEX property_geom_gix ON "Property" USING GIST (geom);
//
// Use $queryRaw for radius search, nearby-listing duplicate checks (pins within ~10m),
// and later boundary polygons.

// ============ DOCUMENTS (with versioning) ============

model Document {
  id            String       @id @default(uuid())
  propertyId    String
  property      Property     @relation(fields: [propertyId], references: [id])
  docType       DocumentType
  currentVersion Int         @default(1)
  isActive      Boolean      @default(true)

  versions      DocumentVersion[]
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}

model DocumentVersion {
  id            String       @id @default(uuid())
  documentId    String
  document      Document     @relation(fields: [documentId], references: [id])
  version       Int
  fileName      String
  fileUrl       String                               // Key in storage provider, NOT a public URL
  fileSizeBytes Int?
  mimeType      String?
  uploadedById  String
  uploadedBy    User         @relation("DocUploader", fields: [uploadedById], references: [id])
  replaceReason String?
  language      String?                              // "en", "kn", "mixed"

  // OCR extracted fields (Phase 4; before that, use DocumentAbstract)
  ocrRawText    String?      @db.Text
  ocrExtracted  Json?
  ocrConfidence Decimal?     @db.Decimal(5, 2)
  ocrStatus     OcrStatus    @default(PENDING)

  // Which verification reviewed this version
  reviewedInVerificationId String?
  reviewedInVerification   Verification? @relation(fields: [reviewedInVerificationId], references: [id])

  abstract      DocumentAbstract?
  uploadedAt    DateTime     @default(now())
}

// Supervisor-keyed document fields — enables consistency checks before OCR (Phase 2)
model DocumentAbstract {
  id                String          @id @default(uuid())
  documentVersionId String          @unique
  documentVersion   DocumentVersion @relation(fields: [documentVersionId], references: [id])
  fields            Json            // { area:{value,unit,source}, surveyNumber:{value,source},
                                    //   ownerNames:{value:[..],source}, date:{value,source},
                                    //   each with source:"manual"|"ocr" and optional confidence }
  enteredById       String
  enteredAt         DateTime        @default(now())
  confirmedById     String?         // OCR-prefilled values are not official until confirmed
}

// Configurable Document Policy Engine (No hardcoded document assumptions)
// All rules carry provenance metadata so they are auditable, versionable, and jurisdiction-scoped.
model DocumentRequirementRule {
  id              String           @id @default(uuid())
  propertyType    PropertyType
  jurisdiction    JurisdictionType
  docType         DocumentType
  requirement     RequirementLevel // REQUIRED, OPTIONAL, CONDITIONAL, NOT_APPLICABLE
  conditionRule   String?          // e.g. "sellerRelationship == 'POA_HOLDER'" or "isConverted == true"
  description     String?
  isActive        Boolean          @default(true)

  // --- Legal Rule Source Validation (Provenance Metadata) ---
  ruleSource        String?          // e.g. "Karnataka Land Revenue Act, 1964", "NGT Order 2016"
  ruleVersion       String?          // e.g. "Amendment 2023", "Circular No. RD 34 LRA 2022"
  effectiveFrom     DateTime?        // Date the rule became applicable
  effectiveUntil    DateTime?        // Null = still in force; set when superseded
  jurisdictionScope String?          // e.g. "Karnataka", "BBMP limits", "All India"
  issuingAuthority  String?          // e.g. "Revenue Department, GoK", "BDA", "NGT Southern Bench"
  lastReviewedAt    DateTime?        // When this rule was last verified against the authoritative source
  legalReviewStatus LegalReviewStatus @default(PENDING_REVIEW)

  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  @@unique([propertyType, jurisdiction, docType])
}

enum LegalReviewStatus {
  PENDING_REVIEW
  REVIEWED_CURRENT
  UNDER_REVISION
  SUPERSEDED
}

enum RequirementLevel {
  REQUIRED
  OPTIONAL
  CONDITIONAL
  NOT_APPLICABLE
}

enum DocumentType {
  SALE_DEED
  KHATA_CERTIFICATE
  KHATA_EXTRACT
  ENCUMBRANCE_CERTIFICATE
  TAX_RECEIPT
  RTC_PAHANI
  SURVEY_SKETCH
  CONVERSION_ORDER
  MUTATION_REGISTER
  LAYOUT_APPROVAL
  BUILDING_PLAN_APPROVAL
  POWER_OF_ATTORNEY
  LEGAL_HEIR_CERTIFICATE
  OC_CC
  RERA_REGISTRATION
  OTHER
}

enum OcrStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}

model PropertyImage {
  id            String   @id @default(uuid())
  propertyId    String
  property      Property @relation(fields: [propertyId], references: [id])
  imageUrl      String
  caption       String?
  isPrimary     Boolean  @default(false)
  addedAfterVerification Boolean @default(false)   // Labelled in UI
  uploadedAt    DateTime @default(now())
}

// ============ RISK ASSESSMENT ENGINE ============

model RiskAssessment {
  id                  String              @id @default(uuid())
  propertyId          String
  property            Property            @relation(fields: [propertyId], references: [id])
  cycle               Int                                      // Which cycle this was computed for
  overallLevel        RiskLevel                                // Categorical: LOW, MEDIUM, HIGH, CRITICAL
  
  // Categorical, Reason- & Action-based (No numeric score exposed in UI)
  primaryReasons      Json                                     // Structured reason codes: ["FIRST_LISTING", "AREA_MISMATCH"]
  mandatoryActions    Json                                     // Mandated operations: ["PHYSICAL_INSPECTION", "SENIOR_SIGN_OFF"]
  floorsApplied       Json                                     // Which floor rules raised the level
  sellerSignals       Json
  documentSignals     Json
  locationSignals     Json
  duplicateSignals    Json
  historySignals      Json
  explanation         Json                                     // Per-signal categorical evaluations
  recommendedWorkflow VerificationWorkflow
  assessedAt          DateTime            @default(now())
}

enum VerificationWorkflow {
  STANDARD_REVIEW
  ENHANCED_REVIEW
  PHYSICAL_INSPECTION
  ESCALATION
}

// ============ VERIFICATION ============

model Verification {
  id             String              @id @default(uuid())
  propertyId     String
  property       Property            @relation(fields: [propertyId], references: [id])
  reviewerId     String?
  reviewer       User?               @relation("VerificationReviewer", fields: [reviewerId], references: [id])
  passportVersion Int                                  // Which cycle this round belongs to
  type           VerificationType
  previousStatus PropertyStatus
  newStatus      PropertyStatus
  outcomePassed  Boolean?                              // For checks: did this step pass?
  remarks        String?             @db.Text
  evidence       Json?
  flags          VerificationFlag[]
  docVersionsReviewed DocumentVersion[]
  createdAt      DateTime            @default(now())
}

enum VerificationType {
  AUTO_SCREENING
  DOCUMENT_REVIEW
  CONSISTENCY_CHECK
  DUPLICATE_CHECK
  LOCATION_CHECK
  PHYSICAL_INSPECTION
  RE_VERIFICATION
  SELLER_CORRECTION
  SUPERVISOR_DECISION
  BUYER_REPORT_INVESTIGATION
}

model VerificationFlag {
  id              String         @id @default(uuid())
  verificationId  String
  verification    Verification   @relation(fields: [verificationId], references: [id])
  flagType        FlagType
  severity        Severity
  field           String
  expected        String?
  actual          String?
  description     String
  sourceConfirmed Boolean        @default(true)     // false if from unconfirmed OCR
  resolved        Boolean        @default(false)
  resolvedAt      DateTime?
  createdAt       DateTime       @default(now())
}

enum FlagType {
  AREA_MISMATCH
  NAME_MISMATCH
  SURVEY_MISMATCH
  LOCATION_MISMATCH
  DUPLICATE_LISTING
  DUPLICATE_DOCUMENT
  MISSING_DOCUMENT
  SUSPICIOUS_IMAGE
  PRICE_ANOMALY
  SELLER_RISK
}

enum Severity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

// ============ PHYSICAL INSPECTION ============

model Inspection {
  id              String              @id @default(uuid())
  propertyId      String
  property        Property            @relation(fields: [propertyId], references: [id])
  supervisorId    String
  supervisor      User                @relation(fields: [supervisorId], references: [id])
  passportVersion Int                              // Coverage valid only for this cycle
  scheduledDate   DateTime
  status          InspectionStatus    @default(SCHEDULED)
  inspectionType  InspectionType      @default(PRIMARY)

  // On-site capture
  gpsLatitude     Decimal?            @db.Decimal(10, 8)
  gpsLongitude    Decimal?            @db.Decimal(11, 8)
  gpsAccuracyM    Decimal?            @db.Decimal(6, 2)
  gpsValidation   Json?               // Result of validateInspectionLocation()
  visitedAt       DateTime?
  checklist       Json?
  observations    String?             @db.Text
  recommendation  InspectionResult?

  // Offline sync (Phase 5; MVP uses online mobile inspection)
  capturedOffline Boolean             @default(false)
  syncedAt        DateTime?
  sessionId       String?

  // Supervisor assignment & conflict-of-interest link
  assignmentId    String?             @unique
  assignment      SupervisorAssignment? @relation(fields: [assignmentId], references: [id])

  evidence        InspectionEvidence[]
  createdAt       DateTime            @default(now())
  updatedAt       DateTime            @updatedAt
}

enum InspectionStatus {
  SCHEDULED
  IN_PROGRESS
  COMPLETED
}

enum InspectionType {
  PRIMARY
  SECONDARY
  RE_INSPECTION
}

enum InspectionResult {
  APPROVE
  REJECT
  REQUEST_CORRECTION
  ESCALATE
}

model InspectionEvidence {
  id               String     @id @default(uuid())
  inspectionId     String
  inspection       Inspection @relation(fields: [inspectionId], references: [id])
  type             EvidenceType
  fileUrl          String
  caption          String?
  gpsLatitude      Decimal?   @db.Decimal(10, 8)
  gpsLongitude     Decimal?   @db.Decimal(11, 8)
  gpsAccuracyM     Decimal?   @db.Decimal(6, 2)
  captureMethod    String?                         // "camera", "gallery", "scanner" — self-reported
  deviceHash       String?
  clientHash       String?                         // Hash computed on device before upload
  serverHash       String                          // Recomputed on receipt; mismatch = corrupted in transit
  clientCapturedAt DateTime?                       // Device clock — untrusted
  serverReceivedAt DateTime   @default(now())
  clockSkewSec     Int?

  @@unique([inspectionId, id])                     // Idempotent upsert for offline sync
}

enum EvidenceType {
  PHOTO
  VIDEO
  DOCUMENT_SCAN
}

// ============ SUPERVISOR WORKLOAD & ASSIGNMENT (COI Controlled) ============

model SupervisorAssignment {
  id                 String             @id @default(uuid())
  propertyId         String
  property           Property           @relation(fields: [propertyId], references: [id])
  supervisorId       String
  supervisor         User               @relation("AssignedSupervisor", fields: [supervisorId], references: [id])
  assignedById       String?
  assignedBy         User?              @relation("AssignmentCreator", fields: [assignedById], references: [id])
  taskRole           SupervisorTaskRole // DOCUMENT_REVIEWER, FIELD_INSPECTOR, SENIOR_APPROVER
  status             AssignmentStatus   @default(ASSIGNED)
  districtId         Int?                                      // Geographic proximity anchor
  
  // Conflict of Interest (COI) hard gate
  conflictDeclared   Boolean            @default(false)
  conflictNotes      String?
  coiAffirmedAt      DateTime?                                 // Affirmation that reviewer has no commercial/personal link
  
  inspection         Inspection?
  assignedAt         DateTime           @default(now())
  completedAt        DateTime?

  @@index([supervisorId, status])
  @@index([propertyId])
}

enum SupervisorTaskRole {
  DOCUMENT_REVIEWER
  FIELD_INSPECTOR
  SENIOR_APPROVER
}

enum AssignmentStatus {
  ASSIGNED
  ACCEPTED
  DECLINED
  REASSIGNED
  COMPLETED
}

// ============ TRUST PASSPORT (versioned snapshots) ============

model TrustPassport {
  id             String                @id @default(uuid())
  propertyId     String                @unique
  property       Property              @relation(fields: [propertyId], references: [id])
  currentVersion Int                   @default(1)
  status         PassportStatus        @default(PENDING)
  qrToken        String                @unique        // Random opaque token (>=128-bit), NOT the property ID
  qrRevokedAt    DateTime?

  versions       TrustPassportVersion[]
  events         VerificationEvent[]
  createdAt      DateTime              @default(now())
  updatedAt      DateTime              @updatedAt
}

model TrustPassportVersion {
  id                 String              @id @default(uuid())
  passportId         String
  passport           TrustPassport       @relation(fields: [passportId], references: [id])
  version            Int
  reason             String                          // "Initial verification", "Seller corrected area"
  status             PassportStatus
  coverage           Json                            // { sellerIdentityChecked, requiredDocumentsReviewed, ... }
  freshnessBreakdown Json                            // { legalRecords: "CURRENT", physicalInspection: "RE_VERIFICATION_DUE", nearbyFacilities: "CURRENT" }
  notCovered         Json                            // Always present (see §20)
  counts             Json                            // { documentsSubmitted, flagsRaised, ... }
  verifiedAt         DateTime?
  expiresAt          DateTime?                       // Configurable validity (not hard-coded)
  supersededAt       DateTime?                       // Set when a new version is created
  createdAt          DateTime            @default(now())

  @@unique([passportId, version])
}

// NOTE: Freshness tiers (CURRENT, AGING, RE_VERIFICATION_DUE, EXPIRED) are computed
// dynamically in passport.service — they are NOT stored as an enum. The breakdown is
// returned as a plain JSON object in TrustPassportVersion.freshnessBreakdown.

enum PassportStatus {
  PENDING
  DIGITALLY_VERIFIED
  PHYSICALLY_VERIFIED
  CORRECTION_REQUIRED
  SUSPENDED
  EXPIRED
}

// Curated, buyer-safe timeline events — written only by passport.service
model VerificationEvent {
  id            String        @id @default(uuid())
  passportId    String
  passport      TrustPassport @relation(fields: [passportId], references: [id])
  eventType     String
  description   String
  actorRole     Role?                            // Never expose actor name to buyers
  metadata      Json?
  version       Int                              // Which passport version this belongs to
  createdAt     DateTime      @default(now())
}

// ============ BUYER INTERACTIONS ============

model SiteVisitRequest {
  id          String          @id @default(uuid())
  propertyId  String
  property    Property        @relation(fields: [propertyId], references: [id])
  buyerId     String
  buyer       User            @relation(fields: [buyerId], references: [id])
  preferredDate DateTime
  message     String?
  status      VisitStatus     @default(REQUESTED)
  createdAt   DateTime        @default(now())
}

enum VisitStatus {
  REQUESTED
  CONFIRMED
  DECLINED
  COMPLETED
  CANCELLED
}

model Enquiry {
  id          String   @id @default(uuid())
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  senderId    String
  sender      User     @relation(fields: [senderId], references: [id])
  message     String   @db.Text
  reply       String?  @db.Text
  repliedAt   DateTime?
  createdAt   DateTime @default(now())
}

// ============ BUYER REPORTS (no auto-suspend) ============

model BuyerReport {
  id                String        @id @default(uuid())
  propertyId        String
  property          Property      @relation(fields: [propertyId], references: [id])
  reporterId        String
  reporter          User          @relation(fields: [reporterId], references: [id])
  reportType        ReportType
  description       String        @db.Text
  evidenceUrls      Json?
  status            ReportStatus  @default(SUBMITTED)
  assignedToId      String?
  assignedTo        User?         @relation("ReportAssignee", fields: [assignedToId], references: [id])
  triagedAt         DateTime?
  sellerResponse    String?       @db.Text
  sellerRespondedAt DateTime?
  resolution        String?       @db.Text
  substantiated     Boolean?       // Resolved: was the report founded?
  resolvedAt        DateTime?
  createdAt         DateTime      @default(now())

  // NOTE: "one open report per buyer per property" cannot be enforced with a standard
  // Prisma @@unique constraint, because @@unique([propertyId, reporterId, status])
  // would also block a buyer from having two resolved reports on the same property.
  // Enforce via a partial unique index in raw SQL migration:
  //
  //   CREATE UNIQUE INDEX buyer_report_one_open
  //     ON "BuyerReport" ("propertyId", "reporterId")
  //     WHERE status IN ('SUBMITTED', 'UNDER_INVESTIGATION', 'REVERIFICATION_TRIGGERED');
  //
  // Application-layer check in report.service.js as a safety net.
}

enum ReportType {
  INCORRECT_LOCATION
  MISLEADING_PHOTOS
  BOUNDARY_DISCREPANCY
  OUTDATED_INFORMATION
  SUSPICIOUS_SELLER
  PRICE_DISCREPANCY
  OTHER
}

enum ReportStatus {
  SUBMITTED
  UNDER_INVESTIGATION
  REVERIFICATION_TRIGGERED
  RESOLVED_NO_ACTION
  RESOLVED_CORRECTED
  RESOLVED_SUSPENDED
}

// ============ NEARBY FACILITIES (with source tracking) ============

model NearbyFacility {
  id             String           @id @default(uuid())
  propertyId     String
  property       Property         @relation(fields: [propertyId], references: [id])
  category       FacilityCategory
  name           String
  latitude       Decimal          @db.Decimal(10, 8)
  longitude      Decimal          @db.Decimal(11, 8)
  distanceM      Int                                 // Straight-line distance in metres
  radiusM        Int                                 // Radius used for the query
  source         String           @default("osm")
  sourceId       String?
  lastVerifiedAt DateTime?
  fetchedAt      DateTime         @default(now())

  @@unique([propertyId, source, sourceId])
}

enum FacilityCategory {
  HOSPITAL
  CLINIC
  PHARMACY
  SCHOOL
  COLLEGE
  MARKET
  SUPERMARKET
  BUS_STOP
  RAILWAY_STATION
  BANK_ATM
  POLICE_STATION
  FIRE_STATION
  PARK
  GYM
  RESTAURANT
  PETROL_PUMP
  POST_OFFICE
}

// ============ AUDIT LOG (append-only, hash-chained) ============

model AuditLog {
  id            String   @id @default(uuid())
  userId        String?
  action        String
  entityType    String
  entityId      String
  previousState Json?
  newState      Json?
  ipAddress     String?
  userAgent     String?
  reason        String?
  prevHash      String?                 // Hash of the previous log entry
  hash          String                  // SHA-256(prevHash + canonicalJson({userId, action, ...}))
  createdAt     DateTime @default(now())
}
// DB role for this table: INSERT only, no UPDATE/DELETE

// ============ SPATIAL RULES (configurable thresholds with legal provenance) ============

model SpatialRule {
  id                String             @id @default(uuid())
  ruleCode          String             @unique           // e.g. "LAKE_BUFFER_MAJOR", "ROAD_WIDTH_RESIDENTIAL"
  description       String
  valueNumeric      Decimal?           @db.Decimal(10, 2) // e.g. 75.00 (metres)
  valueUnit         String?                               // e.g. "m", "ft"
  valueText         String?                               // For non-numeric rules
  appliesToType     PropertyType?                         // Null = all types
  appliesToJurisdiction JurisdictionType?                 // Null = all jurisdictions

  // Legal provenance (same pattern as DocumentRequirementRule)
  ruleSource        String?            // e.g. "NGT Order OA 125/2016"
  ruleVersion       String?
  effectiveFrom     DateTime?
  effectiveUntil    DateTime?
  issuingAuthority  String?
  lastReviewedAt    DateTime?
  legalReviewStatus LegalReviewStatus  @default(PENDING_REVIEW)

  isActive          Boolean            @default(true)
  createdAt         DateTime           @default(now())
  updatedAt         DateTime           @updatedAt
}

// ============ ADMIN CONFIG (runtime-configurable thresholds) ============

model AdminConfig {
  key          String   @id                  // e.g. "VALIDITY_MONTHS", "HIGH_VALUE_THRESHOLD", "GPS_MAX_ACCURACY_M", "RANDOM_AUDIT_PERCENT"
  value        String                        // Stored as string; parsed by application
  description  String?
  updatedById  String?
  updatedAt    DateTime @updatedAt
}

// ============ NOTIFICATIONS ============

model Notification {
  id          String    @id @default(uuid())
  userId      String
  user        User      @relation(fields: [userId], references: [id])
  propertyId  String?
  property    Property? @relation("PropertyNotifications", fields: [propertyId], references: [id])
  type        String                        // e.g. "STATUS_CHANGE", "REPORT_FILED", "INSPECTION_SCHEDULED"
  title       String
  message     String
  isRead      Boolean   @default(false)
  link        String?                       // Deep link to relevant page
  createdAt   DateTime  @default(now())

  @@index([userId, isRead])
}
```

---

## 5. Phase 1 — Foundation (Weeks 1–2)

> **Goal:** Auth, database, RBAC, policy layer, audit, storage abstraction, and Seller portal — a seller can register, list properties with Karnataka-specific identifiers, upload versioned documents, and submit for verification.

> [!TIP]
> **Delivery Feasibility & Scope Staging (Managing ~20 Tasks in 2 Weeks):**
> Phase 1 is foundational and dense. To keep delivery predictable and prevent sprint overflow:
> - **Core Critical Path (Must land in Weeks 1–2):** P1.1–P1.9 (Infra, PostGIS, DB migrations, rules seeding, RBAC, hash-chained audit), P1.11–P1.13 (Property code generator, CRUD API, versioned document storage), and P1.15–P1.17 (Seller multi-step listing wizard & map location picker).
> - **Staged / De-scoping Fallbacks (If schedule tightens):**
>   - *P1.19 (KYC Flow):* Stub seller `kycStatus = 'VERIFIED'` for seed/test accounts in Week 2; full OTP integration can float into Week 5 without blocking supervisor workflow.
>   - *P1.14 (Image Processing):* Use standard Multer file storage in Week 2; add Sharp EXIF stripping as a non-blocking enhancement.
>   - *P1.12a (Govt. Spike):* Timebox strictly to 0.5–1 day of documentation research so it does not distract from core coding.

### Week 1: Project Setup, Auth & Infrastructure

| ID | Task | Details | Output |
|----|------|---------|--------|
| P1.1 | Initialize monorepo | `client/` (Vite + React) + `server/` (Express) | Dev environment |
| P1.2 | PostgreSQL + PostGIS setup | Docker or local; Prisma init | `schema.prisma` |
| P1.3 | PostGIS geometry migration | Raw SQL: geometry column + GIST index on Property | Spatial queries ready |
| P1.4 | Database migrations | `prisma migrate dev` | All tables created |
| P1.5 | Seed Karnataka geography & rules | LGD districts + taluks (with lgdCode) + seed DocumentRequirementRule matrix | Location & policy data |
| P1.6 | Storage interface | `storage.interface.js` + `local.provider.js` (dev) | File storage from day 1 |
| P1.7 | Auth backend | Register, Login, Logout, JWT access token + httpOnly refresh cookie (simple rotation; family-based revocation deferred to Phase 5) | `/api/auth/*` |
| P1.8 | RBAC + policy middleware | Role-based + object-level authorization (`can(user, action, resource)`) | `rbac.js`, `policy.js` |
| P1.9 | Audit log service | Append-only, hash-chained, inside transactions | `audit.service.js` |
| P1.10 | Auth frontend | Login, Register pages, AuthContext | Role-based redirects |
| P1.11 | Property code generator | Atomic `KA-{DIST}-{YEAR}-{SEQ}` via PropertyCounter | `propertyCode.service.js` |
| P1.12a | Govt. data access spike | Evaluate Bhoomi/Kaveri/e-Swathu API or web portal access; document findings for Phase 7 | Spike report (1 day) |

### Week 2: Seller Portal — Property Listing

| ID | Task | Details | Output |
|----|------|---------|--------|
| P1.12 | Property CRUD API | Create, read, update, delete; area unit conversion + canonical sqft | `/api/properties/*` |
| P1.13 | Document upload API (versioned) | Storage interface, file validation (magic bytes, size), version tracking | `/api/properties/:id/documents` |
| P1.14 | Image upload API | Multiple images, primary flag, EXIF stripped on public images | `/api/properties/:id/images` |
| P1.15 | Seller Dashboard | My properties, status badges | React page |
| P1.16 | Add Property form | Multi-step: details (with Karnataka identifiers, owner names, relationship) → location → docs → images | React page |
| P1.17 | Location picker | Leaflet map, click-to-set coordinates | Map component |
| P1.18 | My Listings | Property cards with status, edit (draft/correction only), withdraw | React page |
| P1.19 | Basic KYC flow | Phone OTP + email; DigiLocker/e-KYC or supervisor manual review | `/api/kyc/*` |

---

## 6. Phase 2 — Verification (Weeks 3–4)

> **Goal:** Supervisor portal, state machine with guards, reason-based risk engine v1, document-abstract form, consistency checks, online physical inspection with COI governance, and Trust Passport with evidence freshness — the full verification lifecycle with tests.

### Week 3: Supervisor Portal — Verification Workflow

| ID | Task | Details | Output |
|----|------|---------|--------|
| P2.1 | State machine + guards | Transitions, guards (independent approver, senior-only for CRITICAL), Jest tests | `stateMachine.js` |
| P2.2 | Risk Assessment Engine v1 | Seller + document + location + duplicate + history signals, bands + structured reasons + mandatory actions (no exposed numeric score) | `risk.service.js` |
| P2.3 | Verification queue API | Pending properties, sorted by categorical risk level | `/api/verification/queue` |
| P2.4 | Document abstract form + API | Supervisor keys document fields (area, survey no., owner names); consistency engine compares against listing | `consistency.service.js` |
| P2.5 | Auto-screening service | Dynamic completeness check (`DocumentRequirementRule` per property type & jurisdiction), duplicate detection matrix | `fraud.service.js` |
| P2.6 | Flag management API | Create, view, resolve flags; unconfirmed OCR flags marked | `/api/verification/flags` |
| P2.7 | Supervisor Dashboard | Queue with risk badges, reason cards, counts, filters | React page |
| P2.8 | Property Review page | Document viewer, abstract entry form, flag panel, approve/reject/correction | React page |

### Week 4: Physical Inspection & Trust Passport

| ID | Task | Details | Output |
|----|------|---------|--------|
| P2.9 | Inspection & Assignment API | Supervisor workload balancing, proximity assignment, COI affirmation; GPS validation with accuracy + parcel tolerance | `/api/inspections/*` |
| P2.10 | Evidence upload API | Online mobile photo capture with GPS accuracy, client/server hash, idempotent PUT | `/api/inspections/:id/evidence/:evidenceId` |
| P2.11 | Inspection checklist | JSON-based, observation-worded (not legal conclusions) | Checklist schema |
| P2.12 | Inspection form (online mobile) | GPS capture with accuracy, live photo upload, observation checklist (built for online MVP; PWA shell ready for Phase 5) | React page |
| P2.13 | Inspection completion | Recommendation → returns to UNDER_REVIEW; supervisor makes final decision (dual-person check enforced for HIGH/CRITICAL via guard — COI admin pairing report deferred to Phase 5) | Workflow logic |
| P2.14 | Trust Passport generation | Versioned snapshots, coverage object, component freshness breakdown (CURRENT/AGING/RE_VERIFICATION_DUE), NOT_COVERED section, QR token | `passport.service.js` |
| P2.15 | Public QR passport page | `GET /api/public/passports/:qrToken` — no auth, rate-limited; buyer-safe data only | Public page |
| P2.16 | Jest tests | State transitions, guards, policy layer, COI rules, passport coverage & freshness per version, GPS validation | Test suite |

---

## 7. Phase 3 — Buyer (Weeks 5–6)

> **Goal:** Buyer portal with search, maps, Trust Passport display, nearby facilities (with straight-line distance & freshness), site visits, buyer reporting, and report triage — **MVP complete**.

### Week 5: Buyer Discovery & Experience

| ID | Task | Details | Output |
|----|------|---------|--------|
| P3.1 | Property search API | Filter by district, taluk, type, budget, area, verification status; PostGIS radius search; excludes EXPIRED | `/api/buyer/search` |
| P3.2 | Nearby facilities service | Overpass provider, async job with retry/backoff, `nwr` query with `out center`, cache with unique constraint | `nearby/overpass.provider.js` |
| P3.3 | Search page | Filters sidebar + results grid + map view (1/2/5 km radius rings) | React page |
| P3.4 | Property Detail page | Gallery, map, details, documents summary, Trust Passport coverage | React page |
| P3.5 | Nearby Facilities tab | Category cards with straight-line distance (disclaimer: not commute time), source, freshness; © OpenStreetMap attribution | React component |
| P3.6 | Trust Passport display | Coverage checklist + Evidence Freshness Breakdown + NOT_COVERED section + timeline per version + QR | React component |
| P3.7 | Site visit request | Form + API; seller confirm/decline flow | `/api/buyer/site-visits` |
| P3.8 | Enquiry system | Send/receive messages; seller reply UI | `/api/buyer/enquiries`, `/api/seller/enquiries` |

### Week 6: Reports, Integration & Demo

| ID | Task | Details | Output |
|----|------|---------|--------|
| P3.9 | Buyer report API | One open report per buyer per property; verified phone required; rate-limited | `/api/buyer/reports` |
| P3.10 | Report triage flow | Supervisor triage → investigate → seller notified (redacted copy) → seller responds → resolve | `/api/supervisor/reports/*` |
| P3.11 | Seller report response | Seller sees redacted report, can respond with evidence | `/api/seller/reports/:id/response` |
| P3.12 | End-to-end testing | Full lifecycle: submit → verify → inspect → discover | Working demo |
| P3.13 | Responsive pass | Supervisor inspection form and buyer search (priority); others later | CSS |
| P3.14 | Landing page | Single static page with hero, features, CTA | Home page |
| P3.15 | Profile page | View/edit profile, KYC status | Shared page |
| P3.16 | Email notifications | Critical status changes via Nodemailer; in-app bell later | Notification service |
| P3.17 | Demo data | Sample properties across verification stages | Seed script |
| P3.18 | Expiry job | Nightly: VERIFIED with `expiresAt < now()` → EXPIRED; notify seller 30 days before | `jobs/expiryCheck.js` |
| P3.19 | Component freshness alert job | Nightly: checks component staleness (>180d); notifies seller & creates supervisor re-verification task upon `RE_VERIFICATION_DUE` | `jobs/freshnessCheck.js` |

> [!TIP]
> **🎯 MVP Milestone:** The core verification lifecycle works end-to-end with the required supervisor intervention.

---

## 8. Phase 4 — Intelligence (Weeks 7–9)

### Week 7–8: AI-Assisted Verification

> [!NOTE]
> Automated tools provide **extraction, comparison, and flagging**. Supervisors make all verification decisions.

| ID | Task | Details |
|----|------|---------|
| P4.1 | OCR service interface | Provider-agnostic; returns `{ language, rawText, fields: { [name]: { value, confidence } } }` |
| P4.2 | Tesseract.js provider | `eng+kan` language data; normalize Kannada numerals (೦–೯ → 0–9); Unicode-aware patterns |
| P4.3 | OCR → document abstract pre-fill | Low-confidence fields left blank for supervisor; flags from unconfirmed OCR marked `sourceConfirmed: false` |
| P4.4 | Enhanced consistency engine | Area tolerance comparison (±3% ok, ±10% HIGH); owner-name fuzzy matching (Jaro-Winkler + transliteration) |
| P4.5 | Duplicate detection | Matrix: same khata+PID → HIGH→CRITICAL; same survey+layout+site → HIGH; shared parent survey only → no flag; same doc hash diff seller → HIGH |
| P4.6 | Risk Assessment Engine v2 | Full multi-signal with floors; history scoring (1 correction: +5, repeated: +15); only substantiated reports count |
| P4.7 | Risk-based queue prioritization | Sort by risk level + recommended workflow |

### Week 9: Enhanced Passport & GIS

| ID | Task | Details |
|----|------|---------|
| P4.8 | Passport version history page | All versions viewable; superseded snapshots immutable |
| P4.9 | Satellite imagery layer | MapTiler / Esri satellite tiles (keyed provider) |
| P4.10 | Property boundary drawing | Optional polygon boundary on map |
| P4.11 | Property comparison tool | Side-by-side factual attributes; no scoring |

---

## 9. Phase 5 — Hardening (Weeks 10–11)

| ID | Task | Details |
|----|------|---------|
| P5.1 | Offline inspection encryption + sync | WebCrypto-derived AES-GCM key from field PIN; manifest-based idempotent sync; "Sync now" button + online event | 
| P5.2 | Dual verification | HIGH/CRITICAL: approver ≠ inspector; CRITICAL → SENIOR_SUPERVISOR only |
| P5.3 | Security testing | OWASP, rate limiting, CORS, helmet, input sanitization, signed-URL auth |
| P5.4 | E2E tests | Cypress/Playwright: full flows including report triage, offline sync, version history |
| P5.5 | Conflict-of-interest checks | Supervisor cannot review own listing; admin report of repeated supervisor–seller pairings |
| P5.6 | S3 storage provider | Production file storage with signed URLs, magic-byte validation, optional ClamAV scan |

---

## 10. Phase 6 — Demo & Deployment (Weeks 12–13)

| ID | Task | Details |
|----|------|---------|
| P6.1 | Deployment | Frontend (Vercel/Netlify) + Backend (Railway/Render) + DB (Supabase/Neon with PostGIS) |
| P6.2 | Monitoring & logging | Winston logs, health check, error tracking |
| P6.3 | Golden demo flow | Scenario 1 (see §25) |
| P6.4 | Fraud/mismatch demo | Scenario 2 |
| P6.5 | Buyer report demo | Scenario 3 |
| P6.6 | Admin dashboard | User management, config (thresholds), audit viewer, chain verification |
| P6.7 | Documentation | API docs, database docs, deployment guide |

---

## 11. Phase 7 — Advanced (Post-MVP)

> [!WARNING]
> Build only after the core verification lifecycle is proven reliable.

| Task | Priority |
|------|----------|
| Offer & site visit workflow (Buyer → Offer → Seller response) | High |
| Advanced analytics & heatmaps | Medium |
| Multi-state expansion (abstract geography model) | Medium |
| Performance optimization (Redis, CDN, indexing) | Medium |
| Price-anomaly detection (requires guideline value baseline data) | Medium |
| Real isochrones via OpenRouteService/Valhalla (replaces radius rings) | Medium |
| Booking workflow | Low |
| Payment integration (Razorpay) | Low |
| Authorized govt. data integrations (Bhoomi, e-Swathu, Kaveri) | Low |
| Google Vision OCR provider | Low |
| Native-app attestation for live capture / GPS integrity | Low |

> [!CAUTION]
> **Payments** introduce security, refunds, disputes, compliance, and financial risk. Not necessary to prove the core concept.

---

## 12. API Design

### Auth & KYC
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/me
PUT    /api/auth/profile
POST   /api/kyc/start                                GET  /api/kyc/status
PUT    /api/admin/kyc/:userId/review                  (manual fallback)
```

### Property (Seller)
```
POST   /api/properties                                Create listing
GET    /api/properties/mine                           Seller's properties
GET    /api/properties/:id                            Property details
PUT    /api/properties/:id                            Update (DRAFT/CORRECTION_REQUIRED only for material fields)
POST   /api/properties/:id/submit                     Submit for verification
POST   /api/properties/:id/withdraw                   Withdraw listing
POST   /api/properties/:id/change-request             Material change on VERIFIED listing → new cycle
POST   /api/properties/:id/documents                  Upload document (creates version 1)
PUT    /api/properties/:id/documents/:docId            Replace document (creates new version)
GET    /api/properties/:id/documents/:docId/versions   Document version history
GET    /api/documents/versions/:id/url                 Signed URL (audited, authorized)
POST   /api/properties/:id/images                     Upload images
```

### Verification (Supervisor)
```
GET    /api/verification/queue                         Risk-sorted queue
GET    /api/verification/property/:id                  Property verification details
POST   /api/verification/property/:id/review           Submit review decision
GET    /api/verification/property/:id/flags            Get flags
PUT    /api/verification/flags/:id/resolve             Resolve a flag
GET    /api/verification/property/:id/risk             Risk assessment
PUT    /api/verification/documents/:versionId/abstract  Key/confirm document fields
POST   /api/verification/property/:id/suspend          Suspend (reason required)
```

### Inspection (Supervisor)
```
POST   /api/inspections                                Schedule
GET    /api/inspections/mine                           Assigned inspections
GET    /api/inspections/:id                            Details
PUT    /api/inspections/:id/start                      Start
PUT    /api/inspections/:id/evidence/:evidenceId        Idempotent evidence upload
POST   /api/inspections/:id/sync                       Offline sync manifest
PUT    /api/inspections/:id/complete                   Complete with recommendation
```

### Buyer
```
GET    /api/buyer/search                               Search (PostGIS radius, excludes EXPIRED)
GET    /api/buyer/properties/:id                       Verified property detail
GET    /api/buyer/properties/:id/nearby                Nearby facilities (with source + freshness)
GET    /api/buyer/properties/:id/passport              Trust Passport (current version)
GET    /api/buyer/properties/:id/passport/versions      All passport versions
POST   /api/buyer/site-visits                          Request site visit
PUT    /api/buyer/site-visits/:id/cancel
POST   /api/buyer/enquiries                            Send enquiry
POST   /api/buyer/reports                              Submit report (1 open per buyer per property)
```

### Seller (interactions)
```
GET    /api/seller/enquiries                           Received enquiries
PUT    /api/seller/enquiries/:id/reply
GET    /api/seller/site-visits                         Received visit requests
PUT    /api/seller/site-visits/:id/confirm
PUT    /api/seller/site-visits/:id/decline
POST   /api/seller/reports/:id/response                Respond to report (redacted copy)
```

### Supervisor (reports)
```
GET    /api/supervisor/reports                         Report queue
GET    /api/supervisor/reports/:id
PUT    /api/supervisor/reports/:id/triage              Dismiss or open investigation
PUT    /api/supervisor/reports/:id/assign
PUT    /api/supervisor/reports/:id/resolve             Resolution + substantiated flag
```

### Public (no auth)
```
GET    /api/public/passports/:qrToken                  QR verification — rate-limited, short cache TTL
```

### Admin
```
GET    /api/admin/users                PUT /api/admin/users/:id
GET    /api/admin/config               PUT /api/admin/config         (validity months, high-value threshold, audit %, GPS caps)
GET    /api/audit                      GET /api/audit/verify-chain
```

### Notifications
```
GET    /api/notifications              PUT /api/notifications/:id/read
```

### Location
```
GET    /api/locations/districts
GET    /api/locations/districts/:id/taluks
```

---

## 13. Frontend Pages & Components

### Page Map

```mermaid
graph TD
    A["Landing Page /"] --> B["Login /login"]
    A --> C["Register /register"]
    B --> D{"Role?"}
    D -->|Seller| E["Seller Dashboard /seller"]
    D -->|Supervisor| F["Supervisor Dashboard /supervisor"]
    D -->|Buyer| G["Buyer Search /buyer"]
    D -->|Admin| H["Admin Dashboard /admin"]
    
    E --> E1["Add Property /seller/add"]
    E --> E2["My Listings /seller/listings"]
    E --> E3["Enquiries /seller/enquiries"]
    E --> E4["Site Visits /seller/visits"]
    E --> E5["Report Response /seller/reports/:id"]
    
    F --> F1["Verification Queue /supervisor/queue"]
    F --> F2["Property Review + Abstract Form /supervisor/review/:id"]
    F --> F3["Inspection Form /supervisor/inspect/:id"]
    F --> F4["Audit Logs /supervisor/audit"]
    F --> F5["Report Queue /supervisor/reports"]
    
    G --> G1["Property Detail /buyer/property/:id"]
    G --> G2["Compare /buyer/compare"]
    G --> G3["My Visits /buyer/visits"]
    G --> G4["Report Issue /buyer/report/:id"]

    H --> H1["Users /admin/users"]
    H --> H2["Config /admin/config"]
    H --> H3["Audit Viewer /admin/audit"]
    H --> H4["Chain Verify /admin/chain-verify"]
    
    X["QR Scan /public/passport/:qrToken"]
```

> [!NOTE]
> Offers (`/buyer/offers`) are Phase 7 — not built in MVP. Remove from MVP page map if not yet implemented.

### Key Components

| Component | Description |
|-----------|-------------|
| `<MapView>` | Leaflet map with keyed tile provider, satellite toggle, 1/2/5 km radius rings, © attribution |
| `<PropertyCard>` | Image, price, area (with unit), location, verification badge |
| `<VerificationBadge>` | Green/yellow/red badge: Physically Verified / Digitally Verified / Pending |
| `<TrustPassportView>` | Coverage checklist + NOT_COVERED section + timeline per version + QR |
| `<DocumentViewer>` | Preview via signed URL (audited); version history dropdown |
| `<DocumentAbstractForm>` | Supervisor keys area/unit, survey no., owner names, date per document |
| `<NearbyFacilitiesPanel>` | Category cards with straight-line distance, source, freshness, © OSM |
| `<StatusTimeline>` | Vertical timeline of VerificationEvents per passport version |
| `<FlagCard>` | Flag with severity, details, confirmed/unconfirmed badge, resolve action |
| `<RiskBadge>` | LOW/MEDIUM/HIGH/CRITICAL indicator |
| `<InspectionChecklist>` | Observation-worded items with GPS accuracy display |
| `<CompareTable>` | Side-by-side factual attributes (no scoring) |
| `<ReportForm>` | Buyer report submission |
| `<SellerHistory>` | Verified listings count + issues upheld after verification only |
| `<ReportResponseForm>` | Seller responds to redacted report |

---

## 14. Verification State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Seller creates
    DRAFT --> SUBMITTED: Seller submits
    DRAFT --> WITHDRAWN: Seller withdraws
    SUBMITTED --> AUTO_SCREENING: System starts checks
    AUTO_SCREENING --> UNDER_REVIEW: Passes screening
    AUTO_SCREENING --> CORRECTION_REQUIRED: Missing required documents only
    UNDER_REVIEW --> CORRECTION_REQUIRED: Supervisor requests correction
    UNDER_REVIEW --> INSPECTION_SCHEDULED: Supervisor schedules inspection
    UNDER_REVIEW --> VERIFIED: Supervisor approves (guards pass)
    UNDER_REVIEW --> REJECTED: Supervisor rejects
    CORRECTION_REQUIRED --> SUBMITTED: Seller resubmits (new cycle)
    CORRECTION_REQUIRED --> WITHDRAWN: Seller withdraws
    CORRECTION_REQUIRED --> REJECTED: Supervisor rejects
    INSPECTION_SCHEDULED --> INSPECTION_IN_PROGRESS: Supervisor starts
    INSPECTION_SCHEDULED --> UNDER_REVIEW: Cancel / reschedule
    INSPECTION_IN_PROGRESS --> UNDER_REVIEW: Recommendation recorded
    VERIFIED --> SUSPENDED: Supervisor suspends (reason required)
    VERIFIED --> EXPIRED: Expiry job (past expiresAt)
    VERIFIED --> SOLD: Transaction completed
    VERIFIED --> UNDER_REVIEW: Approved change request (new cycle)
    SUSPENDED --> UNDER_REVIEW: Re-verification triggered
    SUSPENDED --> REJECTED: Supervisor rejects
    EXPIRED --> UNDER_REVIEW: Seller renews (new cycle)
    EXPIRED --> WITHDRAWN: Seller withdraws
```

### Key Design Decisions

1. **Flags never change status by themselves.** The only automatic `AUTO_SCREENING → CORRECTION_REQUIRED` is a deterministic completeness failure (missing required documents).
2. **Only VERIFIED listings are public.** Suspension only applies to VERIFIED.
3. **All decisions from UNDER_REVIEW.** Inspections end by returning to UNDER_REVIEW with a recorded recommendation. One decision point where independence rules apply.
4. **CRITICAL risk on unverified listings** = escalation to senior queue, not a status change.

### Transition Guards

```javascript
const VALID_TRANSITIONS = {
  DRAFT:                  ['SUBMITTED', 'WITHDRAWN'],
  SUBMITTED:              ['AUTO_SCREENING'],
  AUTO_SCREENING:         ['UNDER_REVIEW', 'CORRECTION_REQUIRED'],
  UNDER_REVIEW:           ['CORRECTION_REQUIRED', 'INSPECTION_SCHEDULED', 'VERIFIED', 'REJECTED'],
  CORRECTION_REQUIRED:    ['SUBMITTED', 'WITHDRAWN', 'REJECTED'],
  INSPECTION_SCHEDULED:   ['INSPECTION_IN_PROGRESS', 'UNDER_REVIEW'],
  INSPECTION_IN_PROGRESS: ['UNDER_REVIEW'],
  VERIFIED:               ['SUSPENDED', 'EXPIRED', 'SOLD', 'UNDER_REVIEW'],
  SUSPENDED:              ['UNDER_REVIEW', 'REJECTED'],
  EXPIRED:                ['UNDER_REVIEW', 'WITHDRAWN'],
  REJECTED:               [],
  WITHDRAWN:              [],
  SOLD:                   [],
};

const GUARDS = {
  'AUTO_SCREENING->CORRECTION_REQUIRED': ctx =>
    ctx.screening.onlyMissingRequiredDocs,

  'UNDER_REVIEW->VERIFIED': ctx =>
    ['SUPERVISOR', 'SENIOR_SUPERVISOR'].includes(ctx.actor.role) &&
    ctx.actor.id !== ctx.property.sellerId &&
    ctx.requiredDocsPresent &&
    ctx.currentDocVersionsReviewed &&                    // Current versions, not any old version
    ctx.unresolvedFlags.every(f => !['HIGH', 'CRITICAL'].includes(f.severity)) &&
    (!ctx.inspectionReasons.length || ctx.hasApprovedInspectionForVersion) &&
    (!['HIGH', 'CRITICAL'].includes(ctx.risk.level) || ctx.actor.id !== ctx.inspectorId) &&
    (ctx.risk.level !== 'CRITICAL' || ctx.actor.role === 'SENIOR_SUPERVISOR'),

  'VERIFIED->SUSPENDED': ctx =>
    !!ctx.reason && isSupervisorOrAbove(ctx.actor),
};
```

### Mandatory Inspection Rules

Inspection is evaluated **separately from risk level** (risk drives queue priority and review depth; these rules can force an inspection at any level):

```javascript
function inspectionReasons(property, ctx, cfg) {
  const r = [];
  if (['HIGH', 'CRITICAL'].includes(ctx.risk.level))         r.push('RISK_HIGH_OR_CRITICAL');
  if (ctx.cycleHasConfirmedHighFlag)                         r.push('CONFIRMED_MISMATCH');
  if (ctx.seller.verifiedListingCount === 0)                 r.push('FIRST_LISTING');
  if (['BUYER_REPORT', 'SUSPENSION_RECOVERY'].includes(ctx.cycleReason))
                                                              r.push('REVERIFICATION');
  if (property.listingPrice >= cfg.highValueThreshold)       r.push('HIGH_VALUE');
  // Deterministic sampling so resubmitting cannot "re-roll" the audit lottery
  if (hashToPercent(property.id + ':' + property.currentCycle) < cfg.randomAuditPercent)
                                                              r.push('RANDOM_AUDIT');
  return r;
}
```

### Cycle Rule
Every resubmission, approved change request, or re-verification **increments `Property.currentCycle`**. Physical coverage from an earlier cycle does **not** carry over unless a supervisor records an explicit carry-forward with a reason.

---

## 15. Risk Assessment Engine

```mermaid
flowchart TD
    A["Property Submitted"] --> B["Risk Assessment Engine"]
    B --> C["Seller Signals"]
    B --> D["Document Signals"]
    B --> E["Location Signals"]
    B --> F["Duplicate Signals"]
    B --> G["History Signals"]
    C --> H["Internal Multi-Factor Evaluator"]
    D --> H
    E --> H
    F --> H
    G --> H
    H --> I["Floor & Hard-Gate Rules (can only raise)"]
    I --> J{"Categorical Risk Level"}
    J -->|LOW| K["Standard Review + Document Screening"]
    J -->|MEDIUM| L["Enhanced Review + Supervisor Abstract Cross-Check"]
    J -->|HIGH| M["Mandatory Physical Site Inspection"]
    J -->|CRITICAL| N["Dual Review + Senior Supervisor Sign-off"]
```

### Categorical, Reason- & Action-Based Risk Assessment

> [!IMPORTANT]
> **No Numeric Score Exposing in Any UI.**
> To avoid false precision and confusion, **never expose a numeric score like `Risk Score: 73/100`** — not to buyers, and **not to supervisors** in the operational portal.
>
> The Supervisor Portal presents an actionable, explainable card:
> ```
> ┌────────────────────────────────────────────────────────────────────────┐
> │ ⚠️ RISK ASSESSMENT: HIGH                                               │
> │                                                                        │
> │ Primary Reasons:                                                       │
> │  • First-time seller (0 verified listings on platform)                 │
> │  • Area discrepancy (12% variance between Sale Deed and listing)       │
> │  • Location pin proximity warning (<15m from existing parcel pin)      │
> │                                                                        │
> │ Required Operational Actions:                                          │
> │  • 📍 Mandatory on-ground physical inspection before verification       │
> │  • 🔍 Supervisor manual cross-check of parent survey number             │
> └────────────────────────────────────────────────────────────────────────┘
> ```

### Internal Evaluation with Bands & Floor Rules

Internal threshold math is an implementation detail used solely to map multi-factor signals into categorical risk bands. Floor rules guarantee that high-risk signals immediately trigger necessary guardrails:

```javascript
// Internal threshold calculation maps into discrete operational bands
const WEIGHTS = { seller: 0.25, document: 0.25, location: 0.20, duplicate: 0.20, history: 0.10 };
const internalIndex = Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * signals[k], 0);

let level = internalIndex < 25 ? 'LOW' : internalIndex < 50 ? 'MEDIUM' : internalIndex < 75 ? 'HIGH' : 'CRITICAL';

// FLOORS & HARD GATES — can only raise the risk level, never lower it
if (hasUnresolved('CRITICAL'))         level = max(level, 'CRITICAL');
if (hasUnresolved('HIGH'))             level = max(level, 'HIGH');
if (duplicateConfirmedBySupervisor)    level = max(level, 'CRITICAL');
if (seller.kycStatus !== 'VERIFIED')   level = max(level, 'MEDIUM');

// Structured reasons & mandated actions returned for Supervisor UI
const primaryReasons = extractRiskReasons(signals, unresolvedFlags);
const mandatoryActions = determineMandatoryActions(level, primaryReasons, property);
```

### Signal Definitions & Factor Rules

| Category | Evaluated Factors | Operational Impact |
|----------|-------------------|--------------------|
| **Seller** | New seller (0 verified listings), unverified KYC, multiple rapid submissions, substantiated reports | New seller triggers `FIRST_LISTING` inspection rule; unverified KYC floors at `MEDIUM` |
| **Document** | Missing required documents (per property-type policy), abstract mismatches, low OCR confidence, unreadable scans | Area/name/survey mismatches raise severity flags |
| **Location** | Pin inconsistent with declared district/taluk/pincode; pin within ~10m of existing listing (PostGIS) | Proximity triggers manual parcel duplication check. (Do NOT penalize remote rural areas for sparse OSM data) |
| **Duplicate** | Duplicate detection matrix (survey + khata + layout site matches) | Same survey + site number raises `DUPLICATE_LISTING` HIGH/CRITICAL |
| **History** | Resubmission count, repeated correction on same field, prior unresolved flags | 1 resolved correction: nominal (+5 internally); repeated corrections: +15 |

---

## 16. AI-Assisted Verification & Fraud Detection Pipeline

> [!IMPORTANT]
> **Automated checks, human decisions.** In buyer-facing text and the passport timeline, say "automated checks". The "AI-assisted" label is for internal documentation.

### OCR Evaluation Metrics

To move beyond "it works" to **"we measured how well it works"**, the following evaluation metrics are tracked for every OCR provider and reported in the admin dashboard. This makes the AI component academically rigorous and defensible:

| Metric | Definition | Target | Measurement Method |
|--------|-----------|--------|--------------------|
| **Field Extraction Accuracy** | % of fields correctly extracted vs supervisor-confirmed ground truth | > 85% (Tesseract MVP), > 95% (Vision) | Compare `ocrExtracted` fields against confirmed `DocumentAbstract.fields` per document |
| **Kannada OCR Accuracy** | % of Kannada-script fields correctly extracted (including numeral normalization ೦–೯ → 0–9) | > 75% (Tesseract MVP) | Subset analysis on `language = 'kn'` or `'mixed'` documents |
| **Mismatch Detection Precision** | Of all flags raised by automated consistency checks, % that were confirmed by supervisor as genuine issues | > 80% | `VerificationFlag` where `sourceConfirmed = true` AND `resolved = true` ÷ total auto-raised flags |
| **Mismatch Detection Recall** | Of all genuine mismatches found (including those caught only by supervisor), % that automation also caught | > 70% | Flags raised by automation ÷ (automation flags + supervisor-only-discovered flags) |
| **False Positive Rate** | % of auto-raised flags that supervisor dismissed as non-issues | < 20% | Flags resolved with no correction required ÷ total auto-raised flags |
| **False Negative Rate** | % of genuine issues missed by automation but caught by supervisor | < 30% | Supervisor-only flags ÷ total confirmed flags |
| **OCR Confidence Threshold** | Minimum confidence below which fields are left blank for manual entry | 0.60 (configurable) | Tuned via precision/recall tradeoff on validation set |
| **Human Correction Rate** | % of OCR-prefilled fields that supervisor modified before confirming | Track trend ↓ | Modified fields ÷ total prefilled fields per document type |
| **Processing Time per Document** | Wall-clock time from upload to OCR completion | < 30 seconds | `ocrStatus` transition timestamp delta |

> [!TIP]
> **Evaluation Workflow:** After each verification cycle, the system automatically compares OCR-extracted fields against supervisor-confirmed abstracts. This creates a growing ground-truth dataset that can be used to:
> 1. Tune confidence thresholds per document type
> 2. Measure provider-level accuracy (Tesseract vs Google Vision)
> 3. Identify document types where OCR consistently underperforms (triggering manual-first workflow)
> 4. Generate an **OCR Performance Report** in the admin dashboard (Phase 4)

### MVP (Phase 2): Supervisor-Keyed Abstracts + Consistency Engine

```mermaid
flowchart LR
    A["Document Upload"] --> B["Supervisor views document"]
    B --> C["Keys fields into DocumentAbstract"]
    C --> D["Consistency Engine"]
    D --> E{"Listing vs Abstract"}
    E -->|Match within tolerance| F["✅ Pass"]
    E -->|Mismatch| G["⚠️ Flag for Supervisor"]
```

### Phase 4: OCR Pre-fills Abstracts

```mermaid
flowchart LR
    A["Document Upload"] --> B["OCR Service Interface"]
    B --> C["Field Extraction (eng+kan)"]
    C --> D["Pre-fill DocumentAbstract"]
    D --> E["Supervisor confirms / corrects"]
    E --> F["Consistency Engine"]
```

### Area Comparison (with unit conversion + tolerance)

```javascript
const SQFT_PER = { SQ_FT: 1, SQ_M: 10.7639, GUNTA: 1089, ACRE: 43560, CENT: 435.6 };
const toSqFt = (v, unit) => v * SQFT_PER[unit];

function compareArea(listingSqFt, docValue, docUnit, cfg = { okPct: 3, highPct: 10 }) {
  const diff = Math.abs(toSqFt(docValue, docUnit) - listingSqFt) / listingSqFt * 100;
  if (diff <= cfg.okPct) return { ok: true };
  return { ok: false, severity: diff > cfg.highPct ? 'HIGH' : 'MEDIUM', diffPct: diff };
}
```

### Owner-Name Comparison

Compare document owner names against `registeredOwnerNames` (declared by seller), **NOT** against `seller.fullName`. Handle the seller's relationship via `sellerRelationship` + supporting documents.

- Normalize: lowercase, strip honorifics (Sri, Smt, Mr, Mrs), punctuation, expand initials
- Compare token sets with fuzzy score (Jaro-Winkler) and allow Kannada↔English transliteration variants
- Result tiers: **MATCH** (no flag) · **PARTIAL** (MEDIUM, supervisor decides) · **MISMATCH** (HIGH)

### Duplicate Detection Matrix

| Match | Flag |
|-------|------|
| Same khata number + PID | DUPLICATE_LISTING HIGH → CRITICAL if supervisor confirms |
| Same survey no. + layout + site number | DUPLICATE_LISTING HIGH |
| Same survey no. only, different site number | No flag (shared parent survey); informational |
| Same document hash, different seller | DUPLICATE_DOCUMENT HIGH |
| Same document hash, same seller, different property | LOW (shared layout approval etc.) |
| Perceptual image hash match with another listing | SUSPICIOUS_IMAGE MEDIUM |
| Same property relisted by same seller after WITHDRAWN | Excluded from all rules |

---

## 17. GIS & Nearby Facilities Engine

### Map Architecture

```
┌──────────────────────────────────┐
│         Leaflet Map              │
│  ┌─────────────────────────┐     │
│  │ Base Layer: Keyed tiles │     │
│  │ Satellite: MapTiler     │     │
│  │ Property Markers        │     │
│  │ Nearby Facility Markers │     │
│  │ 1 / 2 / 5 km radius    │     │   ← MVP; real isochrones in Phase 7
│  │ Boundary Polygon (opt.) │     │
│  │ © OpenStreetMap contrib │     │
│  └─────────────────────────┘     │
└──────────────────────────────────┘
```

### Facility Queries (Overpass)

Query `nwr[...](around:R,lat,lon); out center;` — use `r.center.lat / r.center.lon` when `r.lat` is absent (ways/relations like hospitals and schools have no direct lat/lon).

```javascript
const FACILITY_QUERIES = {
  HOSPITAL:        '["amenity"="hospital"]',
  CLINIC:          '["amenity"~"^(clinic|doctors)$"]',
  PHARMACY:        '["amenity"="pharmacy"]',
  SCHOOL:          '["amenity"="school"]',
  COLLEGE:         '["amenity"~"^(college|university)$"]',
  MARKET:          '["amenity"="marketplace"]',
  SUPERMARKET:     '["shop"="supermarket"]',
  BUS_STOP:        '["highway"="bus_stop"]',
  RAILWAY_STATION: '["railway"="station"]',
  BANK_ATM:        '["amenity"~"^(bank|atm)$"]',
  POLICE_STATION:  '["amenity"="police"]',
  FIRE_STATION:    '["amenity"="fire_station"]',
  PARK:            '["leisure"="park"]',
  GYM:             '["leisure"="fitness_centre"]',
  RESTAURANT:      '["amenity"="restaurant"]',
  PETROL_PUMP:     '["amenity"="fuel"]',
  POST_OFFICE:     '["amenity"="post_office"]',
};
```

### Caching, Attribution & Travel Time Distinction

> [!WARNING]
> **Straight-Line Distance ≠ Travel Time.**
> A 1.5 km straight-line radius does **NOT** equal 15 minutes of travel time due to actual road layout, railway crossings, dead ends, and Karnataka urban traffic congestion.
> - **MVP Implementation:** Strictly display **factual straight-line radial distances** with clear labels and data freshness:
>   `🏥 Manipal Hospital — 1.4 km (straight-line) | Source: OSM | Data refreshed: 5 days ago`
>   `🏫 Vidyashilp Academy — 1.1 km (straight-line) | Source: OSM | Data refreshed: 5 days ago`
>   `🛒 APMC Yard Market — 800 m (straight-line) | Source: OSM | Data refreshed: 5 days ago`
> - **Phase 7 Post-MVP (True 15-Minute Accessibility):** Do not pretend circular radius rings represent travel time. In Phase 7, integrate a real routing engine (OSRM / Valhalla / Google Directions API) to render:
>   - True travel times: `🚗 ~8 min driving`, `🚶 ~18 min walking`
>   - Real network-based polygon isochrones (15-min commute contours) instead of circular rings.

- Run Overpass queries as **async background jobs** with exponential backoff, never in user request handlers
- Respect Overpass usage policies; cache aggressively in `NearbyFacility` (30-day refresh cycle)
- Show **© OpenStreetMap contributors** on both Leaflet map and facility cards
- Do not use the public OSM tile server for production; use a keyed vector/raster provider (e.g. MapTiler)

---

## 18. Physical Site Inspection Workflow

### Operational Model: Online MVP vs Phase 5 Offline

> [!IMPORTANT]
> **Keep MVP Focused on Online Inspection:**
> - **MVP (Phases 1–3):** Standard **online mobile web flow**. The field supervisor visits the property with an active cellular connection, uses the browser's Geolocation API to record GPS coordinates with accuracy, uploads photos directly, completes the observation checklist, and submits for immediate server validation.
> - **Phase 5 (Hardening):** Offline PWA capabilities with encrypted IndexedDB (AES-GCM), background synchronization queue, and tamper-resistant storage for remote rural pockets where cellular coverage is unavailable. **Do not let offline encryption delay the MVP launch.**

### Supervisor Workload, Geographic Assignment & Conflict-of-Interest (COI) Controls

For statewide scaling across Karnataka's 31 districts, inspections are distributed via a structured governance pipeline:

```mermaid
flowchart TD
    A["Inspection Scheduled"] --> B["District / Taluk Geographic Proximity Match"]
    B --> C["Supervisor Availability Check (Active & On-Duty)"]
    C --> D["Workload Balancing (Max 5 active inspections per supervisor)"]
    D --> E{"Conflict of Interest (COI) Gate"}
    E -->|Self-Listing or Declared Conflict| F["❌ Block & Auto-Reroute to Next Eligible Supervisor"]
    E -->|Clear of Conflict + COI Affirmed| G["✅ Inspection Assigned"]
```

#### Programmatic Conflict of Interest (COI) Rules:
1. **Self-Listing Prohibition (Hard Gate):** A supervisor is programmatically blocked from inspecting, reviewing, or approving any property they submitted or have an agency/brokerage interest in (`supervisorId !== sellerId`).
2. **Declared Conflict Check:** Before accepting an assignment, the supervisor must review the declared owners (`registeredOwnerNames`) and affirm non-conflict (`coiAffirmedAt`). If any personal, family, or financial association exists, the supervisor marks `conflictDeclared = true` and the assignment is automatically rerouted.
3. **Dual-Person Rule for Elevated Risk:** For `HIGH` and `CRITICAL` risk properties, the **Field Inspector** who visits the site and the **Final Approver** who signs off on `VERIFIED` status **must be two distinct individuals**.
4. **Collusion & Pairing Anomaly Tracking:** An automated weekly admin report flags repeated pairings between specific supervisors and sellers to prevent favoritism.

---

### GPS Accuracy Validation

The tolerance accounts for GPS accuracy **and** parcel size, with a cap:

```javascript
function validateInspectionLocation(inspection, property, cfg = { maxAccuracyM: 30, marginM: 20, capM: 300 }) {
  const acc = Number(inspection.gpsAccuracyM);
  if (!(acc > 0))
    return { ok: false, code: 'MISSING_ACCURACY', note: 'GPS accuracy not recorded' };
  if (acc > cfg.maxAccuracyM)
    return { ok: false, code: 'ACCURACY_TOO_LOW', note: `Accuracy ${acc}m exceeds ${cfg.maxAccuracyM}m — retake outdoors` };

  const areaM2 = Number(property.areaInSqFt) / 10.7639;
  const parcelRadiusM = Math.sqrt(areaM2 / Math.PI);
  const toleranceM = Math.min(parcelRadiusM + acc + cfg.marginM, cfg.capM);
  const distanceM = haversineDistance(
    inspection.gpsLatitude, inspection.gpsLongitude,
    property.latitude, property.longitude
  );
  return {
    ok: distanceM <= toleranceM,
    code: distanceM <= toleranceM ? 'OK' : 'TOO_FAR',
    distanceM, toleranceM, gpsAccuracyM: acc,
  };
}
// Example: 1,000 sq ft plot, accuracy 4m → tolerance ≈ 5 + 4 + 20 = 29m; 7m distance passes.
```

Each evidence photo's GPS must also be within the same tolerance of the inspection point.

### Inspection Checklist

> [!NOTE]
> Items describe **supervisor observations**, not legal conclusions. Browsers cannot guarantee live capture, and GPS can be spoofed. `captureMethod` is self-reported. Native-app attestation is a Phase 7 hardening step.

```json
{
  "boundaries_visible": {
    "label": "Property boundaries appear clearly visible during inspection",
    "type": "boolean"
  },
  "access_road": {
    "label": "Access road exists and appears usable",
    "type": "boolean"
  },
  "road_width_matches": {
    "label": "Road width appears consistent with listing",
    "type": "boolean"
  },
  "area_appears_consistent": {
    "label": "Physical area appears consistent with listing dimensions",
    "type": "boolean"
  },
  "surroundings_match_description": {
    "label": "Surroundings appear consistent with property description",
    "type": "boolean"
  },
  "no_visible_encroachment": {
    "label": "No visible encroachment indicators observed during inspection",
    "type": "boolean"
  },
  "no_visible_dispute_signs": {
    "label": "No visible dispute/conflict indicators observed during inspection",
    "type": "boolean"
  },
  "utilities_observed": {
    "label": "Water/electricity utilities appear available in the area",
    "type": "boolean"
  },
  "notes": { "label": "Additional observations", "type": "text" }
}
```

---

## 19. Offline Inspection Architecture

> [!IMPORTANT]
> **Implementation Phasing: Phase 5 (Hardening) — Non-Blocking for MVP.**
> The offline encryption architecture (AES-GCM WebCrypto, IndexedDB, and manifest-based sync) is strategically scheduled for **Phase 5**. The MVP operates in **online mobile mode**. The offline architecture is specified here so data contracts and client models remain forward-compatible without refactoring.

```mermaid
flowchart TD
    A["Supervisor opens assignment"] --> B{"Network?"}
    B -->|Yes| C["Download assignment"]
    B -->|No| C2["Use cached assignment"]
    C --> D["Go to site"]
    C2 --> D
    D --> E["Capture GPS + photos + checklist"]
    E --> F["Encrypt locally (AES-GCM via WebCrypto)"]
    F --> G{"Network?"}
    G -->|Yes| H["Sync now"]
    G -->|No| I["Queue + show Sync button"]
    I --> J["Online event / user taps Sync"]
    J --> H
    H --> K["Manifest-based idempotent sync"]
    K --> L["Server validates, stores, acknowledges"]
```

### Implementation Details

| Aspect | Detail |
|--------|--------|
| **Encryption** | Derive AES-GCM key via WebCrypto from a field PIN (PBKDF2 with high iteration count). Store only salt + verifier, never the key. Lock after inactivity. |
| **Local storage** | IndexedDB via `idb`/`localforage`. Require PWA install (Add to Home Screen); call `navigator.storage.persist()`. |
| **Photo sizing** | Resize to 1600px long edge, JPEG q≈0.8. Warn if free space is low. |
| **Sync protocol** | Client generates UUID per evidence item + `sessionId`. POST `/inspections/:id/sync` sends manifest; server returns missing IDs. Each item via PUT `/inspections/:id/evidence/:evidenceId` (same ID twice = no-op, retryable). Inspection completes only when all items acknowledged. |
| **Timestamps** | Store `clientCapturedAt` (untrusted device clock) and `serverReceivedAt`. Flag large clock skew. |
| **Sync trigger** | Visible "Sync now" button + `online` event + app foreground. Background Sync is Chromium-only, so don't rely on it alone. |
| **PWA shell** | Build Phase 2 inspection form as an offline-capable PWA shell; Phase 5 adds encryption and sync. |

---

## 20. Land Trust Passport

### Evidence-Based Verification Coverage

> [!WARNING]
> **No numeric score.** No "90/100", no calculated trust score. The internal risk score (§15) is for supervisors only and never appears in the passport or buyer-facing UI.

### Evidence Freshness Lifecycle & Component Breakdown

Rather than a static one-time verification stamp, the Trust Passport distinguishes between four operational freshness states per component:

| Freshness Tier | Criteria | Passport Disclosure |
|----------------|----------|---------------------|
| **CURRENT** | Evidence verified within standard active window (<90 days from oldest required document issue date for docs/EC; <180 days for inspection; <30 days for GIS) | 🟢 Current |
| **AGING** | Approaching re-verification threshold (90–180 days from oldest document issue date for docs; 180–365 days for inspection) | 🟡 Aging (re-check recommended) |
| **RE_VERIFICATION_DUE**| Threshold crossed (>180 days since oldest document issue date or on-ground inspection; triggers automated notification & re-verification task) | 🟠 Re-verification Due (component flagged) |
| **EXPIRED** | Full passport validity elapsed (>12 months without cycle renewal) | 🔴 Expired (excluded from active search) |

### Coverage & Freshness Generation

```javascript
function generatePassportVersion(property, passport, cfg) {
  const v = passport.currentVersion;
  const active = property.documents.filter(d => d.isActive);
  const required = getRequiredDocTypes(property); // Queries DocumentRequirementRule table
  const currentVersions = active.map(d => d.versions.find(x => x.version === d.currentVersion));
  const reviewsThisVersion = property.verifications.filter(x => x.passportVersion === v);
  const flags = reviewsThisVersion.flatMap(x => x.flags);

  const carry = passport.events.find(e =>
    e.eventType === 'PHYSICAL_CARRIED_FORWARD' && e.version === v);

  const coverage = {
    sellerIdentityChecked:      property.seller.kycStatus === 'VERIFIED',
    requiredDocumentsReviewed:  required.every(t => active.some(d => d.docType === t)) &&
                                currentVersions.every(x => reviewedInVersion(x, v)),
    documentFieldsCrossChecked: reviewsThisVersion.some(x => x.type === 'CONSISTENCY_CHECK') &&
                                flags.every(f => f.resolved || f.severity === 'LOW'),
    locationPinChecked:         reviewsThisVersion.some(x =>
                                  x.type === 'LOCATION_CHECK' && x.outcomePassed),
    sitePhysicallyInspected:    property.inspections.some(i =>
                                  i.status === 'COMPLETED' && i.recommendation === 'APPROVE' &&
                                  i.passportVersion === v) || !!carry,
  };

  const digitalDone = coverage.sellerIdentityChecked && coverage.requiredDocumentsReviewed &&
                      coverage.documentFieldsCrossChecked && coverage.locationPinChecked;

  // Granular component-level freshness calculation
  const latestInspection = property.inspections.filter(i => i.status === 'COMPLETED').sort((a,b) => b.visitedAt - a.visitedAt)[0];
  const inspectionAgeDays = latestInspection ? daysBetween(latestInspection.visitedAt, new Date()) : 999;
  
  // Legal documents freshness: Measured from the OLDEST required document's issue date
  // (from DocumentAbstract.fields.date.value), NOT property.verifiedAt.
  // This prevents an Encumbrance Certificate or Pahani issued months before verification
  // from falsely showing as CURRENT. Fallback to uploadedAt or verifiedAt if abstract date unkeyed.
  const reqVersions = currentVersions.filter(dv => {
    const parentDoc = active.find(d => d.id === dv.documentId);
    return parentDoc && required.includes(parentDoc.docType);
  });

  const docIssueDates = reqVersions.map(dv => {
    const issueDateStr = dv.abstract?.fields?.date?.value;
    return issueDateStr ? new Date(issueDateStr) : (dv.uploadedAt || property.verifiedAt);
  }).filter(Boolean);

  const oldestDocDate = docIssueDates.length > 0
    ? new Date(Math.min(...docIssueDates.map(d => d.getTime())))
    : (property.verifiedAt || new Date());

  const docAgeDays = daysBetween(oldestDocDate, new Date());

  const freshnessBreakdown = {
    legalDocuments:      docAgeDays < cfg.docCurrentDays    ? 'CURRENT'
                       : docAgeDays < cfg.docAgingDays      ? 'AGING'
                       :                                      'RE_VERIFICATION_DUE',
    // Default cfg: docCurrentDays=90, docAgingDays=180 (measured from oldest doc issue date)
    physicalInspection:  inspectionAgeDays <= cfg.inspCurrentDays ? 'CURRENT'
                       : inspectionAgeDays <= cfg.inspAgingDays   ? 'AGING'
                       :                                            'RE_VERIFICATION_DUE',
    // Default cfg: inspCurrentDays=180, inspAgingDays=365
    locationFacilities:  'CURRENT', // Refreshed every 30 days via background OSM job
  };

  return {
    version: v,
    digitalVerificationStatus:  digitalDone ? 'COMPLETED' : 'IN_PROGRESS',
    physicalVerificationStatus: coverage.sitePhysicallyInspected ? 'COMPLETED' : 'NOT_STARTED',
    freshnessBreakdown,
    counts: {
      documentsSubmitted: active.length,
      documentsReviewed: currentVersions.filter(x => reviewedInVersion(x, v)).length,
      flagsRaised: flags.length,
      flagsResolved: flags.filter(f => f.resolved).length,
      inspectionsCompleted: property.inspections
        .filter(i => i.status === 'COMPLETED' && i.passportVersion === v).length,
    },
    verifiedAt: property.verifiedAt ?? null,
    expiresAt: property.verifiedAt
      ? addMonths(property.verifiedAt, cfg.validityMonths) : null,
    coverage,
    notCovered: NOT_COVERED,
  };
}
```

### NOT_COVERED Section (always rendered)

```javascript
const NOT_COVERED = [
  'Legal title or the full chain of ownership',
  'Court litigation or pending-case search',
  'Boundary survey by a licensed surveyor',
  'Encumbrances after the date of the submitted Encumbrance Certificate',
  'Tax or dues accrued after the submitted receipts',
  'Future acquisition, land-use or zoning changes',
];
```

### Passport Visual Layout

```
╔══════════════════════════════════════════════════╗
║           🏠 LAND TRUST PASSPORT                 ║
║  Property: KA-BLR-2026-00001                     ║
║  Yelahanka, Bangalore Urban                      ║
║  Type: Residential Plot · 1,000 sq.ft            ║
║                                                  ║
║  VERIFICATION COVERAGE (v2)                      ║
║  ──────────────────────────                      ║
║  ✅ Seller identity checked                      ║
║  ✅ Required documents reviewed (4 submitted)    ║
║  ✅ Documents cross-checked with listing          ║
║  ✅ Location pin checked                         ║
║  ✅ Site physically inspected                     ║
║                                                  ║
║  EVIDENCE FRESHNESS STATUS                       ║
║  ─────────────────────────                       ║
║  🟢 Legal Documents:     CURRENT (Reviewed Sep 29)║
║  🟢 Physical Inspection: CURRENT (Inspected Sep 29)║
║  🟢 Nearby Facilities:   CURRENT (Refreshed 5d)   ║
║                                                  ║
║  Status: 🟢 PHYSICALLY VERIFIED                  ║
║  Verification version: v2                        ║
║                                                  ║
║  📄 Documents: 4 submitted, 4 reviewed           ║
║  ⚠️  Flags: 1 raised, 1 resolved                 ║
║  📅 Last verified: 29 Sep 2026                   ║
║  📅 Re-verification due: 29 Sep 2027             ║
║                                                  ║
║  ┌────────┐                                      ║
║  │ QR     │  Scan to verify live status           ║
║  │ CODE   │                                      ║
║  └────────┘                                      ║
║                                                  ║
║  NOT COVERED BY THIS VERIFICATION                ║
║  ─────────────────────────────                   ║
║  • Legal title or the full chain of ownership    ║
║  • Court litigation or pending-case search       ║
║  • Boundary survey by a licensed surveyor        ║
║  • Encumbrances after the submitted EC date      ║
║  • Tax or dues accrued after submitted receipts  ║
║  • Future acquisition, land-use or zoning changes║
║                                                  ║
║  VERIFICATION TIMELINE (v2)                      ║
║  ● 25 Sep — Submitted by seller                  ║
║  ● 25 Sep — Automated checks passed              ║
║  ● 26 Sep — Automated review: area flag raised    ║
║  ● 27 Sep — Seller corrected area (→ v2)          ║
║  ● 28 Sep — Digital verification completed        ║
║  ● 29 Sep — Physical inspection: APPROVED         ║
║  ● 29 Sep — Trust Passport generated (v2)         ║
╚══════════════════════════════════════════════════╝
```

### Public QR Page

`GET /api/public/passports/:qrToken` — unauthenticated, rate-limited, short cache TTL.

**Returns:** propertyCode, village/taluk/district, property type, area, status, version, coverage, notCovered, verified/expiry dates.

**Does NOT return:** owner name, survey/khata/PID, or exact coordinates.

A **revoked, suspended, or expired** passport must show that status prominently.

### Background Maintenance Jobs

#### 1. Listing Expiry Job (`jobs/expiryCheck.js`)
Nightly: Checks `expiresAt < now()` on `VERIFIED` properties → transitions property and passport to `EXPIRED`. Notifies seller 30 days prior. `EXPIRED` listings are excluded from default buyer search.

#### 2. Component Freshness & Re-Verification Alert Job (`jobs/freshnessCheck.js`)
Nightly: Evaluates component freshness across all active `VERIFIED` listings.
- **Trigger & Action:** When any component reaches `RE_VERIFICATION_DUE` (e.g., >180 days since oldest document issue date or on-ground inspection):
  1. **Dispatches In-App & Email Alert to Seller:** Notifies seller that an evidence component is due for renewal (e.g. "Action Required: Update your Encumbrance Certificate or schedule an annual physical re-inspection for KA-BLR-2026-00001 to keep your Trust Passport in CURRENT standing").
  2. **Queues Supervisor Re-Verification Task:** Automatically creates a renewal task in the supervisor queue when the seller submits fresh documents or requests re-inspection.
  3. **Dynamic Passport Flag:** The public Trust Passport immediately discloses `🟠 Re-verification Due` on the specific stale component, ensuring full buyer transparency without abruptly delisting the property before its 12-month validity window expires.

---

## 21. Security, Authorization & Privacy

### RBAC Matrix

| Resource / Action | Seller | Supervisor | Senior Supervisor | Buyer | Admin |
|-------------------|--------|------------|-------------------|-------|-------|
| Create property | ✅ | ❌ | ❌ | ❌ | ❌ |
| Edit own property (draft/correction) | ✅ | ❌ | ❌ | ❌ | ❌ |
| Withdraw listing | ✅ | ❌ | ❌ | ❌ | ❌ |
| Change request (verified) | ✅ | ❌ | ❌ | ❌ | ❌ |
| View verification queue | ❌ | ✅ | ✅ | ❌ | ✅ |
| Review property | ❌ | ✅ | ✅ | ❌ | ❌ |
| Approve CRITICAL | ❌ | ❌ | ✅ | ❌ | ❌ |
| Conduct inspection | ❌ | ✅ | ✅ | ❌ | ❌ |
| Suspend property | ❌ | ✅ | ✅ | ❌ | ❌ |
| Search properties | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Trust Passport | ✅ | ✅ | ✅ | ✅ | ✅ |
| Request site visit | ❌ | ❌ | ❌ | ✅ | ❌ |
| Report property issue | ❌ | ❌ | ❌ | ✅ | ❌ |
| Investigate reports | ❌ | ✅ | ✅ | ❌ | ❌ |
| View audit logs | ❌ | ✅ (own) | ✅ (own) | ❌ | ✅ (all) |
| Manage users / config | ❌ | ❌ | ❌ | ❌ | ✅ |
| Reassign supervisors | ❌ | ❌ | ❌ | ❌ | ✅ |

### Object-Level Authorization (Policy Layer)

```javascript
// policy.js — can(user, action, resource) → boolean, deny by default
// property:edit    → owner AND status in [DRAFT, CORRECTION_REQUIRED] (material fields)
//                    | price/description anytime (audited)
// property:read    → buyers only if status == VERIFIED; owner; assigned supervisors; admin
// inspection:*     → only the assigned supervisor
// report:read      → assigned supervisor; seller gets a redacted copy
// document:url     → owner, assigned reviewers, admin (audited)
```

### Separation of Duties
- A supervisor **cannot review their own listing**
- For HIGH/CRITICAL risk, the **approver must differ from the inspector**
- Require a conflict-of-interest declaration at assignment
- 🟡 Admin report of repeated supervisor–seller pairings *(Phase 5 — deferred from MVP)*

### Lock Verified Data
After first submission, material fields (area, unit, coordinates, district/taluk/village, survey/khata/PID/site, property type, documents) can change only in DRAFT / CORRECTION_REQUIRED. On a VERIFIED listing, use `POST /api/properties/:id/change-request` which starts a new cycle (VERIFIED → UNDER_REVIEW) and hides the listing from search. Price and description edits are allowed but audited. Photos added after verification are labelled "added after verification".

### Token Security

> [!WARNING]
> **Cross-Origin Cookie Constraint:** The frontend (Vercel) and backend (Railway) are on different origins. A `SameSite=Strict` cookie will **not be sent** cross-origin. The deployment must use one of these strategies:
>
> | Strategy | Detail |
> |----------|--------|
> | **Recommended (Demo):** Shared parent domain | Deploy frontend at `app.yourproject.com` and backend at `api.yourproject.com`. Cookie set with `Domain=.yourproject.com; SameSite=Lax; Secure; HttpOnly`. |
> | **Alternative (Dev):** Same-origin proxy | Vite `proxy` config routes `/api` to Express. No cross-origin issue in development. |
> | **Fallback:** Header-based refresh | Send refresh token in `Authorization` header (stored in memory, not localStorage). Loses httpOnly protection but avoids cookie domain issues entirely. |

- **Access token:** 15 min, held in memory (not localStorage)
- **Refresh token:** httpOnly; Secure; SameSite=Lax cookie on shared parent domain, stored hashed, rotated on every use
- **MVP:** Simple rotation (old token invalidated on use). **Phase 5:** Full family-based revocation (reuse of revoked token revokes entire family)
- `POST /api/auth/logout` revokes the current refresh token (MVP) / entire family (Phase 5)

### Audit Trail (Phase 1, not Phase 5)
"Auditable" is a core pillar — hard to retrofit. Implemented from week 1:
- Append-only (DB role with no UPDATE/DELETE on AuditLog)
- Hash-chained: `row.hash = sha256(row.prevHash + canonicalJson({...}))`
- `GET /api/audit/verify-chain` recomputes and reports the first broken link

### Evidence Hashing
Hashes give **tamper detection after receipt**, not proof a photo is live or a location is genuine. Evidence is hashed on receipt (`serverHash`); mismatch with `clientHash` = corrupted/tampered in transit.

### Security Measures

```
1. JWT access tokens (15 min) + httpOnly refresh cookie on shared parent domain (SameSite=Lax; rotation; Phase 5: family revocation)
2. Passwords hashed with bcrypt (salt rounds: 12)
3. No Aadhaar/PAN numbers stored; KYC via authorized provider or supervisor review
4. CORS restricted to frontend origin
5. Helmet.js for HTTP security headers
6. Rate limiting via express-rate-limit: 100 req/min per IP, 20 req/min for auth
7. File upload: magic-byte validation, size limits (max 10MB), optional ClamAV scan
8. SQL injection prevented by Prisma parameterized queries
9. XSS prevention via React escaping + DOMPurify for user content
10. HTTPS enforced in production
11. Evidence hashed on receipt for tamper detection (not proof of live capture)
12. Offline data encrypted with AES-GCM via WebCrypto
13. Documents never served statically — signed URLs with authorization + audit
14. EXIF stripped from public listing images; kept on inspection evidence
```

### Privacy & Data Governance Module (DPDP Act 2023 Aligned)

The platform processes sensitive identity, financial, geospatial, and evidentiary data. A strict, end-to-end data governance pipeline governs every data asset:

```mermaid
flowchart LR
    A["Data Classification"] --> B["Collection Purpose"]
    B --> C["Access Control (RBAC/Policy)"]
    C --> D["Retention Period"]
    D --> E["Deletion / Archival Policy"]
    E --> F["Cryptographic Audit Trail"]
```

#### Data Classification & Governance Matrix

| Data Asset | Classification | Collection Purpose | Authorized Access | Storage & Encryption | Retention Period | Deletion / Archival Policy |
|------------|----------------|--------------------|-------------------|----------------------|------------------|---------------------------|
| **Seller Identity & KYC** | Sensitive / Confidential | Seller verification & fraud prevention (no raw Aadhaar/PAN stored) | KYC Reviewer, Admin only | Salted hash / provider reference token | Active account + 5 years (regulatory audit) | Anonymized on user account closure where permissible |
| **Property Documents** (Sale Deed, RTC, Khata, EC) | Restricted | Title claim cross-checking & consistency screening | Owner, Assigned Reviewers, Admin | Private S3/Storage bucket; signed URLs only (TTL: 15 min) | Duration of listing + 3 years active lifecycle | Hard deleted from storage 180 days after property withdrawal or permanent rejection |
| **Inspection Evidence** (GPS, Raw Photos, Field Notes) | Restricted Operational | On-ground ground-truth validation & dispute defense | Field Inspector, Assigned Supervisor, Admin | Private bucket; SHA-256 hashed on receipt | Lifetime of Trust Passport version + 5 years | Archived to cold storage after version superseded; deleted after retention window |
| **Public Trust Passport** | Public (Buyer-Safe) | Transparent property integrity discovery | Public, Buyers, QR scan (no auth required) | Public API (rate-limited, short cache TTL) | Active while listing is VERIFIED | Retained as superseded version snapshot; hidden from public search if EXPIRED/SUSPENDED |
| **Internal Risk Signals & Fraud Flags** | Confidential Internal | Operational risk triage & queue prioritization | Supervisors, Senior Supervisors, Admin | PostgreSQL encrypted at rest | Duration of property lifecycle | Accessible only to authorized compliance staff; never exposed to buyers or unredacted to sellers |
| **Buyer Reports & Grievances** | Restricted Operational | Post-verification integrity monitoring | Reporter, Assigned Supervisor, Redacted copy to Seller | Relational DB + secure attachment storage | 3 years post-resolution | Redacted attachments deleted after resolution; audit event preserved |
| **Session & Auth Tokens** | Transient Ephemeral | Session management & API security | Auth middleware only | In-memory access token (15m); SHA-256 hashed refresh token | 30 days for refresh token rotation family | Automatic purge of revoked/expired token records nightly |

#### Data Principal Rights & DPDP Procedures:
1. **Purpose-Specific Consent (`ConsentRecord`):** Granular consent logged for listing publication, document screening, and marketing contact.
2. **Right to Correction & Erasure:** Sellers can update inaccurate metadata (triggering re-verification cycle) or request account erasure upon withdrawing active listings.
3. **Breach Notification Runbook:** Structured protocol to notify the Data Protection Board of India and affected data principals within prescribed statutory timelines.

---

## 22. Karnataka Data Strategy

### Geographic Hierarchy

```
Karnataka (State)
  └── District (seeded from LGD, with lgdCode)
       e.g., Bangalore Urban, Mysuru, Dakshina Kannada (Mangaluru), Belagavi, ...
       └── Taluk (seeded from LGD, with lgdCode)
            └── Hobli
                 └── Village
                      └── Survey Number / Khata / PID / Site
```

### Configurable Document Policy Engine

Rather than hard-coding a static document list, document requirements are dynamically evaluated based on **Property Type**, **Jurisdiction**, **Ownership Relationship**, and **Conversion Status**:

```mermaid
flowchart TD
    A["Property Details (Type, Location, Relationship)"] --> B["Document Policy Engine"]
    B --> C["Jurisdiction Rules (BBMP vs Gram Panchayat)"]
    B --> D["Property-Type Specific Requirements"]
    B --> E["Ownership Contingencies (POA, Legal Heir)"]
    C & D & E --> F["Dynamic Checklist Generation"]
    F --> G["REQUIRED (Blocking)"]
    F --> H["OPTIONAL (Enhancing)"]
    F --> I["CONDITIONAL (Triggered by Flag/Field)"]
    F --> J["NOT_APPLICABLE (Omitted)"]
```

#### Dynamic Evaluation Pipeline

```javascript
function getApplicableDocumentPolicy(property) {
  const { propertyType, jurisdiction, sellerRelationship, isConverted } = property;
  
  // Base rules evaluated from database / config
  // DocumentRequirementRule rows loaded from DB, cached at startup / on admin change
  const policy = documentRequirementRules.filter(rule => 
    rule.propertyType === propertyType && 
    (rule.jurisdiction === jurisdiction || rule.jurisdiction === 'ALL')
  );

  return policy.map(rule => {
    let level = rule.requirement; // REQUIRED, OPTIONAL, NOT_APPLICABLE
    
    // Dynamic contingencies
    if (rule.docType === 'POWER_OF_ATTORNEY' && sellerRelationship === 'POA_HOLDER') level = 'REQUIRED';
    if (rule.docType === 'LEGAL_HEIR_CERTIFICATE' && sellerRelationship === 'LEGAL_HEIR') level = 'REQUIRED';
    if (rule.docType === 'CONVERSION_ORDER' && isConverted) level = 'REQUIRED';

    return {
      docType: rule.docType,
      status: level,
      description: rule.description
    };
  });
}
```

The Supervisor UI presents this exact dynamic checklist:
- **Required (Blocking):** ✓ Sale Deed &nbsp; ✓ RTC / Pahani &nbsp; ✓ Mutation Register
- **Optional (Supporting):** ○ Recent Electricity Bill &nbsp; ○ Tax Assessment Extract
- **Not Applicable:** — Layout Approval (excluded for ancestral agricultural land)

---

### Property-Type Specific Verification Rules Matrix

Verification logic is tailored specifically to each Karnataka property class. All spatial thresholds (e.g., buffer distances) are stored as configurable rules in the `SpatialRule` table (defined in §4) and document requirements in the `DocumentRequirementRule` table, both with full provenance metadata (source, version, effective dates, authority). They are **not hardcoded constants**.

> [!IMPORTANT]
> **Rule Provenance:** Every Karnataka-specific requirement shown below is represented in the database as a configurable rule with `ruleSource`, `ruleVersion`, `effectiveFrom`, `issuingAuthority`, and `legalReviewStatus`. This ensures rules can be updated when regulations change without code modifications, and makes the legal basis auditable and defensible.

| Property Type | Key Required Documents | Inspection Focus & Checklist | GIS & Spatial Checks | Key Legal & Risk Rules |
|---------------|------------------------|------------------------------|----------------------|------------------------|
| **Residential Plot / Layout Site** | • Registered Sale Deed<br>• Khata (A-Khata / B-Khata)<br>• Layout Sanction Plan (BDA/BMRDA/DTCP/ULB)<br>• Site Release Order<br>• EC (15+ yrs) | • Boundary stones (*kallu*) planted & visible<br>• Road width matches approved layout (min 30ft/40ft)<br>• Underground drainage & electrical poles present | • ULB boundary check<br>• Buffer zone from lake and *rajakaluve* (storm drain) per configurable spatial rules | • Unapproved revenue layouts flagged for B-Khata / regularization risk<br>• Parent survey number duplicate check |
| **Agricultural Land** | • Registered Sale Deed<br>• RTC / Pahani (Current Year, all 16 columns)<br>• Mutation Register Extract (Form 21)<br>• Survey Sketch (Form 11E / Akarband)<br>• EC | • Active cultivation vs fallow status<br>• Field pathway / cart track access (*dāri*) exists<br>• Boundary bunds (*bandh*) intact<br>• Irrigation / borewell presence | • Dishaank cadastral survey boundary cross-check<br>• Distance from forest boundary / eco-sensitive zone per configurable spatial rules | • PTCL Act check (SC/ST granted land restrictions)<br>• Section 80 Karnataka Land Reforms Act compliance<br>• Tenancy column 11 check |
| **Converted Land (Non-Agri)** | • DC Conversion Order (Section 95 KLR Act)<br>• Conversion Phodi<br>• Alienation Order<br>• Conversion Tax Receipt<br>• EC | • Land development status<br>• Actual physical usage matches sanctioned conversion purpose (Residential vs Commercial vs Industrial) | • Master Plan / CDP land use zoning verification<br>• Proximity to highway buffer zones per configurable spatial rules | • Diverted land without regular conversion order flagged as CRITICAL risk |
| **Commercial Plot** | • Commercial Khata / Tax Assessment<br>• Master Plan Land Use Zoning Certificate<br>• Road Widening Relinquishment Deed (if applicable)<br>• Fire/Traffic NOC (large plots) | • Frontage width & heavy vehicle access<br>• Road width verified per CDP configurable rules<br>• Utility transformers & water load capacity | • Road hierarchy check (major arterial vs sub-arterial)<br>• CDP commercial zone overlay | • Road width mismatch against CDP triggers HIGH severity flag |
| **Apartment / Villa** | • Master Title Deed & Mother Deed<br>• Sanctioned Building Plan<br>• Occupancy Certificate (OC) / CC<br>• RERA Registration Certificate<br>• Individual Khata | • Unit number, door facing, floor structure<br>• Undivided Share of Land (UDS) match<br>• Common amenities verified (lift, generator, parking) | • Exact parcel geolocation & building footprint overlay | • Missing OC on completed building flagged as HIGH risk; RERA compliance check |

#### Spatial Rule Provenance Example

Buffer distances and spatial thresholds are stored as configurable rules, not magic numbers:

| Rule | Value | Source | Version | Authority | Effective From | Last Reviewed | Status |
|------|-------|--------|---------|-----------|---------------|---------------|--------|
| Lake buffer zone (major) | 75m | Karnataka Town & Country Planning Act + NGT Order | NGT OA 125/2016 | National Green Tribunal, Southern Bench | 2016-05-19 | — | ⚠️ Pending Review |
| Lake buffer zone (minor) | 50m | Karnataka Town & Country Planning Act + NGT Order | NGT OA 125/2016 | National Green Tribunal, Southern Bench | 2016-05-19 | — | ⚠️ Pending Review |
| Rajakaluve (storm drain) buffer — primary | 50m | BBMP SWD Master Plan | Revision 2019 | BBMP / Revenue Department | 2019-03-01 | — | ⚠️ Pending Review |
| Rajakaluve buffer — secondary | 25m | BBMP SWD Master Plan | Revision 2019 | BBMP / Revenue Department | 2019-03-01 | — | ⚠️ Pending Review |
| Min road width — residential layout | 30ft / 40ft | BDA Layout Regulations | BDA Bye-laws 2021 | Bangalore Development Authority | 2021-06-01 | — | ⚠️ Pending Review |
| Min road width — commercial CDP | 40ft / 60ft / 80ft | Revised Master Plan 2031 | CDP RMP-2031 | BDA / BMRDA | 2023-01-01 | — | ⚠️ Pending Review |
| Forest boundary eco-sensitive zone | Varies | Environment Protection Act 1986 + MoEFCC | Eco-Sensitive Zone Notification | MoEFCC | Variable per gazette | — | ⚠️ Pending Review |

> [!CAUTION]
> **All spatial rule values are seeded as `PENDING_REVIEW`.** The specific distances shown above are sourced from commonly cited references but have **not been verified against the original gazette notifications or NGT orders** by qualified legal counsel. They must remain `PENDING_REVIEW` until a lawyer confirms the exact figures, effective dates, and any subsequent amendments. This is consistent with the plan's own legal disclaimer (§1).

### Data Sources Strategy

| Data | Source | Access | Phase |
|------|--------|--------|-------|
| Districts & Taluks | LGD (Local Government Directory) | Seed database | Phase 1 |
| Property documents | Seller uploads (versioned) | Direct upload | Phase 1 |
| Nearby facilities | Nearby Places Interface → OSM/Overpass | Provider abstraction | Phase 3 |
| Map tiles | Keyed tile provider (MapTiler etc.) | API key | Phase 1 |
| Satellite tiles | MapTiler / Esri | API key | Phase 4 |
| Bhoomi (land records) | Karnataka govt. | **Phase 1 spike** to evaluate access; integration Phase 7 | Phase 1 (spike) / Phase 7 (integration) |
| e-Swathu (property) | Karnataka govt. | **Phase 1 spike** to evaluate access; integration Phase 7 | Phase 1 (spike) / Phase 7 (integration) |
| Kaveri (registration) | Karnataka govt. | **Phase 1 spike** to evaluate access; integration Phase 7 | Phase 1 (spike) / Phase 7 (integration) |
| Guideline values | Stamps dept. | Seed for price anomaly | Phase 7 |

> [!IMPORTANT]
> Government data integrations must respect access, licensing, privacy, and permitted-use requirements. Never scrape or republish without authorization.

---

## 23. Deployment Architecture

### Three-Tier Deployment Cost Strategy

For a student/demo project, the deployment strategy explicitly separates three tiers to keep costs minimal while maintaining a clear path to production scale:

| Tier | Frontend | Backend | Database | Object Storage | Est. Cost |
|------|----------|---------|----------|---------------|----------|
| **🟢 Development** (Local) | `npm run dev` (Vite) | `nodemon server.js` | Local PostgreSQL + PostGIS (Docker or native) | Local filesystem (`local.provider.js`) | **Free** |
| **🟡 Demo** (Cloud, free/low-cost) | Vercel (free tier) or Netlify (free tier) | Railway (free tier / $5/mo) or Render (free tier) | Supabase (free tier, PostGIS ✅) or Neon (free tier, PostGIS ✅) | Supabase Storage (free tier, 1GB) or Cloudflare R2 (free egress) | **$0–$10/mo** |
| **🔴 Production** (Scale) | Vercel Pro or AWS CloudFront + S3 | AWS ECS / GCP Cloud Run + Load Balancer | AWS RDS PostgreSQL + PostGIS or GCP Cloud SQL | AWS S3 (private bucket, signed URLs) or GCP Cloud Storage | **$50–$200+/mo** |

> [!TIP]
> **Recommended Demo Stack:** Vercel (frontend) + Railway (backend, $5/mo) + Supabase (database with PostGIS + object storage). This gives you a fully functional cloud deployment with PostGIS support for under $5/month total.

### MVP Deployment Architecture

```
┌─────────────────────────────────────────────┐
│  Frontend — React + Vite (Vercel/Netlify)   │
│            Static hosting (free tier)         │
└──────────────────┬──────────────────────────┘
                   │ HTTPS
┌──────────────────▼──────────────────────────┐
│  Backend — Node.js + Express (Railway/Render)│
│  REST API + Storage Interface                │
│  Free tier or $5/mo                          │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Database — PostgreSQL + PostGIS             │
│  (Supabase/Neon — must support PostGIS)      │
│  Free tier (500MB–1GB)                       │
│  Do NOT run production on ephemeral disks    │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Object Storage — S3-compatible private bucket│
│  Supabase Storage / Cloudflare R2 (free tier)│
│  Documents + evidence (never public)          │
└─────────────────────────────────────────────┘
```

### Production Scaling Path (Phase 7+)

```
┌─────────────────────────────────────────────┐
│  CDN — CloudFront / Cloudflare               │
│  Static assets + API edge caching            │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Load Balancer — ALB / GCP LB                │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Backend — ECS / Cloud Run (auto-scaling)    │
│  + Redis (session cache, rate limiting)      │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Database — Managed PostgreSQL + PostGIS     │
│  RDS / Cloud SQL (multi-AZ, automated backup)│
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│  Object Storage — AWS S3 / GCP Cloud Storage │
│  Private bucket, lifecycle policies           │
│  Cold storage tier for archived evidence      │
└─────────────────────────────────────────────┘
```

---

## 24. Testing Strategy

| Level | Tool | What to Test |
|-------|------|-------------|
| **Unit Tests** | Jest | State transitions + all guards, policy layer, risk engine (bands + floors), passport coverage per version, GPS accuracy + parcel-size tolerance, area unit conversion, name normalization, duplicate matrix (shared parent survey → no flag), audit chain verification, report abuse limits |
| **API Tests** | Supertest + Jest | All endpoints, auth + token rotation, RBAC + policy, validation, error cases, signed-URL authorization |
| **Frontend Tests** | React Testing Library | Components, form validation, role-based UI |
| **E2E Tests** | Cypress / Playwright | Full flows: seller listing, supervisor review + abstract entry, buyer search, report triage, offline sync, passport version history |
| **Security Tests** | Manual + tools | OWASP, rate limiting, CORS, injection, signed-URL access control |

### Key Test Scenarios

```
✅ Seller registers, creates property with Karnataka identifiers, uploads documents, submits
✅ Auto-screening dynamically queries DocumentRequirementRule: flags missing RTC/Pahani on agricultural land
✅ Supervisor keys document abstract, consistency engine flags area mismatch (±tolerance)
✅ Risk engine assigns HIGH with structured reasons & mandatory actions (no numeric score exposed)
✅ FIRST_LISTING rule forces inspection even at MEDIUM risk
✅ Supervisor requests correction; seller resubmits (new cycle, new document version)
✅ Guard & COI: supervisor programmatically blocked from inspecting/approving own listing
✅ COI: supervisor declared conflict automatically re-routes inspection assignment
✅ Guard: CRITICAL risk → SENIOR_SUPERVISOR only
✅ Guard: HIGH/CRITICAL → approver ≠ inspector (two-person rule enforced)
✅ Inspection GPS validation: 1000 sq ft, accuracy 4m → tolerance ≈ 29m; 7m passes
✅ Trust Passport generated with evidence-based coverage + NOT_COVERED section
✅ Evidence freshness breakdown computed: Legal Docs (CURRENT), Inspection (RE_VERIFICATION_DUE if >180d)
✅ Passport version bumped on re-verification; old version coverage does NOT carry forward
✅ Public QR page returns buyer-safe data only (no owner name, no coordinates)
✅ Buyer searches by district, finds verified property (EXPIRED excluded)
✅ Buyer views nearby facilities with straight-line distance + source + freshness + © attribution
✅ Buyer reports incorrect location → supervisor triages → property NOT auto-suspended
✅ Seller responds to redacted report → supervisor resolves → substantiated flag set
✅ Repeated unsubstantiated reports from one buyer flagged for admin
✅ Document URL requires authorization + audit log entry
✅ Material field edit blocked on VERIFIED listing (must use change-request)
✅ Offline inspection data syncs idempotently in Phase 5; clock skew flagged
✅ Audit chain verification detects a broken link
✅ Shared parent survey number alone does NOT create a duplicate flag
```

---

## 25. End-to-End Demo Scenarios

### Scenario 1 — Golden Demo Flow (positive path)

```mermaid
sequenceDiagram
    actor Seller
    actor Supervisor
    actor Buyer
    participant System

    Seller->>System: Register, complete KYC
    Seller->>System: Create Plot KA-BLR-2026-00001
    Seller->>System: Declare owners: ["Ramesh K"], relationship: OWNER
    Seller->>System: Upload Sale Deed + Khata + EC + Layout Approval + photos
    Seller->>System: Set location on map (Yelahanka, Bangalore Urban)
    Seller->>System: Submit for verification

    System->>System: Auto-screening: all required docs present → passes
    System->>System: Risk assessment: MEDIUM (FIRST_LISTING → inspection mandatory)
    System->>System: Status → UNDER_REVIEW

    Supervisor->>System: Open verification queue (risk-sorted)
    Supervisor->>System: Review KA-BLR-2026-00001
    Supervisor->>System: Key document abstract: area = 1,000 sq.ft from Sale Deed
    System->>System: Consistency engine: listing says 1,200 sq.ft → AREA_MISMATCH (HIGH, 20% diff)
    Note over Supervisor: Supervisor confirms the mismatch and moves to CORRECTION_REQUIRED

    Seller->>System: Correct area to 1,000 sq.ft, upload corrected Sale Deed (Document v2)
    Seller->>System: Resubmit (cycle 2)

    System->>System: Re-screening passes
    System->>System: Risk: MEDIUM/HIGH (one resolved correction: +5)
    System->>System: Inspection still mandatory (FIRST_LISTING)

    Supervisor->>System: Schedule physical inspection
    Supervisor->>System: Visit site
    Supervisor->>System: GPS: accuracy 4m, distance 7m, tolerance 29m → OK
    Supervisor->>System: Capture 4 photos + checklist
    Supervisor->>System: Recommendation: APPROVE → status returns to UNDER_REVIEW

    Supervisor->>System: Final decision: VERIFIED (guard checks pass)
    System->>System: Generate Trust Passport (v2, Physically Verified)
    System->>System: Coverage: all 5 checks ✅ + NOT_COVERED section

    Buyer->>System: Search: Yelahanka, Budget ₹50L–₹80L
    Buyer->>System: Find KA-BLR-2026-00001 with 🟢 Physically Verified badge
    Buyer->>System: Check Trust Passport — coverage checklist + NOT_COVERED
    Buyer->>System: View nearby: 🏥 Hospital 1.4km (straight-line, Source: OSM)
    Buyer->>System: Request site visit
```

### Scenario 2 — Fraud/Mismatch Detection (negative path)

```mermaid
sequenceDiagram
    actor Seller
    participant System
    actor Supervisor

    Seller->>System: Upload property, listing says 1,200 sq.ft
    System->>System: Auto-screening passes (docs complete)
    Supervisor->>System: Keys abstract: document says 1,000 sq.ft
    System->>System: Consistency engine → AREA_MISMATCH (HIGH, 20%)
    Supervisor->>System: Confirms flag → CORRECTION_REQUIRED

    Seller->>System: Uploads corrected document (v2), resubmits (cycle 2)
    System->>System: Re-screening passes
    Supervisor->>System: Schedules inspection (FIRST_LISTING rule)
    Supervisor->>System: Inspects → APPROVE → UNDER_REVIEW
    Supervisor->>System: Decision: VERIFIED (Trust Passport v2)
```

### Scenario 3 — Buyer Report Investigation (negative path)

```mermaid
sequenceDiagram
    actor Buyer
    participant System
    actor Supervisor
    actor Seller

    Buyer->>System: Reports: "Location on map doesn't match actual site"
    Buyer->>System: Attaches photo evidence
    System->>System: Report status: SUBMITTED (property stays VERIFIED)

    Supervisor->>System: Triages report → UNDER_INVESTIGATION
    System->>System: hasOpenReport = true (buyer sees "Verification under review")
    System->>Seller: Notified with redacted copy of report
    Seller->>System: Responds with evidence

    Supervisor->>System: Schedules RE_INSPECTION (reason: BUYER_REPORT → mandatory)
    Supervisor->>System: Visits site → confirms location discrepancy
    Supervisor->>System: Resolution: RESOLVED_CORRECTED, substantiated = true

    System->>Seller: Must correct location via change-request → new cycle (v3)
    Note over Supervisor: If discrepancy is serious, supervisor may suspend (VERIFIED → SUSPENDED, reason required)
```

---

## 26. Task Breakdown & Sprint Plan

### Phase Overview

| Phase | Weeks | Focus | Priority | Milestone |
|-------|-------|-------|----------|-----------|
| **Phase 1 — Foundation** | 1–2 | Auth + DB + RBAC + policy + audit + storage + Seller Portal | 🔴 Must-have MVP | Seller can list properties with Karnataka identifiers |
| **Phase 2 — Verification** | 3–4 | Supervisor + state machine + guards + risk engine + abstract + inspection + passport + tests | 🔴 Must-have MVP | Full verification lifecycle with tests |
| **Phase 3 — Buyer** | 5–6 | Buyer Portal + GIS + nearby + Trust Passport + reports + triage + expiry job | 🔴 Must-have MVP | **🎯 MVP Complete** |
| **Phase 4 — Intelligence** | 7–9 | OCR (eng+kan) + pre-fill abstracts + enhanced consistency + duplicate matrix + risk v2 | 🟡 Strong enhancement | Automated detection |
| **Phase 5 — Hardening** | 10–11 | Offline encryption + sync + dual verification + security testing + E2E + S3 | 🟡 Strong enhancement | Production-grade |
| **Phase 6 — Demo/Deploy** | 12–13 | Deployment + monitoring + 3 demo scenarios + admin dashboard | 🔴 Must-have MVP | **🎯 Demonstrable Product** |
| **Phase 7 — Advanced** | Post-MVP | Offers → booking → payments → price anomaly → isochrones → govt. integrations | 🟢 Post-MVP | Growth |

### Immediate First Steps (Day 1–3)

```
Day 1:
  □ Initialize Git repository
  □ Create client/ with Vite + React
  □ Create server/ with Express
  □ Install PostgreSQL + PostGIS locally (or Docker)
  □ Set up Prisma, write schema.prisma (full schema from §4)
  □ Run first migration + PostGIS geometry raw SQL migration
  □ Set up storage interface (local provider for dev)

Day 2:
  □ Seed Karnataka districts + taluks from LGD (with lgdCode)
  □ Build auth endpoints (register, login, logout, refresh rotation)
  □ Build RBAC + policy middleware
  □ Build audit log service (append-only, hash-chained)
  □ Build property code generator (atomic)
  □ Test with Postman/Thunder Client

Day 3:
  □ Build Login + Register pages
  □ Build AuthContext + ProtectedRoute
  □ Build role-based navigation (Seller/Supervisor/Buyer/Admin layouts)
  □ Connect frontend to backend
  □ First working login flow ✅
```

---

## 27. Feature Prioritization Tiers

To manage the 13-week timeline realistically, every feature is explicitly classified. If implementation time becomes tight, 🟡 features can be deferred without breaking the core verification lifecycle.

### 🔴 Must-Have MVP (Phases 1–3 + Phase 6 deployment)

These features define the core evidence-based verification lifecycle and must be completed for a functional demo:

| Feature | Phase | Rationale |
|---------|-------|-----------|
| Auth + JWT refresh rotation + RBAC + policy layer | 1 | Security foundation |
| PostgreSQL + PostGIS + full schema + migrations | 1 | Data foundation |
| Audit log (append-only, hash-chained) | 1 | Core pillar ("Auditable") — hard to retrofit |
| Storage interface (local provider) | 1 | File storage from day 1 |
| Seller portal (property CRUD, documents, images, KYC) | 1 | Seller flow |
| State machine + guards + transition rules | 2 | Verification backbone |
| Risk Assessment Engine v1 (categorical, reason-based) | 2 | Queue prioritization |
| Supervisor portal (queue, review, abstract form, flags) | 2 | Supervisor flow |
| Auto-screening (dynamic document policy) | 2 | Automated completeness |
| Consistency engine (listing vs abstract comparison) | 2 | Mismatch detection |
| Physical inspection (online, GPS validation, evidence) | 2 | Physical verification |
| COI controls (self-listing block, declared conflict) | 2 | Governance |
| Trust Passport (versioned, coverage, NOT_COVERED, QR) | 2 | Core differentiator |
| Buyer portal (search, map, property detail, passport view) | 3 | Buyer flow |
| Nearby facilities (Overpass, straight-line distance) | 3 | Location intelligence |
| Buyer reports + supervisor triage | 3 | Post-verification integrity |
| Expiry job (VERIFIED → EXPIRED) | 3 | Continuous trust |
| Demo data seed + 3 demo scenarios | 6 | Demonstrable product |
| Cloud deployment (Vercel + Railway + Supabase) | 6 | Live demo |

### 🟡 Strong Enhancement (Phases 4–5 — implement if time allows)

These significantly improve the product but are not required for the core lifecycle to work:

| Feature | Phase | Rationale |
|---------|-------|-----------|
| OCR service interface + Tesseract.js provider | 4 | Automation — abstracts work manually without this |
| OCR → abstract pre-fill + confidence thresholds | 4 | Supervisor convenience |
| Enhanced consistency (area tolerance, fuzzy name matching) | 4 | Accuracy — basic comparison works without this |
| Duplicate detection matrix (khata+PID, survey+site) | 4 | Fraud detection — manual supervisor check covers this |
| Risk Assessment Engine v2 (full multi-signal + history) | 4 | Refinement — v1 is functional |
| Satellite imagery layer (MapTiler) | 4 | Visual enhancement |
| Property boundary drawing (optional polygon) | 4 | GIS enhancement |
| Property comparison tool | 4 | Buyer convenience |
| Passport version history page | 4 | Transparency enhancement |
| Offline inspection (PWA, AES-GCM, IndexedDB sync) | 5 | Rural coverage — online works for demo |
| Dual verification enforcement (approver ≠ inspector) | 5 | Governance hardening — guard exists from Phase 2 |
| Security testing (OWASP, rate limiting audit) | 5 | Production readiness |
| E2E tests (Cypress/Playwright) | 5 | Quality assurance |
| S3 storage provider + signed URLs | 5 | Production file storage |

### 🟢 Post-MVP (Phase 7 — build only after core is proven)

| Feature | Rationale |
|---------|----------|
| Offer & site visit workflow | Commercial feature |
| Advanced analytics & heatmaps | Business intelligence |
| Multi-state expansion | Geographic scale |
| Performance optimization (Redis, CDN) | Scale readiness |
| Price-anomaly detection | Requires baseline data |
| Real isochrones (OSRM/Valhalla) | Replaces radius rings |
| Payment integration (Razorpay) | Financial complexity |
| Govt. data integrations (Bhoomi, e-Swathu, Kaveri) | Requires authorization |
| Google Vision OCR provider | Provider upgrade |
| Native-app attestation | Mobile hardening |

> [!WARNING]
> **Time Pressure Fallback:** If Weeks 7–11 run behind schedule, skip directly from Phase 3 (MVP Complete) to Phase 6 (Demo & Deployment). The core lifecycle is fully functional at the end of Phase 3 — Phases 4–5 add automation and hardening but are not required for a successful demo.

---

## 28. Measurable Success Metrics (KPIs)

This section transforms the plan from "we will build these features" to **"we will build and measure a working system."** Each KPI has a concrete target and measurement method.

### Functional Performance KPIs

| KPI | Target | Measurement |
|-----|--------|-------------|
| **Document processing time** | < 5 minutes per property (submission → auto-screening complete) | Timestamp delta: `SUBMITTED` → `AUTO_SCREENING` → `UNDER_REVIEW` |
| **API response time** | < 500ms for standard requests; < 2s for PostGIS spatial queries | Express response time logging (Winston) |
| **Verification workflow completion** | 100% of 3 demo scenarios execute end-to-end without manual intervention | E2E test suite pass rate |
| **Audit integrity** | 100% hash-chain verification on every deployment | `GET /api/audit/verify-chain` returns 0 broken links |
| **Expiry job reliability** | 100% of VERIFIED properties past `expiresAt` transition to EXPIRED within 24 hours | Nightly job execution log |

### AI/OCR Performance KPIs (Phase 4)

| KPI | Target | Measurement |
|-----|--------|-------------|
| **OCR field extraction accuracy** | > 85% (Tesseract), > 95% (Vision) | OCR fields vs supervisor-confirmed abstracts |
| **Kannada OCR accuracy** | > 75% | Subset analysis on `language = 'kn'` documents |
| **Mismatch detection precision** | > 80% | Auto-flags confirmed by supervisor ÷ total auto-flags |
| **False positive rate** | < 20% | Dismissed auto-flags ÷ total auto-flags |
| **Human correction rate** | Decreasing trend over time | Modified OCR fields ÷ total prefilled fields |

### Security KPIs

| KPI | Target | Measurement |
|-----|--------|-------------|
| **Unauthorized document access** | 0 successful unauthorized requests | Security test suite: attempt access without auth, wrong role, wrong owner |
| **Token security** | 0 leaked tokens in logs/responses | Grep audit: no raw JWT or refresh tokens in Winston logs or API responses |
| **Rate limiting effectiveness** | 100% of brute-force attempts blocked | Auth endpoint rate limit test (> 20 req/min blocked) |

### Quality KPIs

| KPI | Target | Measurement |
|-----|--------|-------------|
| **Unit test pass rate** | 100% | Jest test suite on every commit |
| **API test coverage** | > 90% of endpoints tested | Supertest coverage report |
| **E2E test pass rate** | 100% of demo scenarios | Cypress/Playwright test suite |
| **State machine correctness** | 0 invalid transitions possible | Jest guard tests for every invalid transition |
| **Audit chain integrity** | 0 broken links across all test data | Chain verification test |

### Demo Readiness KPIs

| KPI | Target | Measurement |
|-----|--------|-------------|
| **Scenario 1 (Golden flow)** | Completes end-to-end in < 15 minutes of live demo | Timed walkthrough |
| **Scenario 2 (Fraud detection)** | Mismatch detected, correction cycle completes | Demo script execution |
| **Scenario 3 (Buyer report)** | Report → triage → investigation → resolution completes | Demo script execution |
| **Trust Passport accuracy** | Coverage reflects actual verification state for 100% of test properties | Passport coverage vs verification records comparison |

---

## 29. Operating Model

> [!IMPORTANT]
> **This section addresses a critical gap:** The plan defines *what* the verification system does, but not *who* does it, *how fast*, or *at what cost*. Without this, the FIRST_LISTING inspection rule (which forces a physical inspection for every new seller) creates an operational bottleneck.

### Supervisor Staffing Model

| Role | Responsibility | MVP Assumption | Scale Target |
|------|---------------|----------------|--------------|
| **Document Reviewer** | Reviews documents, keys abstracts, runs consistency checks, makes verification decisions | 1–2 team members (can be project team) | 1 per 3–5 districts |
| **Field Inspector** | Conducts physical site inspections, captures GPS-validated evidence | 1 team member (can be same as reviewer for LOW/MEDIUM risk) | 1 per 2–3 districts; separate from reviewer for HIGH/CRITICAL |
| **Senior Supervisor** | Approves CRITICAL-risk properties, handles escalations | 1 team member (project lead) | 1 per region (4–5 districts) |
| **Admin** | User management, config, audit monitoring | 1 team member | 1 per deployment |

> [!TIP]
> **For the MVP/demo**, the project team members themselves act as supervisors. The system's RBAC allows one person to hold the SUPERVISOR role and self-assign inspections (for LOW/MEDIUM risk only — the dual-person guard blocks self-approval for HIGH/CRITICAL).

### Inspection Logistics & SLA

| Metric | Target SLA | Rationale |
|--------|-----------|-----------|
| **Auto-screening** | < 5 minutes | Fully automated; no human involvement |
| **Document review assignment** | < 24 hours from submission | Supervisor picks from risk-sorted queue |
| **Document review completion** | < 48 hours from assignment | Abstract keying + consistency check + decision |
| **Inspection scheduling** | < 48 hours from review completion | Geographic proximity matching |
| **Inspection completion** | < 7 days from scheduling | Field visit + evidence upload + recommendation |
| **Final verification decision** | < 24 hours from inspection completion | Supervisor reviews recommendation and decides |
| **End-to-end (submission → verified)** | < 14 days (target) | Total for standard LOW/MEDIUM risk |
| **Report triage** | < 48 hours from report filed | Supervisor opens or dismisses investigation |
| **Report resolution** | < 14 days from triage | Investigation + seller response + decision |

### Inspection Cost Model

> [!NOTE]
> **Cost Figures Are Assumptions to Validate:** The production unit cost figures below (₹500–₹1,500 supervisor compensation and ₹200–₹800 travel per inspection) are preliminary planning assumptions based on localized field survey estimates in Karnataka. They have no empirical contract history and must be validated during Phase 6 pilot testing against actual surveyor/field contractor market rates and taluk-level mileage logs.

| Cost Category | MVP / Demo | Production Scale (Assumptions to Validate) |
|---------------|-----------|--------------------------------------------|
| **Supervisor time** | Project team (no cost) | *Assumption to validate:* ₹500–₹1,500 per inspection (contract or employed surveyor) |
| **Travel** | Local only (Bangalore Urban) | *Assumption to validate:* ₹200–₹800 per inspection (mileage-based for semi-urban/rural) |
| **Technology** | Smartphone with browser + GPS (personal device) | Company-issued device with SIM (₹15K one-time estimate) |
| **Total per inspection** | ₹0 (demo) | *Estimated range:* ₹700–₹2,300 (to be calibrated in pilot) |

> [!NOTE]
> **FIRST_LISTING impact:** Every new seller's first property requires a physical inspection. At scale, this means inspection volume ≈ new-seller count. The 5-active-inspections-per-supervisor cap means each inspector can handle ~15–20 inspections/month. Plan supervisor hiring based on projected new-seller onboarding rate.

### Scalability Levers

If inspection demand outpaces supervisor capacity:

1. **Risk-based exemption:** Allow admin to raise the risk threshold for mandatory inspection (e.g., only HIGH+ instead of all FIRST_LISTING)
2. **Third-party inspectors:** Contract with local surveyors or property verification firms
3. **Self-serve pre-screening:** Let sellers submit GPS-validated photos pre-verification to reduce inspector time on-site
4. **Geographic batching:** Cluster inspections by taluk/hobli to reduce travel time per inspection

---

## 📌 Success Criteria

> [!TIP]
> The MVP is considered **complete** when the core verification lifecycle works end-to-end **with the required supervisor intervention**:
>
> **Seller uploads property → automated checks (completeness, listing-vs-document cross-check using supervisor-keyed fields) → supervisor reviews → inspection when required by rule or risk → supervisor decision (independent for HIGH/CRITICAL) → versioned, evidence-based Trust Passport with a "Not covered" section → buyer discovers, views coverage, and requests a site visit.**

### Additionally, demonstrate these negative scenarios:
> 1. **Mismatch detection:** Supervisor-keyed abstract reveals area mismatch → flag confirmed → seller corrects → new cycle → re-verification → passport version bumped
> 2. **Buyer report:** Buyer reports issue → supervisor triages (no auto-suspend) → seller notified → investigation → re-verification with mandatory inspection → resolved with substantiated flag

---

## 📎 Quick Reference — Commands to Get Started

```bash
# 1. Create project
mkdir karnataka-land-marketplace && cd karnataka-land-marketplace

# 2. Initialize frontend
npx -y create-vite@latest client -- --template react
cd client && npm install && cd ..

# 3. Initialize backend
mkdir server && cd server
npm init -y
npm install express @prisma/client cors helmet bcryptjs jsonwebtoken multer dotenv zod express-rate-limit winston sharp
npm install -D prisma nodemon
npx prisma init
cd ..

# 4. Key additional packages
cd client
npm install react-router-dom axios leaflet react-leaflet @mui/material @mui/icons-material @emotion/react @emotion/styled qrcode.react
cd ..

# 5. Start development
# Terminal 1: cd server && npx nodemon server.js
# Terminal 2: cd client && npm run dev
```

---

> **This plan is your complete roadmap.** Start with Phase 1, Day 1. Follow the phase plan sequentially — do not skip to Phase 4 or beyond until the MVP lifecycle (Phases 1–3) works end-to-end with the required supervisor intervention.





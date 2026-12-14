# Karnataka Trusted Land Marketplace (BhoomiTrust)

> **"Trust Before Transaction"** — An evidence-based digital property marketplace tailored for Karnataka that combines seller deed uploads, automated consistency screening, on-ground GPS-validated physical site inspections, OpenStreetMap location intelligence, and versioned **Land Trust Passports**.

> [!IMPORTANT]
> **Scope & Legal Disclaimer:** This platform does not itself guarantee legal title or replace government/legal registration processes. It provides an evidence-based verification workflow and transparent property information to help buyers make informed decisions. All legal ownership transfer, registration, and compliance remain subject to applicable Karnataka and Indian law.

---

## Table of Contents

1. [Problem & Core Innovation](#1-problem--core-innovation)
2. [Portals & User Roles](#2-portals--user-roles)
3. [Key Features & Architecture](#3-key-features--architecture)
4. [Verification State Machine](#4-verification-state-machine)
5. [Risk, Consistency & Inspection Engines](#5-risk-consistency--inspection-engines)
6. [Land Trust Passport](#6-land-trust-passport)
7. [Karnataka Data Strategy](#7-karnataka-data-strategy)
8. [Technology Stack](#8-technology-stack)
9. [Project Structure](#9-project-structure)
10. [API Reference](#10-api-reference)
11. [Security & Data Governance](#11-security--data-governance)
12. [Getting Started](#12-getting-started)
13. [Seeded Demo Accounts & URLs](#13-seeded-demo-accounts--urls)
14. [Architectural Boundaries & Roadmap](#14-architectural-boundaries--roadmap)

---

## 1. Problem & Core Innovation

Traditional property marketplaces make discovery easy, but buyers still struggle to verify whether listing claims, documents, survey identifiers, and physical site conditions are **consistent, genuine, and current**, while also lacking practical neighborhood context.

| Pillar | Implementation |
|---|---|
| **Physical + Digital Verification** | Combines versioned document uploads, Karnataka jurisdiction policy rules, consistency cross-checks, and GPS-validated on-site inspections. |
| **Continuous Trust & Freshness** | Tracks evidence age across legal records, physical inspections, and nearby facilities; triggers re-verification and expiry rather than treating verification as permanent. |
| **Location Intelligence** | Interactive Leaflet mapping with 1/2/5 km rings and OpenStreetMap/Overpass nearby facility discovery with factual straight-line distances and attribution. |
| **Cryptographic Auditability** | Every status transition, document access, inspection, and passport action is recorded in an append-only, SHA-256 hash-chained `AuditLog`. |
| **Automated Checks, Human Decisions** | Automated screening and consistency checks surface mismatches and operational risk bands; human supervisors investigate and make final approval decisions. |

---

## 2. Portals & User Roles

```text
SELLER PORTAL                  SUPERVISOR PORTAL                BUYER PORTAL
─────────────                  ─────────────────                ────────────
• Register & KYC status        • Risk-sorted verification queue • Search & district/taluk filter
• Multi-step Add Property      • Document review & abstracting  • Grid & interactive Map views
• Upload versioned documents   • Consistency flag resolution    • Land Trust Passport & QR code
• Track verification cycles    • On-ground GPS site inspection  • Nearby OSM facilities panel
• Respond to buyer enquiries   • Report triage & investigation  • Side-by-side property compare
• Confirm/decline site visits  • Senior escalation sign-off     • Site visit & issue reporting
```

- **Buyer (`BUYER`)**: Discovers `VERIFIED` parcels, inspects Trust Passports, compares listings side-by-side, views nearby amenities, schedules site visits, sends enquiries, and files issue reports.
- **Seller (`SELLER`)**: Creates listings with Karnataka identifiers (Survey No., Khata, PID, Layout/Site), uploads versioned deeds/certificates, resolves correction requests, and manages enquiries/visits.
- **Supervisor (`SUPERVISOR`) & Senior Supervisor (`SENIOR_SUPERVISOR`)**: Reviews risk-prioritized queues, keys document abstracts, performs GPS-validated site inspections, resolves flags/reports, issues Trust Passports, or suspends/rejects listings.
- **Admin (`ADMIN`)**: Governs users and KYC reviews, tunes operational thresholds (validity months, high-value thresholds, GPS accuracy caps, random audit percentage), inspects audit logs, and verifies audit hash-chain integrity.
- **Public QR Scanner (No Auth)**: Views buyer-safe verification status and timeline via `/public/passport/:qrToken`.

---

## 3. Key Features & Architecture

- **Atomic Karnataka Property Codes:** Automatically generates structured property identifiers (e.g., `KA-BLR-2026-00001`).
- **Locked Material Fields After Submission:** Once submitted or verified, material parcel fields (area, coordinates, survey/khata/PID, property type, documents) cannot be silently edited; verified changes require a `change-request` that initiates a new verification cycle and temporarily removes the listing from buyer search.
- **Provider-Agnostic Service Interfaces:** File storage (`storage.interface.js` → `local.provider.js`) and nearby facility lookup (`nearby.interface.js` → `overpass.provider.js` + `cache.layer.js`) are abstracted behind interfaces so external backends can be swapped cleanly.
- **Zero-DB In-Memory Fallback for Local Demo:** When PostgreSQL is unavailable locally, `server/src/config/database.js` automatically switches to `mockStore.js` with pre-seeded Karnataka districts, taluks, demo accounts, verified/in-review parcels, and a sample Trust Passport.

---

## 4. Verification State Machine

All listing lifecycle transitions are enforced by `server/src/services/stateMachine.js`:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Seller creates
    DRAFT --> SUBMITTED: Seller submits
    DRAFT --> WITHDRAWN: Seller withdraws
    SUBMITTED --> AUTO_SCREENING: System screening starts
    AUTO_SCREENING --> UNDER_REVIEW: Required docs complete
    AUTO_SCREENING --> CORRECTION_REQUIRED: Missing required documents
    UNDER_REVIEW --> CORRECTION_REQUIRED: Supervisor requests correction
    UNDER_REVIEW --> INSPECTION_SCHEDULED: Supervisor schedules inspection
    UNDER_REVIEW --> VERIFIED: Supervisor approves (all guards pass)
    UNDER_REVIEW --> REJECTED: Supervisor rejects
    CORRECTION_REQUIRED --> SUBMITTED: Seller resubmits (new cycle)
    CORRECTION_REQUIRED --> WITHDRAWN: Seller withdraws
    CORRECTION_REQUIRED --> REJECTED: Supervisor rejects
    INSPECTION_SCHEDULED --> INSPECTION_IN_PROGRESS: Inspection started
    INSPECTION_SCHEDULED --> UNDER_REVIEW: Cancelled / rescheduled
    INSPECTION_IN_PROGRESS --> UNDER_REVIEW: Recommendation recorded
    VERIFIED --> SUSPENDED: Supervisor suspends (reason required)
    VERIFIED --> EXPIRED: Nightly expiry job
    VERIFIED --> SOLD: Transaction completed
    VERIFIED --> UNDER_REVIEW: Material change request (new cycle)
    SUSPENDED --> UNDER_REVIEW: Re-verification triggered
    SUSPENDED --> REJECTED: Supervisor rejects
    EXPIRED --> UNDER_REVIEW: Seller renews (new cycle)
    EXPIRED --> WITHDRAWN: Seller withdraws
```

### Enforcement Guards
- **Buyer Visibility:** Only `VERIFIED` (non-expired) listings appear in buyer search.
- **Self-Review Prohibition:** A supervisor is blocked from reviewing, inspecting, or approving their own listing (`actor.id !== property.sellerId`).
- **Completeness & Current Version Checks:** Approval to `VERIFIED` requires all jurisdiction-mandated documents to be present and reviewed at their *current* document version, with zero unresolved `HIGH` or `CRITICAL` flags.
- **Dual-Person Control:** For `HIGH` and `CRITICAL` risk listings, the final approver must be a different person from the field inspector; `CRITICAL` risk requires `SENIOR_SUPERVISOR` sign-off.
- **Mandatory Inspection Triggers:** Evaluated independently of risk score for `RISK_HIGH_OR_CRITICAL`, `CONFIRMED_MISMATCH`, `FIRST_LISTING` (seller has 0 prior verified listings), `REVERIFICATION`, `HIGH_VALUE` (`>= ₹1 Cr` default), and deterministic `RANDOM_AUDIT` sampling.

---

## 5. Risk, Consistency & Inspection Engines

### Categorical Risk Assessment (`risk.service.js`)
- Evaluates five internal signal groups: **Seller**, **Document**, **Location**, **Duplicate**, and **History**.
- Outputs discrete operational risk bands (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) with structured human-readable reasons and mandatory actions—**never** exposing raw numeric trust scores in buyer or supervisor UIs.
- Applies strict floor rules (e.g., unverified KYC floors at `MEDIUM`; unresolved `HIGH`/`CRITICAL` flags or confirmed duplicates raise the band accordingly).

### Consistency & Duplicate Engine (`consistency.service.js`, `fraud.service.js`)
- **Area Unit Normalization (`areaConversion.js`):** Converts between `SQ_FT`, `SQ_M`, `GUNTA`, `ACRE`, and `CENT` and flags mismatches between listing values and supervisor-keyed document abstracts (3% pass tolerance, >10% `HIGH` severity).
- **Owner-Name Comparison (`nameNormalize.js`):** Normalizes honorifics, punctuation, and initials to compare document owner names against `registeredOwnerNames` declared by the seller.
- **Duplicate Matrix:** Distinguishes shared parent survey numbers (no duplicate flag by itself) from matching Khata + PID or Survey + Layout + Site collisions.

### Physical Site Inspection & GPS Validation (`inspection.service.js`, `gis.js`)
- Uses Haversine distance against property coordinates with a dynamic parcel-aware tolerance:
  `tolerance = min(parcelRadius + gpsAccuracyM + marginM, capM)` (default max GPS accuracy `30m`, margin `20m`, cap `300m`).
- Validates conflict-of-interest declarations (`coiAffirmedAt`) before field inspection assignment.

---

## 6. Land Trust Passport

Implemented in `server/src/services/passport.service.js` and rendered via `<TrustPassportView />` and `<QRPassportView />`:

1. **5-Point Verification Coverage (per version):**
   - Seller identity checked
   - Required documents reviewed
   - Document fields cross-checked with listing
   - Location pin checked
   - Site physically inspected
2. **Component-Level Freshness Lifecycle:**
   - **Legal Documents** (measured from the oldest required document issue date): `CURRENT` (<90d), `AGING` (90–180d), `RE_VERIFICATION_DUE` (>180d)
   - **Physical Inspection:** `CURRENT` (<=180d), `AGING` (180–365d), `RE_VERIFICATION_DUE` (>365d)
   - **Nearby Facilities:** Refreshed periodically via OpenStreetMap/Overpass caching
   - **Expired (`>12 months` default):** Automatically flagged by nightly cron (`expiryCheck.js`, `freshnessCheck.js`) and excluded from active search
3. **Mandatory `NOT_COVERED` Statutory Disclosures:** Explicitly states that legal title/chain of ownership, pending court litigation searches, licensed boundary surveys, post-EC encumbrances, post-receipt tax dues, and future zoning/acquisition changes are not covered.
4. **Public QR Verification:** Exposes only buyer-safe attributes (`propertyCode`, `propertyType`, `area`, `location`, `status`, `coverage`, `freshnessBreakdown`, `notCovered`, and audit timeline) at `/public/passport/:qrToken`.

---

## 7. Karnataka Data Strategy

- **Geographic Hierarchy:** Seeded with Karnataka LGD Districts and Taluks (`server/prisma/seed.js`), extending down to Hobli, Village, Survey Number, Khata (`A_KHATA` / `B_KHATA`), PID, and Site Number.
- **Dynamic Document Policy Engine (`documentPolicy.js`):** Queries `DocumentRequirementRule` based on `propertyType` (`RESIDENTIAL_PLOT`, `LAYOUT_SITE`, `AGRICULTURAL_LAND`, `CONVERTED_LAND`, `COMMERCIAL_PLOT`, `APARTMENT_VILLA`), `jurisdiction` (`BBMP_URBAN`, `BMRDA_PERI_URBAN`, `GRAM_PANCHAYAT_RURAL`), `sellerRelationship` (`OWNER`, `CO_OWNER`, `POA_HOLDER`, `LEGAL_HEIR`), and `isConverted` status.
- **Configurable Spatial Rules (`SpatialRule`):** Stores buffer zone thresholds (e.g., lake/rajakaluve buffers, minimum layout road widths) with `ruleSource`, `ruleVersion`, `effectiveFrom`, `issuingAuthority`, and `legalReviewStatus`.

---

## 8. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, React Router v6, Material UI (MUI v5), Axios, DOMPurify, `qrcode.react` |
| **Maps & GIS** | Leaflet (`leaflet`, `react-leaflet`), OpenStreetMap / Overpass API (`overpass.provider.js`), PostGIS (`0001_add_postgis_geom.sql`) |
| **Backend** | Node.js, Express.js, Zod validation, Multer file uploads, Winston logging |
| **Database & ORM** | PostgreSQL + PostGIS with Prisma ORM (`5.7`), plus automatic In-Memory Demo Fallback (`mockStore.js`) |
| **Auth & Security** | JWT (15m in-memory access token + 7d rotated `httpOnly` refresh cookie), bcryptjs, Helmet, CORS, `express-rate-limit` |

---

## 9. Project Structure

```text
Mini project/
├── client/                          # React 18 + Vite + MUI frontend
│   ├── public/images/               # Property ground photos & SVG fallbacks
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/              # Loader, StatusBadge
│   │   │   ├── layout/              # Navbar, Sidebar, Footer, DashboardLayout
│   │   │   ├── maps/                # MapView, LocationPicker
│   │   │   └── property/            # PropertyCard, VerificationBadge, TrustPassportView,
│   │   │                            # NearbyFacilitiesPanel, RiskBadge
│   │   ├── contexts/                # AuthContext (memory JWT + refresh), ThemeContext
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register
│   │   │   ├── buyer/               # Search, PropertyDetail, Compare
│   │   │   ├── seller/              # Dashboard, AddProperty, MyListings, Enquiries, Visits
│   │   │   ├── supervisor/          # Dashboard, Queue, PropertyReview, InspectionForm, Reports, AuditLog
│   │   │   ├── admin/               # Users, Config, AuditViewer, ChainVerify
│   │   │   ├── public/              # QRPassportView
│   │   │   └── shared/              # Home, Profile, NotFound
│   │   ├── routes/                  # AppRoutes, ProtectedRoute
│   │   ├── services/                # api.js (Axios + 401 refresh queue)
│   │   └── utils/                   # formatters.js, imageHelper.js
│   ├── index.html
│   ├── vite.config.js               # Dev proxy (/api -> http://localhost:5000)
│   └── package.json
│
├── server/                          # Node.js + Express + Prisma backend
│   ├── prisma/
│   │   ├── schema.prisma            # 30+ relational models (Users, Properties, Passports, Audits, Rules)
│   │   ├── migrations/              # 0001_add_postgis_geom.sql
│   │   └── seed.js                  # Districts/Taluks, Rules, Demo Users & Properties
│   ├── src/
│   │   ├── config/                  # database.js, mockStore.js, documentPolicy.js, constants.js, multer.js
│   │   ├── jobs/                    # expiryCheck.js, freshnessCheck.js
│   │   ├── middleware/              # auth.js, rbac.js, policy.js, validate.js, errorHandler.js
│   │   ├── routes/                  # 14 Express route modules
│   │   ├── services/                # stateMachine, risk, consistency, fraud, inspection, passport,
│   │   │                            # property, propertyCode, report, notification, audit, storage/, nearby/
│   │   ├── utils/                   # gis.js, areaConversion.js, nameNormalize.js, token.js, logger.js
│   │   └── app.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── implementation_plan.md           # Full 2,900+ line architecture & roadmap specification
├── package.json                     # Root workspace helper scripts
└── README.md
```

---

## 10. API Reference

All routes are mounted under `/api` in `server/src/app.js` (plus `GET /health`):

| Module | Base Path | Key Capabilities |
|---|---|---|
| **Auth** | `/api/auth` | Register, login, refresh token rotation, logout, `/me`, profile updates |
| **KYC** | `/api/kyc` | Start KYC verification, check status |
| **Properties** | `/api/properties` | Create/edit listings, submit/withdraw, change requests, document & image uploads |
| **Documents** | `/api/documents` | Signed/authorized document download & access auditing |
| **Verification** | `/api/verification` | Risk-sorted queue, review decisions, flag resolution, risk assessment, abstract keying, suspend |
| **Inspections** | `/api/inspections` | Schedule inspection, assigned list, start, evidence upload, offline sync, complete |
| **Buyer** | `/api/buyer` | Search verified plots, property details, nearby OSM facilities, passport versions, site visits, enquiries, reports |
| **Seller** | `/api/seller` | Enquiries & replies, site visit confirmation/decline, redacted report responses |
| **Reports** | `/api/supervisor/reports` | Report queue, triage, assign, resolve with substantiated flag |
| **Public** | `/api/public` | `GET /passports/:qrToken` unauthenticated QR verification |
| **Admin** | `/api/admin` | User governance, KYC reviews, runtime config thresholds |
| **Notifications** | `/api/notifications` | Fetch notifications and mark as read |
| **Audit** | `/api/audit` | Query audit logs and `GET /verify-chain` cryptographic verification |
| **Locations** | `/api/locations` | Karnataka LGD districts and taluks lookup |

---

## 11. Security & Data Governance

- **Authentication & Token Hygiene:** Short-lived JWT access tokens (`15m`, held in React memory) paired with `httpOnly`, `SameSite=Lax` rotated refresh cookies and `bcryptjs` password hashing.
- **RBAC + Object-Level Policy (`rbac.js`, `policy.js`):** Deny-by-default authorization (`can(user, action, resource)`) verifying ownership, listing status, and reviewer assignment.
- **Tamper-Evident Audit Chain (`audit.service.js`):** SHA-256 hash-chained rows (`hash = sha256(prevHash + canonicalJson(...))`) verifiable via `GET /api/audit/verify-chain`.
- **Input & Transport Hardening:** Zod request validation, Helmet security headers, strict origin CORS, general (`200/min`) and auth (`30/min`) rate limiters, and Multer file size/type controls.
- **DPDP Act 2023 Alignment:** Separates restricted evidence/documents from public-safe Trust Passports, avoids storing raw Aadhaar/PAN numbers, and logs `ConsentRecord` entries.

---

## 12. Getting Started

### Prerequisites
- **Node.js** v18+
- **PostgreSQL 14+ with PostGIS** *(optional for quick local evaluation — the server includes an automatic In-Memory Demo Fallback if PostgreSQL is not running at `localhost:5432`)*

### 1. Install Dependencies
From the root directory (or individually inside `server/` and `client/`):
```bash
npm run install:all
```

### 2. Configure Environment
Copy the example environment file and adjust secrets/database connection if using PostgreSQL:
```bash
cp server/.env.example server/.env
```
*(In PowerShell: `Copy-Item server\.env.example server\.env`)*

### 3. Database Setup (Optional for Full Persistence)
If running PostgreSQL + PostGIS:
```bash
cd server
npx prisma generate
npx prisma migrate dev --name init
node prisma/seed.js
```

### 4. Run Backend & Frontend
Start the backend API server (`http://localhost:5000`):
```bash
cd server
node server.js
```
Start the frontend Vite dev server (`http://localhost:5173`):
```bash
cd client
npx vite --host 0.0.0.0 --port 5173
```

---

## 13. Seeded Demo Accounts & URLs

All demo users share the password **`Password@123`** (also available via quick-fill buttons on `/login`):

| Role | Email | Portal Route |
|---|---|---|
| **Buyer** | `buyer.anand@example.com` | `/buyer` |
| **Seller** | `seller.ramesh@example.com` | `/seller` |
| **Supervisor** | `supervisor@landtrust.kar.gov.in` | `/supervisor` |
| **Senior Supervisor** | `senior.supervisor@landtrust.kar.gov.in` | `/supervisor` |
| **Admin** | `admin@landtrust.kar.gov.in` | `/admin` |

### Key Application Links
- **Home:** `http://localhost:5173/`
- **Buyer Marketplace:** `http://localhost:5173/buyer`
- **Sample Property Detail:** `http://localhost:5173/buyer/property/prop-1`
- **Public QR Trust Passport:** `http://localhost:5173/public/passport/demo-qr-token-prop-1-karnataka`
- **Login:** `http://localhost:5173/login`
- **Backend Health Check:** `http://localhost:5000/health`

---

## 14. Architectural Boundaries & Roadmap

Per `implementation_plan.md`, the system enforces strict anti-bloat boundaries (no speculative blockchain/crypto ledgers, smart contracts, VR tours, or unverified numeric trust scores) and defines post-MVP phases for:
- **Phase 4 (Intelligence):** Tesseract.js / Vision OCR field pre-filling with Kannada numeral normalization (`೦–೯ → 0–9`) and OCR precision/recall analytics.
- **Phase 5 (Hardening):** Offline PWA inspections with AES-GCM WebCrypto local encryption, IndexedDB storage, and idempotent manifest sync; refresh token family revocation.
- **Phase 7 (Post-MVP):** True road-network isochrones (OSRM/Valhalla), authorized Bhoomi / e-Swathu / Kaveri integrations, and structured offer workflows.

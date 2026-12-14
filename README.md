# 🏗️ Karnataka Trusted Land Marketplace (BhoomiTrust)

> **"Trust Before Transaction"** — A digital property marketplace tailored for Karnataka that combines registered seller deed uploads, automated consistency screening, on-ground GPS-validated physical site inspections, OpenStreetMap location intelligence, and transparent **Land Trust Passports**.

---

## 🌟 Key Architecture & Pillars

1. **Physical + Digital Verification:**
   - Multi-document upload (Sale Deed, Khata Certificate, Encumbrance Certificate, Tax Receipts).
   - Dynamic completeness check querying the `DocumentRequirementRule` table by property type and jurisdiction (BBMP Urban, BMRDA Peri-Urban, Gram Panchayat Rural).
   - On-ground physical site inspection with live GPS accuracy validation (tolerance accounts for parcel radius + device accuracy margin).

2. **Categorical Risk Assessment Engine:**
   - Evaluates multi-factor signals (Seller history, Document abstracts, Location proximity, Duplicates).
   - Outputs discrete operational risk bands (**LOW, MEDIUM, HIGH, CRITICAL**) with structured reasons and mandatory operational actions.
   - **No misleading numeric trust scores** exposed in any UI.

3. **Cryptographic & Immutable Audit Trail:**
   - Every status change, supervisor review, and passport issuance is recorded in an append-only, SHA-256 hash-chained `AuditLog`.
   - Verified via `GET /api/audit/verify-chain`.

4. **Land Trust Passport (LTP):**
   - Versioned snapshots with 5-point verification coverage checklist.
   - Granular evidence freshness breakdown: Legal Records (Current/Aging/Due), Physical Inspection (Current/Aging/Due), Nearby Facilities.
   - Mandatory **"What Is Not Covered"** statutory disclosures on every passport.
   - Cryptographic random QR token for unauthenticated, public-safe status checks (`/public/passport/:qrToken`).

---

## 📁 Repository Structure

```
karnataka-land-marketplace/
├── client/                          # React 18 + Vite + Material-UI (MUI)
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/              # Navbar, Sidebar, Footer, DashboardLayout
│   │   │   ├── maps/                # MapView (Leaflet + Radius circles), LocationPicker
│   │   │   ├── property/            # PropertyCard, VerificationBadge, TrustPassportView, NearbyFacilitiesPanel, RiskBadge
│   │   │   └── common/              # StatusBadge, Loader
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register
│   │   │   ├── seller/              # Dashboard, AddProperty (Multi-step Wizard), MyListings, Enquiries, Visits
│   │   │   ├── supervisor/          # Dashboard, Queue (Risk-sorted), PropertyReview, InspectionForm, Reports, AuditLog
│   │   │   ├── buyer/               # Search (Filters + Map Toggle), PropertyDetail, Compare
│   │   │   ├── admin/               # Users & Roles, Platform Config, AuditViewer, ChainVerify
│   │   │   ├── public/              # QRPassportView (No auth public QR scan)
│   │   │   └── shared/              # Home (Landing), Profile & KYC, NotFound
│   │   ├── contexts/                # AuthContext (JWT memory + refresh), ThemeContext (Karnataka Green/Saffron)
│   │   ├── services/                # Axios API instance with automatic 401 refresh queue
│   │   ├── routes/                  # AppRoutes & ProtectedRoute role guards
│   │   ├── utils/                   # formatters (Currency, Area, Dates)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                          # Node.js + Express + Prisma + PostGIS
│   ├── prisma/
│   │   ├── schema.prisma            # Full 30+ model relational schema
│   │   ├── migrations/              # PostGIS raw SQL migrations & indexes
│   │   └── seed.js                  # 31 Karnataka LGD Districts & Taluks, Rules Matrix, Demo Users
│   ├── src/
│   │   ├── config/                  # database.js, constants.js, multer.js, documentPolicy.js
│   │   ├── middleware/              # auth.js, rbac.js, policy.js, validate.js, errorHandler.js
│   │   ├── services/                # stateMachine, risk, consistency, fraud, inspection, passport, audit, etc.
│   │   ├── routes/                  # 14 route modules covering all portals
│   │   ├── jobs/                    # Nightly expiryCheck and freshnessCheck
│   │   ├── utils/                   # gis.js (Haversine + GPS tolerance), areaConversion, nameNormalize, logger
│   │   └── app.js                   # Express application setup
│   ├── server.js                    # Server startup entry
│   ├── .env                         # Environment settings
│   └── package.json
│
├── implementation_plan.md           # 2,900-line comprehensive specification
└── package.json                     # Monorepo management scripts
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- PostgreSQL with PostGIS extension enabled

### 2. Setup Backend
```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
node prisma/seed.js
npm run dev
```

### 3. Setup Frontend
```bash
cd client
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 👥 Seeded Demo Accounts (Password: `Password@123`)

| Role | Email | Access |
|------|-------|--------|
| **Seller** | `seller.ramesh@example.com` | List land parcels, upload deeds, respond to enquiries & reports |
| **Supervisor** | `supervisor@landtrust.kar.gov.in` | Verification queue, abstract keying, GPS physical inspection, approve/reject |
| **Senior Supervisor** | `senior.supervisor@landtrust.kar.gov.in` | High/Critical risk escalations, final sign-off |
| **Buyer** | `buyer.anand@example.com` | Search plots, view Trust Passports, request site visits, report issues |
| **Admin** | `admin@landtrust.kar.gov.in` | User governance, config thresholds, audit chain verification |

# Project Plan — Global Virtual Tourism Platform (Tour360)

**Source Reference:** `Global Virtual Tourism Platform.docx`
**Document Status:** Development-Ready Master Plan (Sprint 0 Baseline)

---

## 1. Executive Summary & Vision

**Tour360** is a global virtual tourism and destination-linked commerce platform enabling customers anywhere in the world to:
1. Discover global destinations (historical monuments, religious/cultural sites, museums, natural attractions, local experiences).
2. Experience **Normal 2D**, **360° Interactive**, **VR (WebXR)**, and **Interactive Historical** virtual tours—both live-guided and pre-recorded.
3. Book **Private, Family, Group, One-to-One, Corporate, or Custom** sessions with verified local guides and historical experts, including pre-booking custom activity requests.
4. Interact with guides in real time via low-latency audio/video and chat.
5. Browse and purchase **destination-linked physical products** (handicrafts, souvenirs, artwork, traditional attire) with tracked home delivery.

---

## 2. Business Model Alignment & Governance Rules

`Global Virtual Tourism Platform.docx` has been aligned across all sections (Sections 1–15) to follow one unified **Centralised Head Office + Company-Owned Branches + Franchise Expansion Model** (`Head Office → Country → State → City → Branch / Franchise`):

1. **Head Office (Full Central Control):** Retains full authority to create, edit, approve, reject, publish, and manage all destinations, tour packages, products, pricing, customer accounts, bookings, payments, refunds, and platform policies.
2. **Company-Owned Branches (`ownershipType: 'company_owned'`):** Can create and manage their own **destinations, tour packages, and products** (and propose pricing on submission), **but every newly created or edited submission defaults to `pending_approval`** and cannot become active or customer-visible until reviewed and approved/published by a **Branch Administrator** or specifically authorised Head Office role.
3. **Franchises (`ownershipType: 'franchise'`):** Unchanged. Franchises **cannot** independently create destinations, tour packages, products, or pricing. They deliver centrally published/approved tours, submit local destination correction requests, manage local schedules/guides, and fulfil allocated product orders.
4. **Role-Based Approval Permissions:** Explicit API-level permissions govern creating/submitting (`*.submit`), reviewing (`*.review`), approving (`*.approve`), rejecting (`*.reject`), and publishing (`*.publish`) branch submissions across `destinations`, `tours`, `tourPackages`, and `products`.
5. **Centralised Customer, Booking & Payment Ownership:** Customer accounts, bookings, payment capture, refunds, and overall Head Office control remain 100% centralised regardless of which branch or franchise fulfils the service.

---

## 3. Scope Management: MVP vs. Full Global Platform

The full vision spans 4 client surfaces, live 360°/WebRTC/WebXR streaming, global multi-currency commerce, and AI features. Development **must** follow a phased scope:

### Phase 1 — Core MVP (Sprints 0–7 + Essential Admin)
| Domain | Included in MVP | Deferred to Post-MVP (Sprints 8–11+) |
| :--- | :--- | :--- |
| **Customer Auth & Profile** | Email/password, Google OAuth, Phone OTP, unified profile, multi-language/currency display | Advanced loyalty tiers, referral programmes |
| **Discovery** | Country/State/City browse, categories, search & filters, destination pages with media & history | AI destination recommendations, complex interactive 3D maps |
| **Virtual Tours** | Normal 2D video (live & recorded) + 360° panoramic tour with hotspots, live chat & two-way audio/video | Full WebXR headset interactions, 3D historical reconstructions, AI live translation & subtitles |
| **Booking Engine** | Slot availability, Group/Private/Family bookings, guide selection or auto-assign, automatic branch assignment | Corporate bulk portal, gift-a-tour vouchers, paid replay entitlements |
| **Custom Activities** | Submit request pre-booking → Branch review → Head Office/Manager approval → Customer fee confirmation | Automated dynamic activity pricing engine |
| **Payments & Ledger** | Razorpay (INR) + Stripe (International), signed webhook verification, server-side refunds, branch/franchise settlement ledger | Multi-country local wallets (PayPal, etc.), automated cross-border payout APIs |
| **Product Marketplace** | Destination-linked product browsing (MVP read/browse + basic cart/checkout in Sprint 9) | Automated international customs/duties & multi-warehouse routing |
| **Admin & Branch Panels** | Built **incrementally from Sprint 1** inside **`tour360-admin`** (`https://admin.<domain>`, `/admin` & `/branch-panel`) with API-level RBAC | Advanced BI analytics, full franchise penalty/compliance automation |

---

## 4. Development Strategy & Guiding Principles

1. **Freeze Core Business Logic Before UI:** Finalise database schemas, booking state machines, RBAC permissions, and payment webhook contracts before building customer screens.
2. **Build Core Admin Alongside Backend:** Do **not** wait until Sprint 10 to build admin screens. Build minimal operational UI in **`tour360-admin`** (`/admin` & `/branch-panel`) as each backend module lands (Destinations in Sprint 2, Tours/Guides in Sprint 3, Bookings in Sprint 5, Payments in Sprint 6).
3. **Separate Customer Website & Admin Repositories:**
   - **`tour360-web`** runs on the **main domain (`https://<domain>`)** and contains **only** Customer & Public WebXR routes (`(public)`, `(customer)`, `/destinations`, `/tours`, `/checkout`, `/virtual-tour`).
   - **`tour360-admin`** runs on a dedicated **subdomain (`https://admin.<domain>`)** and contains Head Office Admin (`/admin`) and Branch/Franchise Operations (`/branch-panel`).
   - **`tour360-backend`** runs on a dedicated **API subdomain (`https://api.<domain>`)** with isolated CORS & subdomain auth cookies.
4. **API-Level Security & Branch-Type Isolation First:** Never rely on hiding frontend menu items. Every endpoint checks JWT + role permissions + hierarchical geo/branch scope (`countryId`, `stateId`, `cityId`, `branchId`) + `ownershipType` enforcement (blocking franchises from `company_owned`-only creation routes and forcing `pending_approval` on all branch submissions).
5. **Financial & Temporal Integrity:**
   - Store all money as **`BIGINT` integer minor units** (e.g., paise/cents) + `CHAR(3)` ISO-4217 currency code, and FX rates as **`NUMERIC(18,8)`**. Never use JS floats for monetary math.
   - Store all timestamps in **UTC (`TIMESTAMPTZ`)** alongside explicit IANA time zones (`Asia/Kolkata`, `America/New_York`).
   - Persist immutable **`JSONB` booking snapshots** (package name, price, currency, inclusions, cancellation policy) at booking creation.
6. **Decoupled Hybrid Streaming Architecture:** MediaMTX and LiveKit are **not** automatically connected. To avoid unnecessary video transcoding or relaying, the Guide Console publishes **two independent streams**: (1) high-bitrate 360°/2D video → **MediaMTX + FFmpeg → HLS/CDN**, and (2) low-latency two-way voice/optional face-cam → **LiveKit WebRTC SFU** (+ **Socket.IO** for chat/hotspots). An optional bridge is used only as a fallback when single-stream hardware requires it.
7. **Separate Multi-Repository Architecture:** Platform services live in **7 separate repositories** (`tour360-web`, `tour360-admin`, `tour360-backend`, `tour360-customer-mobile`, `tour360-infrastructure`, `tour360-shared-contracts`, `tour360-docs`), not a monorepo.

---

## 5. Agile Sprint Roadmap (Sprints 0–11)

> **Note on Cadence:** Designed as 1–2 week sprints depending on team size (solo developer vs. small squad of 2–4). Each sprint is independently testable and produces a verifiable increment.

### Sprint 0 — Product Foundation & Multi-Repo Architecture Freeze
- **Objectives:** Lock requirements, freeze ADRs 01–07, initialise separate Git repositories, design PostgreSQL + Prisma schemas & API contracts.
- **Tasks:**
  - Freeze the 7 Critical Architectural Decisions (ADR-01 through ADR-07 in Section 6 below).
  - Initialise separate repositories: `tour360-web` (main domain), `tour360-admin` (admin subdomain), `tour360-backend` (api subdomain), `tour360-customer-mobile`, `tour360-infrastructure`, `tour360-shared-contracts`, and `tour360-docs`.
  - Configure TypeScript, ESLint, Prettier, CI workflows, separate `development` / `staging` / `production` environment templates, and semantic-versioned `tour360-shared-contracts` (or OpenAPI codegen) across repos.
  - Produce UI/UX wireframes for Customer (Web + Android), Admin, and Branch panels.
  - Finalise PostgreSQL + PostGIS Prisma schema design (`prisma/schema.prisma`), RBAC permission matrix, and OpenAPI/Swagger skeleton.
- **Exit Criteria:** Frozen ADRs 01–07, separate repos bootstrapped with CI & shared contracts publishing, wireframes approved, OpenAPI draft complete.

### Sprint 1 — Backend Core, PostgreSQL + Prisma, Auth, RBAC & Geo/Branch Hierarchy
- **Objectives:** Establish PostgreSQL + PostGIS with Prisma ORM, secure identity, hierarchical RBAC, and the `Head Office → Country → State → City → Branch/Franchise` backbone.
- **Tasks:**
  - Set up **NestJS + TypeScript** in `tour360-backend`, **PostgreSQL + PostGIS** with **Prisma ORM** (`prisma migrate` + seeders), **Redis**, and Docker Compose dev stack (`postgres` + `redis` in `tour360-infrastructure`).
  - Implement Auth: Email/password registration, Google OAuth, Phone + OTP verification, JWT access + refresh tokens, password reset.
  - Implement dynamic Admin-managed Roles & API-level Permissions (`roles`, `permissions`, `role_permissions`, `user_roles` in PostgreSQL + Redis permission-cache invalidation + `GET /me/permissions`, seeded with 17 starter roles including `Branch Administrator`).
  - Build Geo hierarchy CRUD (Countries, States, Cities) and Branch/Franchise onboarding & approval workflow.
  - Build initial Admin/Branch login shell and Audit Log middleware (`audit_logs`).
- **Exit Criteria:** Users can register/login; Super Admin can create geo nodes, onboard/approve branches & franchises, and assign scoped roles; unauthorised API calls return `403`.

### Sprint 2 — Destination Management, Branch Submissions & Cloudflare R2 Media Pipeline
- **Objectives:** Enable Head Office to publish global destinations and enable Company-Owned Branches to create destination submissions (`pending_approval`) with media stored in **Cloudflare R2 + Cloudflare CDN**.
- **Tasks:**
  - Destination CRUD (overview, history, timelines, attractions, operating branch mapping) with `approvalStatus` (`draft` | `pending_approval` | `approved` | `rejected` | `published`).
  - Company-Owned Branch destination creation flow (defaults to `pending_approval`; blocked for Franchises at API level) + Branch Administrator review/approve/reject/publish workflow + `approvalLogs`.
  - Configure **Cloudflare R2** S3-compatible pre-signed upload URLs + image/video processing + **Cloudflare CDN** custom domain delivery (never store large media files in PostgreSQL).
  - Branch & Franchise local correction/update request workflow (`destination_change_requests`).
  - Public search & filter APIs (only `published` & `approved` destinations visible to customers).
  - Admin Destination Management & Approval Queue UI + Company-Owned Branch Destination Submission UI.
- **Exit Criteria:** Head Office publishes destinations directly; Company-Owned Branches submit destinations into `pending_approval` and cannot self-publish; Branch Administrators approve/reject/publish; Franchises cannot create destinations; media uploads cleanly to Cloudflare R2.

### Sprint 3 — Tour Packages, Products Submission Workflow, Guides & Availability Engine
- **Objectives:** Define tour packages (Head Office + Company-Owned Branch `pending_approval` submissions), verify local guides, and prevent scheduling conflicts.
- **Tasks:**
  - Tour & Package CRUD (Basic 2D, Explorer 360°, Premium VR, Historical Expert, Family, Group; min/max participants, inclusions, cancellation policies, central pricing & regional currency rules).
  - Company-Owned Branch tour/package creation defaulting to `pending_approval` (with Branch Administrator / Head Office approval required for both package details and proposed pricing); Franchises restricted to centrally published packages.
  - Guide onboarding & central verification workflow (documents, languages, specialisations, certificates, compensation structure).
  - Central Availability Engine (guide shifts, branch service hours, slot generation with time-zone conversion, PostgreSQL row-level locks + Redis slot cache).
  - Admin Package/Guide verification & approval screens + Branch Guide, Availability & Submission screens.
- **Exit Criteria:** Head Office publishes packages and verifies guides; Company-Owned Branch package submissions enter `pending_approval` until approved; Branch Managers set guide schedules; availability API returns accurate slots in customer time zones.

### Sprint 4 — Customer Web & Android App Foundation (Discovery)
- **Objectives:** Deliver customer-facing discovery experience across `tour360-web` (Next.js) and `tour360-customer-mobile` (React Native CLI Android).
- **Tasks:**
  - Configure `tour360-customer-mobile` (React Native CLI + React Navigation + state management) and `tour360-web` `(public)`/`(customer)` route groups consuming `tour360-shared-contracts`.
  - Implement unified customer auth screens (Email, Google, Phone OTP), country/language/currency selector.
  - Build Home, Search & Filters, Interactive Map (Google Maps / Mapbox), Destination Detail, Package & Guide Detail, Wishlist, and Profile screens.
- **Exit Criteria:** Customer can sign up, switch currency/language, browse destinations/packages/guides, and save wishlists on both Web and Android.

### Sprint 5 — Central Booking Engine & Custom Activity Requests
- **Objectives:** Implement end-to-end booking lifecycle, automatic branch assignment, and custom activity approvals.
- **Tasks:**
  - Implement Booking State Machine (`DRAFT` → `PENDING_APPROVAL` / `AWAITING_PAYMENT` → `CONFIRMED` → `IN_PROGRESS` → `COMPLETED`, plus `CANCELLED`, `REFUND_PENDING`, `NO_SHOW`, `PAYMENT_FAILED`).
  - Implement Automatic Branch Assignment engine (`destination + service availability + active branch territory`).
  - Implement PostgreSQL ACID transaction + `SELECT ... FOR UPDATE` row-level locking (with fast Redis slot locks) during checkout quote & confirmation to eliminate double bookings.
  - Support Private, Family (with invitations), Group (shared capacity), One-to-One, and Custom Tour bookings.
  - Implement Custom Activity Request flow (Customer requests → Branch prices/checks feasibility → Head Office policy approval → Customer accepts extra charge).
  - Admin & Branch Booking Management UI + Customer "My Bookings" UI.
- **Exit Criteria:** Zero double-bookings under concurrent load tests; custom activity request round-trip works end-to-end; immutable `JSONB` booking snapshots saved.

### Sprint 6 — Payments, Webhooks, Refunds & Settlement Ledger
- **Objectives:** Integrate trusted server-side payment processing, refunds, and internal branch/franchise accounting.
- **Tasks:**
  - Integrate Razorpay (INR) and Stripe (International) payment intents/orders.
  - Implement **signed webhook verification** + idempotency keys (never trust client success redirects alone).
  - Implement Central Refund Engine enforcing package cancellation policies & central approval rules.
  - Build Commission / Revenue-Share & Settlement Ledger (`commissions`, `payouts`, branch expenses, franchise fee/deposit/revenue-share tracking).
  - Integrate Notification Engine (FCM push, Email, In-App) for booking/payment confirmations and reminders.
- **Exit Criteria:** End-to-end paid booking with Razorpay/Stripe test cards, webhook-driven confirmation, automated ledger entry, and full/partial refund flow.

### Sprint 7 — Virtual Tour Engine (2D, 360°, Decoupled MediaMTX + LiveKit Streaming)
- **Objectives:** Deliver the core virtual tour product—live and pre-recorded 2D & 360° experiences with decoupled video broadcast and real-time voice/chat interaction.
- **Tasks:**
  - Deploy MediaMTX + FFmpeg ingestion/transcoding pipeline (RTMP/SRT ingest → adaptive HLS/LL-HLS output & recorded tours stored in **Cloudflare R2 + Cloudflare CDN**).
  - Deploy LiveKit (WebRTC SFU) + Socket.IO room orchestration independently for two-way guide/customer audio/video, Q&A, participant roster, and live session controls.
  - Implement **dual-stream publishing** in Guide Live Console (Stream 1: 360° video → MediaMTX; Stream 2: voice + optional face-cam → LiveKit) so video is never unnecessarily transcoded or relayed between MediaMTX and LiveKit; add optional bridge fallback only for constrained single-stream cameras.
  - Build Web 360° player (`tour360-web` using Three.js equirectangular renderer + `hls.js` + CORS + interactive hotspots + LiveKit audio sync).
  - Build Android 2D & 360° player (`tour360-customer-mobile` native/embedded viewer with touch/drag + gyroscope navigation + LiveKit RN audio).
  - Enforce secure session join tokens (`POST /sessions/:id/join` issuing separate signed HLS URL + LiveKit subscriber token).
- **Exit Criteria:** Customer joins a scheduled live 360° tour on Web and Android with zero duplicate video transcoding between MediaMTX and LiveKit, interacts with guide via WebRTC audio/chat, views hotspots, and guide completes session cleanly.

### Sprint 8 — Proper VR (WebXR) Setup & Interactive Historical Experiences
- **Objectives:** Deliver production-grade WebXR headset VR support in `tour360-web`, Android-to-VR handoff, and interactive historical timelines/3D objects.
- **Tasks:**
  - Configure `Three.js` `WebGLRenderer` with `renderer.xr.enabled = true`, `navigator.xr.isSessionSupported('immersive-vr')`, and custom `Enter VR` / `Exit VR` lifecycle controls.
  - Support mono & stereoscopic (`top_bottom` / `side_by_side`) 360° `VideoTexture` via `hls.js` with mandatory CDN CORS (`Access-Control-Allow-Origin`, `crossorigin="anonymous"`).
  - Implement `'local-floor'` / `'local'` `XRReferenceSpace` tracking, dual `XRControllerModelFactory` raycasters + fallback 1.5s gaze reticle for 3D `hotspots`, and Web Audio API `PannerNode` (HRTF) spatial audio synced to `XRViewerPose`.
  - Add `POST /sessions/:id/vr-handoff` QR/deep-link pairing in `tour360-customer-mobile` ("Open in VR Headset Browser") plus graceful fallback to standard 360° mode on non-VR browsers.
  - Build Interactive Historical Experience module (3D object inspection, historical timelines, synchronised guide narration).
  - Enforce HTTPS/TLS on all VR staging/prod origins and profile 72–90 FPS frame budgets, thermal stability, and GPU texture disposal across Meta Quest Browser, Pico Browser, and PCVR Chrome/Edge.
- **Exit Criteria:** WebXR tour runs at target frame rate over HTTPS with CORS-clean `VideoTexture`, working VR controller/gaze hotspots, spatial audio, and Android-to-headset QR handoff.

### Sprint 9 — Destination-Linked Product Marketplace
- **Objectives:** Launch the secondary e-commerce revenue stream with Head Office + Company-Owned Branch (`pending_approval`) product creation and branch-level stock/fulfilment.
- **Tasks:**
  - Product Catalogue CRUD (variants, country-specific pricing, destination links, tax/duty rules): Head Office publishes directly; Company-Owned Branches create products in `pending_approval` awaiting Branch Administrator / Product Manager approval; Franchises cannot create products or change prices.
  - Branch Inventory Allocation & Stock Management (`branchInventory`).
  - Shopping Cart, Separate Physical Order Checkout (isolated from Tour Bookings in backend), Shipping calculation, and Order Tracking.
  - Branch Order Fulfilment UI + Customer Order Tracking & Return/Refund requests.
- **Exit Criteria:** Company-Owned Branch product submissions require approval before appearing in store; customer purchases an approved product, payment clears via central gateway, assigned branch updates stock and ships with tracking number.

### Sprint 10 — Full Operations, Quality Control, Support, CMS & Analytics
- **Objectives:** Complete operational maturity for Head Office and Branches/Franchises.
- **Tasks:**
  - Central Customer Support ticketing + live chat + escalation workflow (booking/branch/guide/order complaints).
  - Quality Control Dashboard (guide punctuality, tour completion rates, customer ratings, franchise compliance & violation/penalty tracking).
  - CMS Management (banners, featured destinations, promotions/coupons).
  - Comprehensive Financial & Operational Reports (country, state, city, branch, franchise).
  - Complete Audit Log viewer with export.
- **Exit Criteria:** Head Office can monitor SLA/quality metrics across all branches, manage coupons/CMS, resolve escalated tickets, and export audit/financial reports.

### Sprint 11 — Global Launch Readiness, Hardening & Hostinger VPS Deployment
- **Objectives:** Validate security, performance, localisation, automated backups, and production reliability on **Hostinger VPS + Docker + Nginx + Cloudflare**.
- **Tasks:**
  - Multi-language i18n audit & multi-currency edge-case testing (FX rounding, taxes).
  - Security audit & penetration testing (OWASP API Top 10, RBAC bypass tests, webhook replay, media token expiry).
  - Load testing (concurrent booking locks, MediaMTX/LiveKit stream scaling, Redis failover).
  - Production **Hostinger VPS** deployment using **Docker + Docker Compose + Nginx + Cloudflare** (DNS, SSL, CDN, WAF), separate staging/production environments, automated PostgreSQL `pg_dump`/WAL backups to Cloudflare R2 + recovery drill, and monitoring/alerting (Prometheus/Grafana or Sentry + uptime checks).
  - Play Store (Android APK/AAB) & Web production release pipeline.
- **Exit Criteria:** Zero critical/high security findings, passing load tests at target concurrency, automated PostgreSQL backup restore drill passed, production monitoring live.

---

## 6. Critical Architectural Decisions to Freeze Before Sprint 1

These seven Architecture Decision Records (**ADR-01 through ADR-07**) define the **final frozen technology and operating architecture**:

| ADR | Decision | Final Recommended Architecture |
| :--- | :--- | :--- |
| **ADR-01** | **Media Storage & Video Hosting** | **Cloudflare R2** for images, videos, 360° media, recorded tours, and documents (via S3-compatible APIs & pre-signed upload URLs). Use **Cloudflare CDN / custom domains** for media delivery. Use **MediaMTX** for live video streaming and **LiveKit** for real-time two-way audio/video (decoupled dual streams). |
| **ADR-02** | **Tour Delivery Modes** | Support **both live and pre-recorded** virtual tours, including **2D and 360°** experiences (plus **WebXR VR** on compatible web/headset browsers). |
| **ADR-03** | **Supply & Operating Entity** | **Centralised Head Office + Company-Owned Branches + Franchises.** Company-owned branches can create destinations, packages, and products subject to authorised approval (`pending_approval` default). Franchises follow the restricted existing model. |
| **ADR-04** | **Product Sales Ownership** | **Head Office** controls the central product catalogue and pricing. **Company-owned branches** can submit products for approval. Branches manage allocated inventory and fulfilment. **Franchises** follow existing restrictions. |
| **ADR-05** | **Initial Market Launch** | **Pilot in India** using **Razorpay** and **one international market** using **Stripe** to validate multi-currency payments, time zones, and international operations. |
| **ADR-06** | **Backend Framework & Database** | **NestJS + TypeScript + PostgreSQL.** Use **Prisma ORM** for database access, migrations, and schema management. Use **Redis** for caching, temporary booking locks, and background processing. |
| **ADR-07** | **Application Hosting & Deployment Architecture** | **Hostinger VPS + Docker + Docker Compose + Nginx + Cloudflare** (DNS, SSL, CDN, security protection). Public website (`tour360-web`) runs on the **main domain (`https://<domain>`)**, while the Admin/Branch portal (`tour360-admin` on `https://admin.<domain>`) and Backend (`tour360-backend` on `https://api.<domain>`) run on dedicated **subdomains**. Keep Cloudflare R2 media storage (`cdn.<domain>`) independent; deploy MediaMTX + LiveKit (`stream.<domain>` / `rtc.<domain>`) on separate VPS infrastructure when required. |

### ADR-07 Component Responsibilities
- **Hostinger VPS:** Deploy **separate** `tour360-web` (main domain), `tour360-admin` (`admin.<domain>`), and `tour360-backend` (`api.<domain>`) containers via Docker and Docker Compose behind Nginx reverse proxy, plus background workers and scheduled jobs.
- **Cloudflare R2:** Store destination images, videos, 360° panoramic media, recorded tours, product images, and documents via S3-compatible APIs and secure pre-signed upload URLs; deliver media through Cloudflare CDN / custom domains.
- **PostgreSQL + Prisma:** Primary database storing users, roles, permissions, destinations, branches, franchises, tours, bookings, payments, inventory, and financial ledgers using relational constraints and ACID transactions.
- **Redis:** Caching, booking availability, temporary slot locks, and BullMQ background job queues.
- **Live Streaming Infrastructure:** MediaMTX for video ingestion/streaming and LiveKit for real-time two-way audio/video (decoupled); deployable on separate VPS infrastructure when traffic and bandwidth require; store recorded sessions in Cloudflare R2.
- **Cloudflare Services:** DNS management, SSL, CDN, and security protection, keeping application hosting and media storage independent.

### Important Development Requirements
- **Do not use MongoDB.** PostgreSQL must be the primary database throughout the project.
- Use **Prisma ORM** with proper versioned database migrations (`prisma migrate`).
- Maintain a modular, scalable, and secure architecture.
- **Never store large media files directly in PostgreSQL** (store only Cloudflare R2 object keys and CDN URLs).
- Use database transactions (`prisma.$transaction` + `SELECT ... FOR UPDATE`) for booking confirmation, payment records, and settlement calculations.
- Implement automated PostgreSQL backups and periodic recovery testing.
- Keep **development**, **staging**, and **production** environments strictly separate.
- Design infrastructure so additional VPS servers and streaming nodes can be added horizontally without rewriting the application.

---

## 7. Key Technical & Operational Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Double-booking guides or group seats** | Customer dissatisfaction, manual refunds | PostgreSQL ACID transactions + `SELECT ... FOR UPDATE` row-level locks + `CHECK (capacity_booked <= capacity_total)` (paired with fast Redis slot locks) |
| **Redundant MediaMTX ↔ LiveKit video transcoding** | High server CPU/bandwidth cost and added latency | Keep MediaMTX (360° HLS video) and LiveKit (two-way audio/face-cam) decoupled; Guide Console publishes separate purpose-built streams; use bridge only when hardware forces single-stream ingest |
| **WebXR VideoTexture CORS / HTTP blocks** | Black screen or WebXR disabled in headset browsers | Serve all VR origins over HTTPS/TLS, configure CDN `Access-Control-Allow-Origin` headers on HLS segments, and set `crossorigin="anonymous"` on `<video>` elements |
| **React Native WebXR limitation** | WebXR does not run natively inside React Native | Keep Android (`tour360-customer-mobile`) focused on native 2D & 360° gyroscope players + provide QR/deep-link handoff (`POST /sessions/:id/vr-handoff`) to `tour360-web` WebXR on headsets |
| **Payment redirect spoofing** | Fraudulent unpaid bookings marked confirmed | State transitions to `CONFIRMED` **only** via verified server-side gateway API + HMAC-signed webhooks |
| **Branch/Franchise data leakage or unapproved publishing** | Brand/financial inconsistency or unvetted content going live | Strict API-level RBAC + tenant/branch scoping + `ownershipType` checks; all Company-Owned Branch creations locked to `pending_approval` until Branch Administrator / Head Office approval; Franchises blocked from creation endpoints |
| **Destination filming & privacy compliance** | Legal takedowns at heritage sites | Require site filming permit metadata, guide camera consent flags, and Head Office content approval before publishing any destination/tour |

---

## 8. Post-MVP Expansion Roadmap (Phase 2+)

Once Sprints 0–11 are stable in production:
- **AI Tour Assistant & Recommendations:** RAG-based destination Q&A and personalised tour discovery.
- **Real-Time Multi-Language Subtitles & AI Guide Translation:** Speech-to-text + translation overlay during live WebRTC/HLS sessions.
- **Native VR Headset App:** Dedicated Meta Quest / Android XR client if WebXR traffic warrants native investment.
- **Growth & B2B Channels:** Corporate bulk portals, Gift-a-Tour vouchers, Loyalty Points, Referral Programme, Paid Tour Recordings, and Digital Souvenirs.

---

## 9. Current Implementation & Verification Snapshot

- **Backend, Web & Admin Stack:** Sprints 0–11 modules, PostgreSQL/PostGIS Prisma migration (`20261206140741_init`), database seeder (`admin@tour360.com`), Docker Compose (`postgres` `:5433`, `redis` `:6380`, `mediamtx` `:1935/:8888/:8890`, `livekit` `:7880/:7881`), WebXR + `livekit-client` player (`tour360-web`), and the unified `tour360-admin` UI (`PortalShell`, `ResponsiveDialog`, `DateRangePicker`, paginated `DataTableCard` with Reset & `⋮` `RowActionMenu`, `/admin/destinations`, `/branch-panel/guides`) are implemented and verified.
- **Pending Before Store Release / Live Production:**
  - Initialize native `android/` Gradle wrapper & compile release APK/AAB in `tour360-customer-mobile` (requires Java JDK + Android SDK build environment).
  - Supply production Cloudflare R2, Razorpay/Stripe, Google OAuth, and OTP provider keys in `.env.prod` and run live multi-user integration/load tests against PostgreSQL + Redis + MediaMTX + LiveKit.

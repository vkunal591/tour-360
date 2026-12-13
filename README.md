# Tour360 — Global Virtual Tourism & Commerce Platform

> Explore the world without physically travelling. Book live and 360°/VR experiences, interact with verified local historical experts, discover heritage, and purchase destination-linked products worldwide.

## Business & Operating Model

Tour360 operates on a **Centralised Head Office + Company-Owned Branches + Franchise Expansion Model** (`Head Office → Country → State → City → Branch / Franchise`):

- **Main Company / Head Office** retains full control to create, edit, approve, reject, publish, and manage all global destinations, tour packages, products, pricing, customer accounts, bookings, payments, and quality standards.
- **Company-Owned Branches** (`ownership_type = 'company_owned'`) can create and manage their own destinations, tour packages, and products, **defaulting to `pending_approval`** on creation and requiring approval from a **Branch Administrator** or authorised Head Office role before becoming active/published. They also execute live tours, manage verified local guides, and fulfil allocated product orders.
- **Franchises** (`ownership_type = 'franchise'`) remain unchanged: they **cannot** independently create destinations, tour packages, products, or pricing. They operate on centrally published/approved catalogue items, submit local correction requests, manage verified guides/schedules, and fulfil assigned bookings/orders.
- **Unified Customer Experience**: Customers interact with one brand, one account, one booking engine, and one support system across web (`Next.js`) and Android (`React Native CLI`), regardless of whether Head Office, a company-owned branch, or a franchise fulfils the experience.

---

## Documentation Suite

All development specifications live in [`docs/`](./docs/):

| Document | Purpose |
| :--- | :--- |
| [Project Plan](./docs/PROJECT_PLAN.md) | Master development plan, business-model governance, MVP scope, Sprint 0–11 Agile roadmap, risk register, and frozen ADRs 01–07 |
| [Product Requirements (PRD)](./docs/PRD.md) | Complete feature specifications for Customer Platform (Web + Android), Main Admin Panel, Branch/Franchise Panel, Virtual Tour Engine, WebXR VR, Marketplace, and Monetisation |
| [Technical Architecture](./docs/ARCHITECTURE.md) | Separate multi-repo architecture, Next.js route-group isolation, NestJS + Prisma backend modules, RBAC, decoupled MediaMTX + LiveKit streaming, and WebXR/360° setup |
| [Database Architecture](./docs/DATABASE.md) | PostgreSQL + PostGIS + Prisma ORM relational schema, foreign keys, ENUMs, booking snapshots, minor-unit currency storage, indexes, and `SELECT ... FOR UPDATE` locking |
| [API & Realtime Contracts](./docs/API.md) | Versioned REST API (`/api/v1/*`), Admin, Branch & VR handoff endpoints, Socket.IO events, and API-level permission enforcement |
| [Booking & Payment Flows](./docs/BOOKING-FLOW.md) | Submission approval workflow, booking state machine, automatic branch assignment, ACID + row-lock concurrency control, webhook verification, and settlement ledger |
| [Deployment & Infrastructure](./docs/DEPLOYMENT.md) | Hostinger VPS + Docker + Nginx + Cloudflare, independent MediaMTX & LiveKit SFU configs, WebXR HTTPS/CORS, Cloudflare R2, PostgreSQL backups, and launch checklist |

---

## Target Multi-Repository Architecture (Separate Repositories)

Platform components are developed and deployed in **separate, independent repositories** (not a monorepo), with the public website on the **main domain** and the admin portal & backend on dedicated **subdomains**:

```text
1. tour360-web/                # Main Domain (https://<domain>) — Next.js Customer Public Website + WebXR VR Player
2. tour360-admin/              # Subdomain (https://admin.<domain>) — Next.js Head Office Admin & Branch/Franchise Portal
3. tour360-backend/            # Subdomain (https://api.<domain>) — NestJS API, PostgreSQL + PostGIS (Prisma), Redis, Socket.IO
4. tour360-customer-mobile/    # React Native CLI Android app (2D + 360° touch/gyro, LiveKit RN, WebXR QR handoff)
5. tour360-infrastructure/     # Dockerfiles, docker-compose, MediaMTX, LiveKit, FFmpeg presets, Nginx, pg_dump scripts
6. tour360-shared-contracts/   # Versioned npm package / OpenAPI SDK (DTOs, Zod/validation, capabilities, constants)
7. tour360-docs/               # Complete project documentation (this suite)
```

---

## Core Tech Stack Summary

| Layer | Technology |
| :--- | :--- |
| **Customer Mobile (Android)** | React Native CLI, TypeScript (2D + 360° touch/gyro + LiveKit RN + WebXR headset handoff) |
| **Web (Customer, Admin, Branch)** | Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion |
| **360° & VR Rendering** | Three.js (`WebGLRenderer.xr`), WebXR Device API (`immersive-vr`, XR controllers, HRTF spatial audio) |
| **Backend API** | Node.js + TypeScript (**NestJS**) |
| **Database & ORM** | **PostgreSQL + PostGIS** with **Prisma ORM** (migrations, ACID transactions, row locks) |
| **Cache & Queues** | **Redis** (caching, temporary booking locks, BullMQ background jobs) |
| **Streaming & Realtime** | MediaMTX (RTMP/SRT → HLS/LL-HLS), FFmpeg, LiveKit WebRTC SFU (decoupled voice/cam), Socket.IO |
| **Storage & CDN** | **Cloudflare R2** (S3-compatible pre-signed uploads) + **Cloudflare CDN / custom domains** |
| **Payments** | Razorpay (India) & Stripe (International) |
| **Notifications & Maps** | Firebase Cloud Messaging (FCM), Google Maps / Mapbox |
| **Hosting & Deployment** | **Hostinger VPS + Docker + Docker Compose + Nginx + Cloudflare** (DNS, SSL, CDN, WAF) |

---

## Recommended Starting Sequence

1. **Review Frozen ADRs 01–07** in [`docs/PROJECT_PLAN.md`](./docs/PROJECT_PLAN.md#6-critical-architectural-decisions-to-freeze-before-sprint-1) (Hostinger VPS + Cloudflare R2 + NestJS + PostgreSQL + Prisma + Redis + Razorpay/Stripe).
2. **Execute Sprint 0 & Sprint 1** to provision the separate repositories, publish initial `tour360-shared-contracts`, lock PostgreSQL migrations, and build Auth + API-level RBAC.
3. **Build Core Admin Panel alongside Backend** from Sprint 1–2 (do not defer all admin tooling to Sprint 10) so destinations, packages, branches, submissions, and bookings can be seeded and tested continuously.

---

## Current Platform Status (Sprints 0–11 Implemented)

All six codebase repositories (`tour360-shared-contracts`, `tour360-backend`, `tour360-web`, `tour360-admin`, `tour360-customer-mobile`, and `tour360-infrastructure`) are implemented:

| Repository | Local Dev URL / Port | Current Implemented Scope |
| :--- | :--- | :--- |
| **`tour360-backend`** | `http://localhost:4000` (`dist/src/main.js`) | Auth + JWT/RBAC/OwnershipType guards, Geo/Branches, Submissions (`pending_approval` + `ApprovalLog`), Cloudflare R2 presign, Tours & Availability, Bookings (`SELECT ... FOR UPDATE`), Payments/Webhooks/Commissions/Refunds/Payouts, StreamingModule (MediaMTX + HS256 LiveKit JWT + Socket.IO `/realtime` + VR Handoff), MarketplaceModule (`Cart`, `BranchInventory`, `Order`), OperationsModule (Support, Quality, CMS/Coupons, Reports, Audit Logs), security middleware, and `/health/ready`. Verified: **9/9 Jest suites (29/29 tests)** using mocked Prisma/Redis + live PostGIS migration `20261206140741_init` & seed. |
| **`tour360-web`** | `http://localhost:3000` | Public Discovery, Auth (`/login`), Bookings & Custom Activity Builder (`/bookings`, `/bookings/new`), Marketplace & Order Tracking (`/marketplace`, `/orders`), Customer Support (`/support`), and Three.js WebXR 360° Player (`/virtual-tour/[sessionId]`) with `hls.js`, `livekit-client`, Socket.IO Q&A, VR controller raycasting, HRTF audio, and headset handoff. |
| **`tour360-admin`** | `http://localhost:3001` (`/admin` & `/branch-panel`) | Unified `PortalShell` deep-navy parent-child navigation, Light & Dark modes, KPI cards, Donut & Area Trend charts, paginated `DataTableCard` with calendar `DateRangePicker`, Reset icon, `⋮` `RowActionMenu`, and viewport-responsive `ResponsiveDialog` forms across `/admin` (`users`, `roles-permissions`, `branches`, `destinations`, `submissions`, `bookings`, `guides`, `marketplace`, `finance`, `support`, `quality`, `cms`, `reports`, `settings`) and `/branch-panel` (`bookings`, `guides`, `live-console`, `orders`, `submissions`, `finance`). |
| **`tour360-customer-mobile`** | React Native TypeScript app | `LoginScreen`, `DiscoverScreen`, `BookingsScreen`, `ShopScreen`, `LiveTourScreen` (decoupled HLS + VR Handoff linking), `ProfileScreen`, i18n, and ThemeProvider (`tsc --noEmit` passing; native `android/` Gradle generation & APK build pending local Java JDK / Android init). |
| **`tour360-infrastructure`** | Docker (`5433`, `6380`, `1935`, `8888`, `7880`) | `docker-compose.dev.yml` (mapped `5433:5432` PostgreSQL/PostGIS & `6380:6379` Redis to avoid host collisions), `docker-compose.prod.yml`, app `Dockerfile`s, `nginx/tour360.conf`, `mediamtx.yml`, `livekit.yaml`, R2 backup/restore scripts, and `LAUNCH_CHECKLIST.md`. |

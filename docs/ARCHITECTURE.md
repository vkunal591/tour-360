# Technical & System Architecture — Tour360

---

## 1. High-Level Architectural Overview

Tour360 follows a **centralised, multi-repository architecture** with the public customer website (`tour360-web`) on the **main domain (`https://<domain>`)**, and both the Admin/Operations portal (`tour360-admin` on `https://admin.<domain>`) and Backend API (`tour360-backend` on `https://api.<domain>`) on **dedicated subdomains**.

```text
+-------------------------------------------------------------------------+
|        ADMIN & OPERATIONS PORTAL (tour360-admin @ admin.<domain>)       |
|   /admin (Head Office, Dynamic RBAC, Approvals)  |  /branch-panel       |
+------------------------------------+------------------------------------+
                                     |
+------------------------------------v------------------------------------+
|              CENTRAL BACKEND (tour360-backend @ api.<domain>)           |
|   Node.js + TypeScript (NestJS)  |  REST (/api/v1) + Socket.IO + RBAC   |
|   PostgreSQL + PostGIS (Prisma)  |  Redis (Cache/Queues) | R2 + CF CDN  |
|   MediaMTX (stream.<domain>) <-- [Decoupled] --> LiveKit (rtc.<domain>) |
|   Hostinger VPS (Docker + Nginx + Cloudflare) | Razorpay & Stripe + FCM |
+------------------------------------+------------------------------------+
                                     |
+------------------------------------v------------------------------------+
|             CUSTOMER PLATFORMS (Zero Admin/Branch Code)                 |
|  - tour360-web @ https://<domain> (Main Domain: Public, Bookings,       |
|    Marketplace, Checkout, /virtual-tour [Three.js + WebXR VR])          |
|  - tour360-customer-mobile (React Native CLI Android)                   |
+-------------------------------------------------------------------------+
```

---

## 2. Multi-Repository Structure & Workspace Responsibilities

Each major component lives in its **own separate Git repository** (not a monorepo), with shared DTOs, validation schemas, and constants distributed via a versioned `tour360-shared-contracts` package or OpenAPI codegen:

```text
1. tour360-web/                        # Main Domain (https://<domain>) — Alpine Azure Travel Reference UI Customer Platform
   └── src/
       ├── app/
       │   ├── (public)/               # 10-band Reference Landing + Overlapping Search (/), Destinations Directory + Hub Map (/destinations & [slug]), Place-Linked Artisan Shop (/marketplace), Sign-In (/login)
       │   ├── (customer)/             # Customer Portal: /bookings, /bookings/new, /orders, /support (uniform multi-tab tables + ⋮ actions)
       │   └── virtual-tour/           # Live/VOD 2D, 360° (Three.js), WebXR VR + in-stream place-linked craft overlay
       ├── components/
       │   ├── charts/                 # CustomerCharts (KpiMetricTile, ExplorationBarChart SVG, SpendingBreakdownDonut SVG, ProgressMetricBars, WorldHubVectorMap)
       │   ├── destinations/           # FeaturedDestinationsInteractive (Top View Box, Full-View 360°), PlaceLinkedProductsDrawer (2x4 Grid/5-List switcher + ProductDetailDialog)
       │   ├── hero/                   # PanoramaSphereCanvas (shared seam-free Three.js 360° sphere) & Hero360Stage (Full-width 360° hero with projected hotspots & zoom)
       │   ├── home/                   # GlobalExplorationStage, PackagesShowcase, CustomJourneyPlanner, RealHubMap, CollectionsGallery (Horizon Accordion) & TestimonialsOrbitalStage (3D Orbital Arc)
       │   ├── layout/                 # Floating Glass / Sticky SiteHeader (Parent+Child menus, Light/Dark, Lang/Currency, Bell), Pre-Footer Vista + Black Architectural SiteFooter
       │   └── ui/                     # CustomerDataTableCard, RowActionMenu (⋮), SectionHeading (ghost watermark), StatusBadge, ResponsiveDialog, ConfirmDialog, DetailGrid
       └── three/core/                   # ThreeStage & WebGL helpers reserved for the /virtual-tour/[sessionId] 360°/WebXR player

2. tour360-admin/                      # Subdomain (https://admin.<domain>) — Admin & Operations ONLY
   └── src/
       ├── components/
       │   ├── layout/PortalShell.tsx  # Collapsible parent-child navy sidebar (search filter, query-aware active state, auto-expand, permission hiding) + topbar (Theme/Lang/Currency/Bell/Profile)
       │   ├── dashboard/              # KpiStatCard, RevenueDonutChart, RevenueTrendChart, ServiceMiniTiles, DestinationProgressList
       │   └── ui/                     # ResponsiveDialog (sm/md/lg/xl), ConfirmDialog, DetailGrid, DataTableCard (tabs, pagination, reset), DateRangePicker, RowActionMenu (⋮), StatusBadge
       └── app/
           ├── login/                  # Dedicated Staff, Admin, Branch & Guide login (with quick dev demo presets)
           ├── admin/                  # Head Office & Branch Administrator Portal:
           │                           # dashboard, customers, employees, users, roles-permissions, guides,
           │                           # bookings, destinations, branches, submissions, marketplace,
           │                           # finance, support, quality, cms, reports, settings
           └── branch-panel/           # Branch, Franchise & Verified Guide Portal:
                                       # dashboard, bookings, employees, guides, live-console,
                                       # orders, submissions (company_owned), finance, profile

3. tour360-backend/                    # Subdomain (https://api.<domain>) — NestJS + PostgreSQL + Prisma
   ├── prisma/                         # Modular model-named Prisma schema (prisma/schema/*.prisma), migrations & seeders
   └── src/
       ├── modules/                    # auth, users, geo, branches, franchises, guides,
       │                               # destinations, tours, availability, bookings,
       │                               # activities, streaming, payments, products, orders,
       │                               # commissions, payouts, reviews, support,
       │                               # notifications, analytics, audit, approvals
       ├── common/                     # Guards (JWT, Permissions, Scope, OwnershipType), money/tz utils
       ├── config/                     # Typed env validation
       └── main.ts

4. tour360-customer-mobile/            # React Native CLI (Android)
   ├── android/
   └── src/
       ├── components/
       ├── screens/
       ├── navigation/
       ├── services/                   # API client, 360° player, LiveKit RN, WebXR QR handoff
       ├── store/
       ├── hooks/
       ├── features/                   # auth, destinations, tours, bookings, payments, marketplace, profile
       └── utils/

5. tour360-infrastructure/             # Infrastructure-as-Code & Ops
   ├── docker/                         # Dockerfiles & compose files (dev/staging/prod)
   ├── streaming/                      # mediamtx.yml, livekit.yaml, FFmpeg ABR presets
   ├── nginx/                          # Reverse proxy (main domain + admin/api/stream/rtc subdomains)
   └── deployment/                     # PostgreSQL pg_dump/WAL backup & rolling deploy scripts

6. tour360-shared-contracts/           # Versioned npm package / OpenAPI generated SDK
   ├── shared-types/                   # Shared TS interfaces, enums, booking/order/approval states
   ├── api-client/                     # Typed HTTP + Socket.IO clients
   ├── validation/                     # Zod / DTO validation schemas
   └── constants/                      # Permission capability keys, currency/geo/error/toast constants

7. tour360-docs/                       # Central architecture, PRD, DB, API & deployment docs
```

### Physical Isolation & Cross-Subdomain Session Rules
- **Complete Separation:** `tour360-web` (`https://<domain>`) and `tour360-admin` (`https://admin.<domain>`) are independent Next.js builds and deployments—public users never download admin/branch client code, and `admin.<domain>` can enforce stricter Cloudflare WAF / Zero Trust rules without impacting SEO.
- **CORS & Cookie Isolation:** `tour360-backend` (`https://api.<domain>`) configures `CORS_ORIGINS=https://<domain>,https://www.<domain>,https://admin.<domain>` with `credentials: true` and uses distinct refresh-token cookie names (`tour360_customer_rt` vs `tour360_admin_rt`) so customer and staff logins never collide.

---

## 3. Security, RBAC & Hierarchical Data Scoping

Every protected backend endpoint enforces **four layers** of authorisation via NestJS Guards:
1. **Authentication Guard:** Validates short-lived JWT access tokens (plus Redis-backed refresh token rotation & revocation).
2. **Permission Guard (`@RequirePermissions(...)`):** Checks granular API capability keys (`destination.submit`, `destination.review`, `destination.approve`, `destination.reject`, `destination.publish`, `tour.submit`, `tour.review`, `tour.approve`, `tour.reject`, `package.submit`, `package.approve`, `product.submit`, `product.review`, `product.approve`, `product.reject`, `product.publish`, `pricing.manage`, `booking.read`, `payment.refund`, `branch.update`, `settings.manage`). **Roles and role-to-permission assignments are managed dynamically in the Admin Panel (`/admin/roles-permissions`)**, stored in PostgreSQL (`roles`, `permissions`, `role_permissions`, `staff_roles`), cached in Redis per actor (`customer`, `staff`, `guide`), and invalidated immediately whenever an Admin edits a role or staff assignment. Frontend clients resolve live permissions via `GET /api/v1/me/permissions`. Hiding UI menus is never relied upon for security.
3. **Scope / Tenant Guard (`ScopeGuard`):** Filters and authorises records against the caller's organisational scope:
   - `Super Admin` / `Head Office Admin` / `Branch Administrator`: Global or assigned-territory access.
   - `Country Manager`: `country_id` match.
   - `State Manager`: `state_id` match.
   - `City Manager`: `city_id` match.
   - `Branch Manager` / `Franchise Manager` / Local Staff (`admin_staff`) / Verified `Guide` (`guides`): `branch_id` (and for guides, `guide_id`) match.
   - `Customer` (`customers`): `customer_id` ownership match.
4. **Branch Ownership & Approval Guard (`OwnershipTypeGuard`):**
   - Permits `POST /branch/destinations`, `POST /branch/tours`, `POST /branch/tours/:id/packages`, and `POST /branch/products` **exclusively** for `branch.ownership_type === 'company_owned'`, returning `403 Forbidden` for `franchise` branches.
   - Forces `approval_status = 'pending_approval'` on every Company-Owned Branch creation or major edit, ensuring unapproved items never surface on customer endpoints.

### Sensitive Actions & Auditability
- **Approval Workflows:** Branch onboarding, guide verification, **Company-Owned Branch destination/package/product submissions**, branch/franchise destination correction requests, custom activity fee overrides, and refunds require explicit state-transition approvals by authorised roles (`Branch Administrator` / Head Office).
- **Audit & Approval Logging (`audit_logs`, `approval_logs`):** Interceptors record `actor_type`, `actor_staff_id` / `actor_guide_id`, `actor_role`, `action`, `resource_type`, `resource_id`, `diff` (`JSONB`), review comments, `ip_address`, and `created_at_utc`.
- **Customer Data Protection:** Branch panels receive only masked/operational customer fields needed to run a tour or ship a physical order.

---

## 4. Decoupled Streaming Architecture (MediaMTX + LiveKit + Socket.IO)

**Critical Architectural Rule:** **MediaMTX and LiveKit are independent systems and are NOT automatically connected.**
Do not redundantly transcode or relay the same high-bitrate 360° video stream between MediaMTX and LiveKit.

### Recommended Dual-Stream Topology (`stream_topology = 'dual_stream'`)
The Guide Live Console publishes **two separate, purpose-built streams**:
1. **Stream 1 — 360° / 2D Video Broadcast → MediaMTX:**
   - Guide 360° camera / encoder pushes RTMP/SRT directly to **MediaMTX** → **FFmpeg** adaptive bitrate packaging → **HLS / LL-HLS segments and recorded sessions on Cloudflare R2 + Cloudflare CDN**.
   - Optimised for high-resolution 4K/6K equirectangular video and large group scale; MediaMTX/LiveKit can be moved onto dedicated streaming VPS nodes independently of Hostinger app VPS as bandwidth scales.
2. **Stream 2 — Interactive Two-Way Audio & Optional Guide Face-Cam → LiveKit SFU:**
   - Guide Console and booked customers join a **LiveKit WebRTC SFU** room for sub-second two-way voice Q&A and optional low-bitrate guide face-cam.
3. **Control & Realtime Sync → Socket.IO:**
   - Carries live text chat, 360°/VR hotspot triggers, participant roster, and session start/end events.

```text
[Guide Console / 360° Camera]
   |
   +--> (Stream 1: 360° Video via RTMP/SRT) --> [MediaMTX] --> [FFmpeg] --> [HLS on Cloudflare R2 + CDN]
   |                                                                               |
   |   *** NO automatic connection / NO duplicate 360° video relay ***             v
   |                                                                      [Customer VideoTexture]
   +--> (Stream 2: Voice + Optional Face-Cam) <--> [LiveKit WebRTC SFU] <--> [Customer Audio/RTC]
                                                                                   ^
[Socket.IO Gateway + Redis Adapter] <----------------------------------------------+
  (Chat, interactive hotspot cues, participant events, session start/end)
```

- **Optional Bridge Fallback (`stream_topology = 'bridged'`):** Only if a hardware 360° camera cannot open two simultaneous upstream connections, deploy an explicit MediaMTX ↔ LiveKit bridge (LiveKit Ingress via RTMP/SRT or dedicated relay worker) as an opt-in fallback, accepting the extra CPU/transcoding cost.

### 4.1 Proper VR & WebXR Setup (`tour360-web`)

| Requirement | Implementation Specification |
| :--- | :--- |
| **Rendering Engine** | `Three.js` `WebGLRenderer` with `renderer.xr.enabled = true`; inverted `SphereGeometry` mapped to `THREE.VideoTexture` fed by `hls.js`. Supports `stereo_layout`: `'mono'`, `'top_bottom'`, and `'side_by_side'`. |
| **WebXR Session Lifecycle** | Feature-detect via `navigator.xr.isSessionSupported('immersive-vr')`; request `'local-floor'` (with `'local'` fallback) `XRReferenceSpace`. Automatically fall back to drag/zoom 360° mode on non-VR browsers. |
| **VR Controllers & Gaze Raycasting** | Mount dual `XRControllerModelFactory` raycasters + a fallback 1.5s gaze reticle to select 3D `hotspots` (info cards, historical timelines, 3D artefact models) inside VR without leaving headset mode. |
| **Spatial Audio (HRTF)** | Web Audio API `AudioContext` + `PannerNode` (`panningModel: 'HRTF'`) updated per frame from `XRViewerPose` orientation; LiveKit guide audio routed cleanly into Web Audio. |
| **Mandatory HTTPS & CDN CORS** | WebXR requires **HTTPS** on all origins (including staging/headset tests). Cloudflare R2 + Cloudflare CDN must serve `Access-Control-Allow-Origin` and `<video crossorigin="anonymous">` so `VideoTexture` does not taint WebGL. |
| **Frame Budget & Memory Hygiene** | Target 72–90 FPS on standalone headsets (Meta Quest Browser, Pico Browser, PCVR Chrome/Edge); adapt HLS bitrate dynamically; dispose geometries, materials, textures, and audio nodes on `sessionend`. |
| **Android-to-VR Handoff** | `tour360-customer-mobile` handles native 2D + 360° (touch + gyroscope) and displays an **"Open in VR Headset Browser"** QR/deep-link via `POST /api/v1/sessions/:id/vr-handoff`. |

### Session Security
- Customers cannot access raw MediaMTX, HLS, or LiveKit rooms directly.
- `POST /api/v1/sessions/:id/join` verifies a `CONFIRMED` booking within the join window and returns a short-lived signed HLS URL + scoped LiveKit subscriber token.

---

## 5. PostgreSQL, Multi-Currency, Time Zone & Data Integrity Architecture

1. **PostgreSQL + PostGIS + Prisma ORM Primary Store:** All transactional, relational, geospatial, and ledger state lives in PostgreSQL managed via **Prisma ORM** (`prisma/schema/*.prisma`, `prisma migrate`) with physically isolated actor tables (`customers`, `admin_staff`, `guides`), using `prisma.$transaction` + `SELECT ... FOR UPDATE` row locks for booking/inventory/settlement integrity. **Never store large media files in PostgreSQL**—store only Cloudflare R2 object keys and Cloudflare CDN URLs.
2. **Monetary Representation:** Store money as `BIGINT` integer minor units (`amount_minor`) + `CHAR(3)` currency code, and FX conversion rates as `NUMERIC(18, 8)`. Zero floating-point math.
3. **Time Zones:** Store all timestamps in UTC (`TIMESTAMPTZ`) alongside IANA time zones (`Asia/Kolkata`) on `destinations` and `branches`.
4. **Async Queues (Redis + BullMQ):** Media transcode hooks, scheduled tour reminders (24h / 1h / 15m), webhook retries, and settlement aggregation run asynchronously in Redis-backed workers.

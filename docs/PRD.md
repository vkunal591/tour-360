# Product Requirements Document (PRD) — Tour360

**Product:** Global Virtual Tourism Platform
**Operating Model:** Centralised Head Office + Company-Owned Branches + Franchise Expansion

---

## 1. Product Overview

Tour360 enables customers globally to explore destinations virtually via 2D video, 360° panoramic tours, VR (WebXR), and interactive historical experiences, guided live by verified local experts—while also purchasing destination-linked physical products under a single unified brand.

### Core Platform Divisions
1. **Customer Platform (`tour360-web` on Main Domain `https://<domain>` + `tour360-customer-mobile` Android):** Unified consumer app for discovery, booking, live/recorded 2D/360°/WebXR playback, custom activity requests, product shopping, and support. Contains zero internal admin or branch code.
2. **Main Admin Panel (`tour360-admin` `/admin` on `https://admin.<domain>`):** Dedicated internal control plane managing countries, states, cities, branches, franchises, dynamic roles & permissions, branch submission approvals, destinations, tour packages, pricing, products, guides, payments, refunds, quality, and audit logs.
3. **Branch & Franchise Management Panel (`tour360-admin` `/branch-panel` on `https://admin.<domain>`):** Operations portal for branch/franchise managers, local employees, and guides to submit branch content (Company-Owned only, `pending_approval`), manage schedules, assigned bookings, custom activity feasibility, live tours, and allocated product fulfilment.

---

## 2. Centralised Governance Rules (Non-Negotiable Business Logic)

| Business Function | Main Company / Head Office | Company-Owned Branch | Franchise |
| :--- | :--- | :--- | :--- |
| **Destinations** | Create, edit, approve, reject, publish, archive | Create & manage own destinations (**defaults to `pending_approval`**; requires Branch Administrator / authorised approval to publish) | **Cannot create**; view published destinations & submit local correction requests |
| **Tour Packages & Tours** | Create, edit, approve, reject, publish, set inclusions | Create & manage own tours/packages (**defaults to `pending_approval`**; requires Branch Administrator / authorised approval to publish) | **Cannot create**; deliver centrally published/approved tours |
| **Tour & Product Pricing** | Full control to set, approve, schedule, and modify global/regional prices | Propose pricing on branch submissions (locked until approved by Branch Administrator / Head Office) | **Cannot create or modify** |
| **Product Catalogue** | Create, approve, publish, manage SKUs & variants | Create & manage own products (**defaults to `pending_approval`**; requires Branch Administrator / authorised approval to publish) | **Cannot create**; view, sell & fulfil assigned products |
| **Inventory** | Allocate central stock to branches | Manage own/allocated branch stock & fulfil orders | Update assigned stock & fulfil orders |
| **Customer Accounts** | Full central ownership | Operational view restricted to assigned bookings/orders | Operational view restricted to assigned bookings/orders |
| **Booking & Refund Policies** | Define rules; approve policy exceptions & refunds | Follow rules; submit refund/exception requests | Follow rules; submit refund/exception requests |
| **Discounts & Marketing** | Create central campaigns & promo codes | Apply authorised offers; local promotion | Apply authorised offers; local promotion |
| **Guides** | Define standards; verify docs; approve/suspend | Onboard candidates; manage local schedules & assign to bookings | Onboard candidates; manage local schedules & assign to bookings |
| **Payments & Settlements** | Capture all customer payments centrally; settle branches | View authorised branch earnings, expenses & payouts | View authorised franchise revenue share, fees & payouts |

> **Submission Approval Rule:** Every destination, tour package, or product created by a **Company-Owned Branch** enters `pending_approval` by default. It remains invisible on Customer platforms until reviewed and approved/published by a **Branch Administrator** or specifically authorised Head Office role. **Franchises** have zero creation access for destinations, packages, products, or pricing.

---

## 3. Customer Platform Requirements

### 3.1 Registration, Authentication & Unified Account
- **Auth Methods:** Email + Password, Google OAuth, Phone Number + OTP verification, Forgot Password / Recovery, secure Logout & token refresh.
- **Preferences:** Country, preferred language, display currency (with server-side FX conversion/pricing).
- **Profile:** Name, avatar, contact info, multiple shipping addresses, communication & privacy preferences, security settings.
- **Activity Hub:**
  - Upcoming, completed, and cancelled tour bookings.
  - Wishlist (favourite destinations & tour packages).
  - Product order history & live shipment tracking (kept cleanly separated from tour bookings).
  - Payment transaction receipts, support tickets, notifications, and submitted reviews.
- **Rule:** Accounts belong strictly to the central platform and work seamlessly across every country and branch.

### 3.2 Destination Discovery & Exploration
- **Navigation & Filters:** Country → State/Region → City; categories (Historical, Religious & Cultural, Natural Attractions, Museums & Heritage, Local Experiences); Trending, Popular/Featured, Recommended, Recently Viewed, Nearby Attractions.
- **Search & Map:** Keyword search, multi-facet filters (experience type, language, price range, date availability), and interactive map view.
- **Destination Detail Page Structure:**
  1. **Basic Details:** Name, country, state, city, rich description.
  2. **Media Gallery:** High-res images, promo videos, 360° previews.
  3. **History:** Facts, cultural significance, interactive timelines.
  4. **Attractions:** Key monuments/points of interest & nearby attractions.
  5. **Virtual Tours:** Available experience formats (2D, 360°, VR, Historical).
  6. **Packages:** Centrally managed tour packages.
  7. **Guides:** Associated company-approved guides (with ratings, languages, specialisations).
  8. **Products:** Destination-linked merchandise/handicrafts.
  9. **Reviews:** Verified customer ratings & feedback.
  10. **Branch Service Availability:** Dynamically indicates active operating coverage (without exposing raw internal franchise governance to customers).

### 3.3 Virtual Tour Experience Types

| Experience Type | Tier | Capabilities & Technical Behaviour |
| :--- | :--- | :--- |
| **1. Normal Virtual Tour** | Basic | Standard recorded video or live 2D video session with guide narration; customer Q&A via text chat or voice; recorded replay where permitted. |
| **2. 360° Virtual Tour** | Immersive | Panoramic 360° video (live or VOD); touch/mouse drag navigation; smartphone gyroscope navigation; interactive clickable information hotspots; audio guide / live guide narration. |
| **3. VR Virtual Tour** | Premium | Full WebXR (`immersive-vr`) headset experience in `tour360-web` over HTTPS (Meta Quest Browser, Pico Browser, PCVR Chrome/Edge); `local-floor` head tracking; dual VR controller raycasting + gaze reticle for interactive 3D hotspots; HRTF spatial audio; mono/stereo 360° HLS playback; graceful fallback to interactive 360° mode on non-VR browsers. *(Android app handles 2D & 360° natively and provides an "Open in VR Headset Browser" QR/deep-link handoff).* |
| **4. Interactive Historical Experience** | Advanced | 3D historical reconstructions, inspectable historical artefacts/objects, interactive info overlays, historical timelines, and expert explanations. |

### 3.4 Tour Packages & Booking Types
- **Package Tiers (Example — Taj Mahal Historical Virtual Experience):**
  - *Basic* (2D live guided tour), *Explorer* (360° guided tour), *Premium* (Interactive VR tour), *Historical Expert* (Specialist guide), *Family* (Private family session), *Group* (Shared scheduled session).
- **Booking Types:**
  1. **Group Tour:** Multiple independent customers join one scheduled session (seat-based capacity).
  2. **Family Tour:** Private booking with shareable family member join invitations.
  3. **Private Tour:** Exclusive guide and session for a private party.
  4. **One-to-One:** Single customer with one guide.
  5. **Corporate:** Organisation-based group booking.
  6. **Custom Tour:** Customised itinerary / requested activities.
- **Package Configuration Fields:** Duration, experience type, min/max participants, date/time slot rules, destination time zone, guide selection mode (customer chooses approved guide OR system auto-assigns), supported languages, per-person vs. fixed pricing, group/private pricing, cancellation & refund policy, inclusions/exclusions, assigned operating branch(es), confirmation mode (instant vs. approval-required).

### 3.5 Custom Activity Requests (Pre-Booking Workflow)
Customers can request add-on activities prior to finalising a booking (e.g., show inside a museum, explain specific architecture, visit a viewpoint, show traditional clothing/cooking/local market):
1. Customer selects package and submits special activity requests.
2. Request routes to the assigned branch.
3. Branch checks feasibility, local filming permissions, and guide availability; proposes optional additional fee.
4. Authorised Head Office / Policy Manager approves request & fee compliance.
5. Customer reviews and accepts/declines additional charges.
6. Approved activities lock into the tour schedule and guide brief.
*(Must clearly state to customer that requests are subject to site permissions and feasibility, never auto-guaranteed.)*

### 3.6 Guide & Historical Expert Profiles
- **Categories:** General Tour Guide, Professional Local Guide, Historical Expert, Cultural Expert, Museum Specialist, Nature & Wildlife Guide, Religious & Heritage Expert.
- **Profile Data:** Photo, bio, country/city, assigned branch, languages, specialisation, historical qualifications, years of experience, verified certificates/badges, available slots, ratings/reviews.

### 3.7 Destination-Linked Product Marketplace
- **Catalogue:** Marble handicrafts, destination souvenirs, local artwork, traditional clothing linked directly to destinations.
- **Features:** Images/videos, product variants (size/colour/material), country-specific & multi-currency pricing, branch-level stock availability, cart & checkout, shipping charges, taxes/duties, international delivery, shipment tracking, returns/refunds, verified product reviews.
- **Separation Rule:** Tour bookings and physical product orders are **distinct backend order entities** (`bookings` vs `orders`) with separate lifecycles, even when surfaced inside the same customer app.

### 3.8 Centralised Customer Support & Notifications
- **Support:** Central live chat & ticket system categorised by Booking, Branch, Guide, Product Order, Cancellation/Refund, Rescheduling, and Disputes. Escalation path to Head Office; only authorised central roles can approve refunds or policy exceptions.
- **Notifications (Unified Main Brand):** OTP/Registration, Booking & Payment confirmation, Upcoming tour reminders, Guide assignment & join links, Schedule changes, Refund updates, Order confirmation & shipping tracking, Support replies, Promotions. Delivered via FCM Push, Email, and In-App centre.

---

## 4. Main Admin Panel Requirements (`tour360-admin` `/admin` on `admin.<domain>`)

### 4.1 Core Modules
1. **Main Dashboard:** Global KPIs (revenue, bookings, active customers, branch/franchise performance, pending approvals).
2. **Geo Management:** Countries, Regions, States, Cities, time zones, currencies, service activation flags.
3. **Branch & Franchise Management:** Create company branches; manage franchise applications, KYC/business documents, agreements, renewals, security deposits, revenue-share splits, compliance monitoring, violations/penalties, and suspension/termination.
4. **Employee & RBAC Management:** Staff accounts, role assignments, granular API permissions, hierarchical geo/branch scoping.
5. **Tour Guide Management:** Review candidate documents/certificates submitted by branches, verify/approve/suspend guides, monitor KPIs (punctuality, ratings, completion rate).
6. **Destination & Media Management:** Publish global destinations, review/approve/reject/publish **Company-Owned Branch** destination submissions (`pending_approval` → `approved` → `published`), approve branch/franchise edit requests, manage 360°/VR assets and interactive hotspots, track filming permissions & camera consent.
7. **Tour, Package & Pricing Engine:** Manage central packages and approve/reject/publish Company-Owned Branch tour/package submissions, experience formats, regional/multi-currency pricing, and scheduled price rules.
8. **Schedule, Booking & Live Monitoring:** Global booking view, manual override/reassignment, live session monitoring, custom activity policy approvals.
9. **Product, Inventory & Order Management:** Central product catalogue, review/approve/reject/publish Company-Owned Branch product submissions, variants, branch stock allocation, global order & shipping oversight.
10. **Finance, Commissions & Settlements:** Payment logs, central refund approvals, branch financial P&L, franchise settlements & payout approvals, guide compensation ledgers.
11. **Support, Quality, CMS, Marketing & Audit:** Escalated tickets, quality scorecards, banners/CMS pages, promo coupons, review moderation, exportable reports, immutable `auditLogs` and `approvalLogs`.
12. **Site Management:** Central admin controls for destination discovery, bookings, 2D/360°/WebXR/historical experiences, marketplace/product sales, customer registration, support submissions, reviews, promotions, public navigation, and enabled languages/currencies. Feature switches must apply to customer UI and API actions. Disabling new activity must preserve existing bookings/orders and their customer-service/fulfilment workflows. Languages/currencies become selectable only after translations, payment processing, and pricing/FX support are ready.

### 4.2 Dynamic Admin-Managed Role-Based Access Control
Roles and permission assignments are **managed dynamically in the Admin Panel (`/admin/roles-permissions`)** rather than hardcoded on the client:
- **Seeded Starter Roles (17 Default Templates):** `Super Admin` (`is_system = true`, protected against deletion), `Head Office Admin`, `Branch Administrator` *(reviews, approves, rejects & publishes Company-Owned Branch submissions)*, `Country Manager`, `State Manager`, `City Manager`, `Branch Manager`, `Franchise Manager`, `Finance Manager`, `Booking Manager`, `Guide Manager`, `Content Manager`, `Product Manager`, `Support Executive`, `Quality Manager`, `Marketing Manager`, `Report Manager`.
- **Admin Capabilities:** Create custom roles, edit role name/scope level, clone roles, toggle granular module permissions, delete non-system roles, and assign roles + geo/branch scope (`country_id`, `state_id`, `city_id`, `branch_id`) to staff users. Frontend UI gates features via runtime capability checks (`hasPermission(...)`), never hardcoded role names.

---

## 5. Branch & Franchise Management Panel Requirements (`tour360-admin` `/branch-panel` on `admin.<domain>`)

### 5.1 Onboarding Flow
1. Head Office creates a branch or opens franchise registration for a Country/State/City.
2. Applicant submits business/personal details, KYC/registration docs, and franchise agreement (if franchise).
3. Head Office reviews and approves/rejects, issuing a unique `branchId`, assigning initial Branch Manager, and enabling `/branch-panel` access.

### 5.2 Branch Dashboard Modules
- **Branch Dashboard:** Local bookings, completed/cancelled tours, revenue, expenses, pending settlements, guide coverage.
- **Branch Profile:** Address, operating hours, service territory, contact details.
- **Employee & Guide Management:** Add local staff (within limits); submit guide candidates for central verification; manage approved guides' availability & schedules.
- **Destination & Tour Management / Access:**
  - *Company-Owned Branches:* Create and manage own destinations, virtual tours, and tour packages (**all creations default to `pending_approval`** and show live review status); view centrally published items.
  - *Franchises:* Read-only view of centrally published destinations and packages; submit destination correction requests only.
- **Booking & Guide Assignment:** View bookings auto-assigned to the branch; assign or reassign approved guides; coordinate custom activity requests.
- **Live Tour Console:** Launch/monitor live 2D/360° sessions, check participant roster, view approved custom activities, trigger interactive hotspots.
- **Product, Inventory & Order Fulfilment:**
  - *Company-Owned Branches:* Create and manage own destination products (**defaulting to `pending_approval`** until approved), view assigned central SKUs, update stock, pack & ship orders.
  - *Franchises:* View assigned central SKUs, update allocated stock counts, pack & ship assigned orders, update tracking numbers, submit refund/return requests (cannot create products or change prices).
- **Branch Finance & Settlements:** View revenue, operational expenses, guide pay, available balance, pending settlements, and transaction history (plus franchise agreement/fee/compliance views for franchise units).
- **Local Support, Quality & Reports:** Handle local customer enquiries, monitor local quality scores, view branch reports.

---

## 6. Revenue Model & Recommended Value-Add Features

### Revenue Streams
1. Tour booking revenue / platform margin (illustrative example from source doc: ₹2,000 customer payment → ₹1,700 branch/franchise/guide share [85%] + ₹300 platform margin [15%], fully configurable per branch/franchise agreement before gateway fees & taxes).
2. Premium 360° & VR tour package tiers.
3. Franchise onboarding fees, renewals & revenue-share agreements.
4. Destination-linked physical product sales & margins.
5. Corporate / B2B virtual tour packages.
6. Paid tour replay recordings & digital souvenirs.
7. Featured destination promotions (internal/partner campaigns).

### Top 5 Post-MVP Prioritised Enhancements
1. Multi-language live subtitles & AI guide translation.
2. Family invitations & group booking enhancements.
3. AI destination assistant & recommendations.
4. Expanded destination-linked product marketplace.
5. Deep guide verification & expert credentialing badges.

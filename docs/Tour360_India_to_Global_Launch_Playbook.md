# Tour360 — India-to-Global Launch, Legal, Export, Payment, Shipping & Refund Master Playbook

**Platform:** Tour360 — Global Virtual Tourism & Place-Linked Artisan Commerce  
**Operating Model:** Centralised Head Office (India) + Company-Owned Branches + Franchise Expansion  
**Scope:** End-to-End 0-to-Global Launch from India to Selected Target Countries (Wave 1) and Worldwide (Wave 2–3)

---

## Executive Summary

Tour360 operates two distinct, tightly integrated cross-border revenue streams from India:

1. **Digital Services (Export of Services / OIDAR / Live Virtual Tours):** Live 2D guided tours, interactive 360° panoramic tours, WebXR VR sessions, and 3D historical reconstructions delivered by verified local guides.
2. **Physical Export Products (Place-Linked Artisan Merchandise & Handicrafts):** Regional heritage crafts (e.g., Makrana marble inlay from Agra, block-printed textiles from Jaipur, ceramics, brassware) linked to specific destinations and fulfilled via Head Office or approved branches.

This playbook defines every legal registration, tax/RBI/FEMA rule, payment & escrow flow, monument filming clearance, international shipping/customs workflow, return & refund SOP, and contract required to launch legally and scale globally.

---

## 1. Phase 0 — Legal Entity & Core Indian Statutory Registrations

Before collecting cross-border payments or exporting physical goods from India, the operating company must complete these foundational registrations:

| # | Registration / License | Issuing Authority | Purpose & Tour360 Requirement |
| :--- | :--- | :--- | :--- |
| **1.1** | **Private Limited Company (Pvt Ltd)** | Ministry of Corporate Affairs (MCA · SPICe+) | Recommended entity for investor readiness, franchise contracting, limited liability, and international payment gateway underwriting. |
| **1.2** | **PAN, TAN & AD-I Current Account** | Income Tax Dept & AD-Category-I Bank | Required for corporate tax, TDS deductions (`194-O` / `194-C` / `194-H`), and multi-currency export inward remittances. |
| **1.3** | **GST Registration + E-Commerce Operator** | GST Portal (CBIC) | Mandatory for domestic sales, interstate marketplace supply, e-commerce TCS (`Sec 52 CGST`), and Input Tax Credit (ITC). |
| **1.4** | **LUT (Letter of Undertaking — Form GST RFD-11)** | GST Portal (Annual) | Enables **0% IGST Zero-Rated Export** of both Virtual Tour Services & Physical Handicrafts without blocking working capital. |
| **1.5** | **Import Export Code (IEC)** | DGFT (`dgft.gov.in`) | Lifetime mandatory license to export physical goods from India and receive export proceeds cleanly. |
| **1.6** | **AD Code Registration at Customs Ports** | Exporter Bank + ICEGATE | Links the bank's **Authorised Dealer (AD) Code** to Indian airport/courier customs terminals (Delhi IGI, Mumbai, Bengaluru, Jaipur) so **CSB-V** shipping bills clear without holds. |
| **1.7** | **EPCH / FIEO RCMC (Recommended)** | Export Promotion Council for Handicrafts | Unlocks **RoDTEP** export benefits, artisan origin credibility, and international buyer trust certifications. |
| **1.8** | **Trademark & IP Protection** | IP India (Classes 35, 39, 41, 42) | Protects Tour360 brand name, logo, marketplace (`35`), virtual travel (`39/41`), and WebXR SaaS (`42`). |

---

## 2. Phased Country Rollout Strategy (India → Selected Countries → Worldwide)

Using Tour360's centralized `countries` and `branches` master in `tour360-admin`, roll out in **3 controlled waves**:

### Wave 1 — Selected High-Yield Launch Corridors (Month 1–2)
- **Target Markets:** **India** (`INR`), **United States** (`USD`), **United Kingdom** (`GBP`), **United Arab Emirates** (`AED`), **Singapore** (`SGD`), **Australia** (`AUD`).
- **Rationale:** High English/diaspora adoption, predictable courier customs lanes (`CSB-V` via DHL/FedEx/Shiprocket X), straightforward digital service tax monitoring, and strong average order values.
- **Operating Mode:** Virtual Tours (`2D / 360° / WebXR`) enabled across all Wave-1 countries; Physical Products shipped from India with **DDP (Delivered Duty Paid)** or clear pre-checkout duty disclosure.

### Wave 2 — European Union, Canada & East Asia (Month 3–6)
- **Target Markets:** **EU** (`EUR` — Germany, France, Italy, Spain, Netherlands), **Canada** (`CAD`), **Japan** (`JPY`).
- **Additional Compliance:**
  - **EU IOSS (Import One-Stop Shop):** Collect EU VAT at checkout on craft orders `<= €150` so customers avoid surprise doorstep VAT + postal clearance fees.
  - **EU GDPR Representative / Privacy Notice** and **Packaging EPR** compliance (Germany LUCID / France Citeo).

### Wave 3 — Worldwide Rest-of-World (Month 6+)
- **Dual-Flag Country Gating in `tour360-admin`:**
  - `virtualToursEnabled: true` globally (excluding OFAC/UN sanctioned territories).
  - `physicalShippingEnabled: true/false` enabled per country only after courier lane, HS duty table, and return SOPs are verified.

---

## 3. Cross-Border Payments, Multi-Currency FX, RBI/FEMA & Escrow Settlements

Matching `tour360-backend` (`Booking`/`Order` server-side quote -> locked payment intent -> signed webhook verification -> immutable settlement ledger):

### 3.1 Dual Payment Gateway Architecture

| Flow | Recommended Providers | Supported Methods | Settlement & Compliance |
| :--- | :--- | :--- | :--- |
| **India Domestic (`INR`)** | **Razorpay** / **Cashfree** (RBI PA-PG licensed) | UPI, RuPay, Visa/MC/Amex, NetBanking, Wallets | Settled in `INR` to Indian Nodal/Current Account (`T+1`/`T+2`). |
| **International (`USD`, `GBP`, `EUR`, `AED`, `SGD`, `AUD`)** | **Option A (Indian Entity Direct):** Razorpay International / PayGlocal / Cashfree Global<br>**Option B (Global Subsidiary):** Stripe (US LLC / SG Pte Ltd) + Wise/Skydo repatriation | International Cards, Apple Pay, Google Pay, SEPA/Klarna (EU) | Multi-currency presentment via `tour360-web` server FX quote; settled to India with automatic **e-FIRC** OR repatriated as export proceeds. |

### 3.2 Mandatory RBI & FEMA Export Compliance
- **e-FIRC / FIRA & e-BRC Reconciliation:** Every export payment collected for virtual tours or handicrafts must be matched with an electronic **Foreign Inward Remittance Certificate (e-FIRC)** / **FIRA** from the gateway/AD Bank, closing shipping bills in **EDPMS** and generating an **e-BRC** within RBI's 9-month export realization window.
- **Centralized Capture Rule:** Customer payments are captured **strictly by Head Office**, never directly by branches or franchises.
- **Internal Indian Tax Deductions (Head Office -> Branch -> Franchise / Artisan):**
  - **GST TCS (Sec 52):** Collect & deposit **0.5%** (0.25% CGST + 0.25% SGST or 0.5% IGST) on net taxable supplies sold by independent artisans/sellers.
  - **Income Tax TDS (Sec 194-O):** Deduct **0.1%** TDS on gross sales credited to resident e-commerce participants; issue Form 16A quarterly.
  - **Escrow Release Hold Window:** Settlements move from `UNSETTLED -> ELIGIBLE` **only after** Virtual Tour `COMPLETED` + 24h dispute window, OR Physical Order `DELIVERED` + return window expiry.

---

## 4. Virtual Tour Services Export Compliance (Digital / OIDAR / Filming)

1. **Zero-Rated Service Export Classification:**
   - Virtual tours (`2D`, `360°`, `WebXR`) delivered from Indian guides/servers to foreign customers billed in convertible FX under **LUT** qualify as **Export of Services (0% IGST)** under **SAC `998599` / `998314`**.
   - Domestic Indian bookings incur **18% GST** (determined by customer billing country & IP).
2. **Foreign Indirect Tax Thresholds:** Monitor B2C digital service thresholds (UK VAT, EU VAT OSS, Australia AUD 75k, Singapore SGD 100k overseas vendor registration).
3. **Monument, Heritage & Guide Compliance:**
   - **On-Site Commercial Streaming Permits:** Verify photography/live-broadcast rules for protected heritage monuments (e.g., **ASI** in India requires prior commercial filming clearance; use licensed guides & studio 3D reconstructions where tripods/live cameras are restricted).
   - **Guide Onboarding Pack:** Government ID/PAN, local guide license, Police Clearance Certificate, Code of Conduct, and Media IP Assignment Agreement.
   - **Bystander & Privacy Rule:** Guides must avoid zooming on unconsenting minors/tourists during live streams; pre-recorded 360° assets blur faces/license plates before publishing.

---

## 5. Physical Product Export, Packaging, Logistics & Customs

### 5.1 Pre-Export Product Screening (Zero Customs Seizure Risk)
- **Strictly Prohibited from Export (India):**
  - **Antiquities > 100 years old** (*Antiquities and Art Treasures Act, 1972*) — every craft must be newly manufactured contemporary artisan work with a Certificate of Contemporary Origin.
  - Wildlife materials (ivory, tortoiseshell, coral, protected skins — *Wildlife Protection Act & CITES*).
  - Restricted woods (sandalwood, rosewood without CITES permits), hazardous batteries, uncertified liquids, or unapproved food/spices.
- **SKU Master Requirements in `tour360-admin`:** Store **8-digit ITC-HS Code**, net/gross weight, country of origin (`"Made in India"`), material composition, and export value.

### 5.2 Export Documentation Bundle (Per Shipment)
1. **Commercial Invoice:** Transaction currency + INR equivalent, LUT declaration (*"Supply Meant for Export Under LUT Without Payment of IGST"*).
2. **Packing List:** SKU count, dimensions, net weight, fragile handling instructions.
3. **CSB-V (Courier Shipping Bill – V):** Dedicated Indian Customs e-commerce export filing for consignments up to **INR 10,00,000**, enabling official export status & e-BRC closure.
4. **Air Waybill (AWB)** & **Artisan Authenticity Card** linking the craft to the destination hub.

### 5.3 Shipping & Customs Duty Models (DDP vs DAP)
- **Wave-1 Recommended — DDP (Delivered Duty Paid):** Collect estimated destination import duty + VAT upfront in checkout so couriers clear customs seamlessly without customer refusal.
- **Fallback — DAP/DDU (Delivered at Place):** Used only where DDP is unavailable; checkout displays an explicit checkbox disclosing destination import duties.
- **Recommended Courier Stack:** **Shiprocket X / DHL Express / FedEx International Connect / Aramex (UAE)** + **India Post ITPS** (lightweight `< 2 kg` parcels), synced via tracking webhooks into `/orders`.

---

## 6. Returns, Replacements, Cancellations & Refund SOPs

### Track A — Virtual Tour Bookings (Synced to Frozen Booking Snapshot)

| Scenario | Trigger | Refund & Credit Rule | Settlement Effect |
| :--- | :--- | :--- | :--- |
| **Early Cancel (`>= 24h` prior)** | Customer cancels in `/bookings` | **100% Refund** to original method | `REFUND_PENDING -> REFUNDED`; no branch payout. |
| **Late Cancel (`6h – 24h` prior)** | Customer cancels in `/bookings` | **50% Refund** OR **100% Free Reschedule Credit** | Partial fee retained for reserved guide slot. |
| **Last-Minute (`< 6h`) / No-Show** | Customer misses join window | **0% Refund** (1 courtesy reschedule at policy discretion) | Guide compensated per base policy. |
| **Guide No-Show / Stream Drop `> 10m`** | Verified telemetry fault | **100% Automatic Refund + 20% Bonus Credit** | Logged in Quality Audit; zero branch commission. |

### Track B — Cross-Border Physical Products

| Scenario | Proof & Window | Resolution Rule (Smart Cost Control) |
| :--- | :--- | :--- |
| **Transit Damage / Defective / Wrong SKU** | **Unboxing video or photos within 48h of delivery** | **Do NOT force return to India** for orders `< $120`. Issue **100% Refund OR Free Priority Replacement**, claim carrier transit insurance, and settle artisan per fault attribution. |
| **Change of Mind (Eligible SKUs)** | Within **7–14 days** (unused, original packaging) | Return routed to **local consolidation hub** (US/UK/UAE) or India; customer bears insured return shipping + non-refundable original customs duties. |
| **Refused Customs / Undeliverable (DDU)** | Carrier `RTO` / Abandoned notice | Refund product price minus **two-way shipping + customs abandonment fee** (prevented in Wave 1 via DDP). |
| **Lost-in-Transit Package** | Tracking stalled `> 14` business days | **100% Refund or Free Reshipment** while Tour360 claims courier indemnity. |

### Refund Processing & Chargeback Defense
- Refunds issue strictly to the **original payment instrument** within **5–7 business days** in original checkout currency.
- **Chargeback Evidence Vault:** Bundle IP, 3DS log, live WebRTC/HLS join timestamps (virtual tours), and AWB signed POD + unboxing policy acceptance (physical crafts).

---

## 7. Mandatory Legal Policies & Partner Contracts Suite

| Category | Required Documents Before Go-Live |
| :--- | :--- |
| **Customer-Facing (`tour360-web` + Mobile)** | 1. Terms of Service & Marketplace Rules<br>2. Privacy Policy (**India DPDP Act 2023 + EU/UK GDPR + US CCPA/CPRA**)<br>3. Cookie & WebXR Telemetry Consent Policy<br>4. Cancellation, Cross-Border Return & Refund Policy<br>5. Global Shipping, Customs (DDP/DAP) & Prohibited Destinations Policy |
| **Partners, Guides & Affiliates (`tour360-admin`)** | 1. Company-Owned Branch Charter & SOP<br>2. Master Franchise Agreement (strict central pricing & catalogue lock)<br>3. Guide Services, Heritage Compliance & Media IP Assignment Agreement<br>4. Artisan Supplier Agreement (Contemporary Craft Indemnity, Packaging SLA, Defect Liability) |

---

## 8. 6-Week Zero-to-Global Execution Roadmap

- **Week 1:** Incorporate Pvt Ltd + PAN/TAN/GST + File Trademark (Classes 35, 39, 41, 42) + Apply IEC.
- **Week 2:** Open AD-I Bank Current Account + Activate **LUT** (`GST RFD-11`) + Register **AD Code** at export customs port.
- **Week 3:** Onboard domestic PA-PG (**Razorpay/Cashfree**) + cross-border acquiring + configure tax/FX rules in `tour360-backend`.
- **Week 4:** Publish all 5 Customer Legal Pages in `tour360-web`, execute Guide & Artisan contracts, assign HSN/SAC codes to SKUs, onboard **Shiprocket X / DHL Express**.
- **Week 5:** End-to-end **Pilot Test** (1 international `USD` WebXR/360° booking + refund + e-FIRC check; 1 physical `CSB-V` craft parcel to a Wave-1 address).
- **Week 6:** Enable Wave-1 countries (`IN, US, UK, UAE, SG, AU`) live in `tour360-admin` -> Public Launch.

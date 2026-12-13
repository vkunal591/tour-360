# API & Realtime Contract Specification — Tour360

**Base Path:** `/api/v1`
**Auth:** Bearer JWT (`Authorization: Bearer <token>`) + HttpOnly Refresh Token (Web) / Secure Token (Android)
**Realtime:** Socket.IO (`wss://<domain>/socket.io`)

---

## 1. Conventions & Security Rules

1. **API-Level Permission & Branch-Type Enforcement:** Every non-public route requires `JwtAuthGuard`, `PermissionsGuard`, `ScopeGuard`, and (on branch creation routes) `OwnershipTypeGuard`. UI visibility never substitutes for backend checks.
2. **Branch Submission Default:** Any destination, tour package, or product created via `/branch/*` by a **Company-Owned Branch** (`ownershipType === 'company_owned'`) automatically sets `approvalStatus = 'pending_approval'` regardless of request body flags. **Franchises** (`ownershipType === 'franchise'`) receive `403 Forbidden` on these creation endpoints.
3. **Consistent Response Envelope:**
   - Success: `{ success: true, data: ..., meta?: { page, limit, total } }`
   - Error: `{ success: false, error: { code, message, details? }, requestId }`
4. **Idempotency:** Payment order creation, booking confirmation, and webhooks enforce idempotency keys (`Idempotency-Key` header or gateway event ID).
5. **Centralised Model Alignment:** All destinations, packages, products, bookings, payments, and branch/franchise operations run through `/admin/*` (including `/admin/branches/*`, `/admin/franchises/*`, `/admin/submissions/*`) and `/branch/*`.

---

## 2. Authentication & Customer Profile (`/auth`, `/me`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register customer with email/password + country/language/currency |
| `POST` | `/auth/login` | Public | Email/password login → returns access + refresh tokens |
| `POST` | `/auth/google` | Public | Verify Google ID token and issue session |
| `POST` | `/auth/send-otp` | Public | Send phone verification / login OTP |
| `POST` | `/auth/verify-otp` | Public | Verify phone OTP |
| `POST` | `/auth/refresh-token` | Public (Refresh) | Rotate refresh token & issue new access JWT |
| `POST` | `/auth/forgot-password` | Public | Initiate password reset flow |
| `POST` | `/auth/logout` | Authenticated | Revoke refresh token in Redis |
| `GET` | `/me` | Authenticated | Get unified profile & preferences |
| `GET` | `/me/permissions` | Authenticated | Get runtime resolved `roles[]`, `permissions[]`, `orgScope`, and `branch.ownershipType` (cached in Redis, invalidated on Admin role/permission edits) |
| `PATCH` | `/me` | Customer | Update profile, language, currency, communication preferences |
| `POST` | `/me/addresses` | Customer | Add/manage multiple shipping addresses |
| `GET` | `/me/wishlist` | Customer | List saved destinations & tour packages |
| `POST` | `/me/wishlist/:type/:id` | Customer | Toggle destination or package wishlist item |

---

## 3. Public Discovery (`/geo`, `/destinations`, `/tours`, `/guides`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/geo/hierarchy` | Public | Active countries, states & cities for filters |
| `GET` | `/destinations` | Public | Search/filter destinations (country, state, city, category, trending, featured, nearby geo) |
| `GET` | `/destinations/:id` | Public | Full destination detail (history, timelines, attractions, media, 360° preview, branch coverage flag) |
| `GET` | `/destinations/:id/tours` | Public | Centrally published tour packages for destination |
| `GET` | `/destinations/:id/products` | Public | Centrally published products linked to destination |
| `GET` | `/destinations/:id/guides` | Public | Verified company-approved guides serving destination |
| `GET` | `/tours` | Public | Search/filter tour packages across experience types (`2d_normal`, `360`, `vr_webxr`, `historical_interactive`) & `?q=` |
| `GET` | `/tours/:id` | Public | Package details, inclusions, cancellation policy & currency-converted pricing |
| `GET` | `/tours/:id/availability` | Public | Query available UTC slots (plus destination & requested TZ views) & eligible guides |
| `GET` | `/reviews` | Public | Published verified customer reviews (`?targetType=tour_package\|product\|guide`) |
| `GET` | `/cms/banners` | Public | Active CMS promotional banners (`?placement=hero\|promo_strip`) |
| `GET` | `/public/site-config` | Public | Customer-safe site navigation, feature availability, and enabled language/currency catalog entries |
| `GET / PATCH` | `/me/notifications` | Customer / Staff / Guide | Actor-scoped in-app inbox notifications & read-state updates (`/:id/read`) |

---

## 4. Bookings & Custom Activity Requests (`/bookings`, `/activity-requests`)

| Method | Endpoint | Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/bookings/quote` | Customer | Compute exact price (base + currency + tax + coupon) and validate slot feasibility |
| `POST` | `/bookings` | Customer | Create booking (acquires Redis lock, runs Auto Branch Assignment, saves immutable snapshot) |
| `GET` | `/bookings` | Customer | List customer's upcoming, completed & cancelled bookings |
| `GET` | `/bookings/:id` | Customer / Scoped Staff | View booking details, assigned guide & branch status |
| `POST` | `/bookings/:id/cancel` | Customer / Admin | Cancel booking & trigger Central Refund Engine evaluation |
| `POST` | `/bookings/:id/reschedule` | Customer / Booking Mgr | Request or apply slot reschedule per policy |
| `POST` | `/bookings/:id/activity-requests` | Customer | Submit custom activity requests prior to confirmation |
| `PATCH` | `/branch/activity-requests/:id/quote` | `activity.quote` (Branch) | Branch submits feasibility notes & proposed extra fee |
| `PATCH` | `/admin/activity-requests/:id/approve` | `activity.approve` (Admin) | Head Office approves custom activity & fee |
| `PATCH` | `/admin/activity-requests/:id/reject` | `activity.approve` (Admin) | Head Office or Branch rejects infeasible request |
| `POST` | `/bookings/:id/activity-requests/confirm` | Customer | Customer accepts proposed extra fee and proceeds to payment |

---

## 5. Payments, Webhooks & Refunds (`/payments`)

| Method | Endpoint | Access / Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/payments/create-order` | Customer | Create Razorpay order or Stripe PaymentIntent for a `booking` or `order` |
| `POST` | `/payments/verify` | Customer | Client callback verification (triggers immediate server-side gateway status check; never trusts client flags blindly) |
| `POST` | `/payments/webhook/razorpay` | Signed Webhook | HMAC-SHA256 verified webhook; idempotently transitions booking/order & writes commission ledger |
| `POST` | `/payments/webhook/stripe` | Signed Webhook | Stripe-Signature verified webhook; idempotently transitions booking/order & writes commission ledger |
| `POST` | `/admin/payments/:id/refund` | `payment.refund` | Head Office triggers central refund via gateway API |
| `GET` | `/me/payments` | Customer | Customer payment & refund transaction history |

---

## 6. Live Virtual Tours, Streaming & WebXR Sessions (`/sessions`)

| Method | Endpoint | Access / Permission | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/sessions/:id/join` | Customer (Booking Verified) | Verifies confirmed booking & join window; returns **separate** signed MediaMTX HLS/VOD URL, scoped LiveKit room subscriber token, `streamTopology`, and `hotspots` (with 3D WebXR coordinates) |
| `POST` | `/sessions/:id/start` | `session.operate` (Branch/Guide) | Guide/Branch starts live session; returns **independent** MediaMTX RTMP/SRT publish credentials + LiveKit room publisher token (no duplicate video relay) |
| `POST` | `/sessions/:id/end` | `session.operate` (Branch/Guide) | Ends live session, marks attendance/completion, triggers settlement eligibility |
| `GET` | `/sessions/:id/participants` | Scoped Staff / Guide | Active participants & booking roster |
| `GET` | `/sessions/:id/playback` | Customer (Entitled) | Retrieve authorised recorded replay URL where package permits |
| `POST` | `/sessions/:id/vr-handoff` | Customer (Booking Verified) | Generates short-lived pairing code / deep-link token so `tour360-customer-mobile` users can open the session directly in a WebXR VR headset browser |

---

## 7. Destination-Linked Marketplace (`/products`, `/cart`, `/orders`)

| Method | Endpoint | Access / Permission | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | Public | Browse central product catalogue with destination/category/currency filters |
| `GET` | `/products/:id` | Public | Product details, variants, destination link & delivery availability |
| `GET` | `/cart` | Customer | Fetch current physical product cart |
| `POST` | `/cart/items` | Customer | Add/update cart item quantity |
| `DELETE` | `/cart/items/:itemId` | Customer | Remove cart item |
| `POST` | `/orders` | Customer | Create physical product order (allocates eligible branch inventory via transaction; separate from `bookings`) |
| `GET` | `/orders` | Customer | List customer product orders |
| `GET` | `/orders/:id` | Customer / Scoped Staff | View order details & line items |
| `GET` | `/orders/:id/tracking` | Customer | Shipment carrier & tracking status |

---

## 8. Branch & Franchise Operations API (`/branch/*`)

*(All endpoints enforce `branchId` scoping via `ScopeGuard`. Creation endpoints for destinations, tours/packages, and products are restricted to `ownershipType === 'company_owned'` and default to `pending_approval`. Franchises are blocked (`403`) from creation/pricing routes and operate strictly on centrally published items.)*

| Method | Endpoint | Permission & Ownership | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/branch/dashboard` | `booking.read` (Branch & Guide) | Local KPIs: assigned bookings, guide coverage, pending submissions, orders, settlements |
| `GET` | `/branch/sessions` | `session.operate` (Branch & Guide) | List active/scheduled `TourSession` entries scoped to caller's branch (or guide) |
| `GET` | `/branch/profile` | `branch.read` (Both) | View branch/franchise profile, geo nodes & compliance terms |
| `POST` | `/branch/documents` | `branch.update` (Both) | Upload branch/franchise verification documents to Cloudflare R2 via pre-signed URL |
| `GET` | `/branch/employees` | `employee.manage` (Both) | List internal staff accounts scoped to caller's branch |
| `POST` | `/branch/employees` | `employee.manage` (Both) | Add local branch staff within Head Office limits |
| `PATCH` | `/branch/employees/:id` | `employee.manage` (Both) | Edit branch staff profile or toggle active/suspended status |
| `GET` | `/branch/guides` | `schedule.manage` (Branch & Guide) | List branch guides (filtered to caller's own guide profile for Guide actors) |
| `POST` | `/branch/guides` | `guide.submit` (Both) | Submit local guide candidate & certificates for Head Office verification |
| `POST` | `/branch/availability` | `schedule.manage` (Branch & Verified Guide) | Manage verified local guides' availability windows (guides can manage own slots) |
| `POST` | `/branch/destinations` | `destination.submit` (**Company-Owned Only**) | Create branch destination (`approvalStatus: 'pending_approval'`) |
| `PATCH` | `/branch/destinations/:id` | `destination.submit` (**Company-Owned Only**) | Update own branch destination (re-enters `pending_approval` if published) |
| `GET` | `/branch/destinations` | `branch.read` (Both) | View centrally published destinations + own branch submissions (Company-Owned) |
| `POST` | `/branch/tours` | `tour.submit` (**Company-Owned Only**) | Create branch virtual tour (`approvalStatus: 'pending_approval'`) |
| `POST` | `/branch/tours/:id/packages` | `package.submit` (**Company-Owned Only**) | Create tour package & proposed pricing (`approvalStatus: 'pending_approval'`) |
| `PATCH` | `/branch/packages/:id` | `package.submit` (**Company-Owned Only**) | Update own package submission (requires re-approval before live change) |
| `POST` | `/branch/products` | `product.submit` (**Company-Owned Only**) | Create branch product & proposed pricing (`approvalStatus: 'pending_approval'`) |
| `PATCH` | `/branch/products/:id` | `product.submit` (**Company-Owned Only**) | Update own product submission (requires re-approval before live change) |
| `GET` | `/branch/submissions` | `branch.read` (**Company-Owned Only**) | Track `pending_approval`, `approved`, `rejected`, and `published` branch items |
| `GET` | `/branch/bookings` | `booking.read` (Both) | View bookings assigned to this branch (customer PII masked to operational fields) |
| `PATCH` | `/branch/bookings/:id/assign-guide` | `guide.assign` (Both) | Assign or swap an approved local guide for a booking |
| `POST` | `/branch/destinations/:id/change-request` | `destination.propose` (Both) | Submit local correction/update on a central destination for Head Office review |
| `GET` | `/branch/inventory` | `inventory.read` (Both) | View centrally allocated / approved branch stock |
| `PATCH` | `/branch/inventory/:id` | `inventory.update` (Both) | Update physical stock counts (cannot bypass pricing approval) |
| `GET` | `/branch/orders` | `order.read` (Both) | List product orders assigned for local fulfilment |
| `PATCH` | `/branch/orders/:id/fulfil` | `order.manage` (Both) | Update packing, carrier & tracking number |
| `GET` | `/branch/finance` | `finance.branch_read` (Both) | View branch revenue, expenses, guide pay & settlement history |

---

## 9. Main Admin & Branch Submission Approval API (`/admin/*`)

*(Enforces granular permissions + hierarchical geo scoping where applicable. `Branch Administrator` and authorised Head Office roles use the submission approval endpoints to review, approve, reject, and publish Company-Owned Branch creations.)*

| Module | Key Endpoints & Required Permissions |
| :--- | :--- |
| **Customers & Staff / RBAC** | `GET /admin/customers`, `GET /admin/customers/:id`, `PATCH /admin/customers/:id/status` (`customer.read`, `customer.update`), `GET /admin/users` (`customer.read`), `GET /admin/staff`, `POST /admin/staff`, `PATCH /admin/staff/:id` (`employee.manage`), `GET /admin/permissions`, `GET/POST/PATCH/DELETE /admin/roles`, `PUT /admin/roles/:id/permissions`, `PATCH /admin/staff/:id/roles` (`settings.manage`) |
| **Geo Hierarchy** | `POST/PATCH /admin/geo/countries|states|cities` (`geo.manage`) |
| **Branches & Franchises** | `POST/GET/PATCH /admin/branches`, `POST /admin/branches/:id/approve` (`branch.create`, `branch.update`), `POST/PATCH /admin/franchises`, `POST /admin/franchises/:id/approve` (`franchise.approve`), `POST /admin/franchises/:id/violations` (`quality.review`) |
| **Branch Submission Approvals** | `GET /admin/submissions?type=destination\|tour\|package\|product&status=pending_approval` (`*.review`), `PATCH /admin/submissions/:type/:id/review` (`*.review`), `PATCH /admin/submissions/:type/:id/approve` (`*.approve`), `PATCH /admin/submissions/:type/:id/reject` (`*.reject`), `PATCH /admin/submissions/:type/:id/publish` (`*.publish`) |
| **Guides** | `GET /admin/guides`, `POST /admin/guides` (`guide.verify`), `PATCH /admin/guides/:id/verify` (`guide.verify`), `PATCH /admin/guides/:id/suspend` (`guide.verify`) |
| **Destinations & Media** | `GET/POST/PATCH/DELETE /admin/destinations` (`destination.create`, `destination.update`, `destination.publish`), `POST /admin/media/presign` (Cloudflare R2 S3-compatible pre-signed upload URLs; `tour.create`), `GET /admin/destination-requests`, `PATCH /admin/destination-requests/:id/review` (`destination.review`, `destination.update`) |
| **Tours, Packages & Sessions** | `POST/PATCH /admin/tours`, `GET/POST/PATCH /admin/packages` (`tour.create`, `tour.publish`, `package.manage`), `GET/POST /admin/sessions` (`tour.create`), `GET/PUT /admin/settings/pricing` (`settings.manage`), `POST/PATCH /admin/hotspots` (`tour.create`) |
| **Site Management** | `GET/PUT /admin/settings/site-config` (`settings.manage`) configures customer-facing feature flags, public navigation, and enabled language/currency catalog entries; changes are validated and audited |
| **Bookings & Refunds** | `GET /admin/bookings`, `PATCH /admin/bookings/:id/reassign-branch` (`booking.update`), `POST /admin/bookings/:id/cancel` (`booking.cancel`), `GET/POST /admin/refunds`, `POST /admin/payments/:id/refund` (`payment.read`, `payment.refund`) |
| **Products & Orders** | `GET/POST/PATCH /admin/products` (`product.manage`, `product.publish`), `POST /admin/inventory/allocate` (`product.manage`), `GET /admin/orders` (`order.read`, `order.manage`) |
| **Finance & Settlements** | `GET /admin/commissions` (`payment.read`), `GET/POST/PATCH /admin/payouts` (`payment.read`, `finance.settle`) |
| **Support, Quality, CMS & Audit** | `GET/PATCH /admin/support/tickets` (`support.manage`), `GET /admin/quality/scorecards` (`quality.review`), `POST/PATCH /admin/coupons`, `POST/PATCH /admin/cms/*` (`marketing.manage`), `GET /admin/reports/*` (`report.read`), `GET /admin/audit-logs` (`audit.read`), `GET /admin/approval-logs` (`*.review`) |

**Site capability enforcement:** Feature settings are enforced by the API as well as by customer navigation and page visibility. Disabling destination discovery, a tour mode, marketplace, product sales, registration, support submissions, reviews, or promotions blocks the corresponding new/public capability. Existing bookings, order history, tracking, customer sign-in, and operational fulfilment remain available. Config records written before feature flags were introduced are read with all flags enabled; malformed persisted configuration is reported rather than silently replaced.

Languages and currencies can be enabled only from the supported catalog. A new language requires shipped translations; a new currency requires payment-gateway and pricing/FX support before it can be added to that catalog.

---

## 10. Realtime Socket.IO Events

| Namespace / Event | Direction | Payload & Purpose |
| :--- | :--- | :--- |
| `session:join` | Client → Server | `{ sessionId, token }` — authenticate & join tour room |
| `session:chat` | Bidirectional | `{ sessionId, senderName, role, message, sentAtUtc }` — live Q&A chat |
| `session:hotspot_trigger` | Guide → Room | `{ sessionId, hotspotId, pitch, yaw }` — guide directs viewers' attention to a 360°/VR point |
| `session:participant_update` | Server → Room | `{ activeCount, participants[] }` — live roster updates |
| `session:status` | Server → Room | `{ status: 'live' | 'ended', message }` — session lifecycle broadcast |
| `notification:push` | Server → User | `{ notificationId, title, body, deepLink }` — instant booking/payment/activity alerts |

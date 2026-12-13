# Booking, Custom Activity & Payment Business Logic — Tour360

---

## 0. Content & Catalogue Submission Approval Workflow (Company-Owned Branches)

Before destinations, tour packages, or products can be booked or purchased by customers, they pass through central governance:

```text
[Head Office Creation] ------------------------------------------> [PUBLISHED] (Customer Visible)

[Company-Owned Branch Creation] --> [PENDING_APPROVAL] (Default; Not Customer Visible)
                                          |
                          Branch Admin /  +--> (Needs changes / Rejected) --> [REJECTED] (Branch edits & resubmits)
                          Authorised Role |
                          Reviews         +--> (Approved) --> [APPROVED] --> [PUBLISHED] (Customer Visible)

[Franchise] --> (Blocked at API level from creating destinations, packages, products or pricing)
                (May submit destinationChangeRequests for Head Office review only)
```

- **Visibility Gate:** Customer discovery, booking quote, and cart endpoints strictly query items with `approvalStatus === 'published'`.
- **Re-Approval on Edit:** If a Company-Owned Branch edits an already-published destination, package, or product, the pending revision enters `pending_approval` until re-approved (preserving active bookings via immutable snapshots).

---

## 1. Controlled Booking State Machine

Every booking must transition strictly through validated states in the backend. Invalid transitions are rejected with `409 Conflict`.

```text
[DRAFT]
   |
   +-- (No custom activities, instant booking) ----------------------------+
   |                                                                       v
   +-- (Has custom activities) --> [PENDING_ACTIVITY_QUOTE]           [AWAITING_PAYMENT]
                                          |                             |       ^
                            Branch quotes |                             |       | Retry
                            & checks perm |                             v       |
                                          v                       [PAYMENT_FAILED]
                              [PENDING_POLICY_APPROVAL]                 |
                                          |                             | Verified
                            Head Office   |                             | Webhook
                            approves      v                             v
                              [AWAITING_CUSTOMER_CONFIRM] --------> [CONFIRMED]
                                          |                             |
                                          | Customer declines           +-- (Cancel before tour) --> [REFUND_PENDING] --> [REFUNDED]
                                          v                             |                            (or [CANCELLED] if non-refundable)
                                     [CANCELLED]                        +-- (Guide/Customer absent) --> [NO_SHOW]
                                                                        |
                                                                        +-- (Session started) --> [IN_PROGRESS]
                                                                                                        |
                                                                                                        v
                                                                                                  [COMPLETED]
                                                                                                        |
                                                                                                        v
                                                                                          (Review + Settlement Eligible)
```

### State Definitions
- `DRAFT`: Initial quote/selection created; slot lock not yet committed.
- `PENDING_ACTIVITY_QUOTE`: Waiting for assigned branch & guide to verify feasibility/filming permissions and propose any extra charge.
- `PENDING_POLICY_APPROVAL`: Waiting for Head Office / Quality / Policy Manager approval on requested activity & extra charge.
- `AWAITING_CUSTOMER_CONFIRM`: Customer must approve or reject proposed custom activity add-on fee.
- `AWAITING_PAYMENT`: Slot/seat lock active (`lockExpiresAtUtc`, e.g., 15 minutes); awaiting gateway order completion.
- `PAYMENT_FAILED`: Payment failed or expired; lock released; customer may retry if slot remains available.
- `CONFIRMED`: **Only reachable via server-side gateway verification + signed webhook.** Capacity committed; join link scheduled.
- `IN_PROGRESS`: Live session actively running (`POST /sessions/:id/start`).
- `COMPLETED`: Session ended cleanly; unlocks customer review and marks commission record eligible for settlement.
- `NO_SHOW`: Customer failed to join within grace period, or guide failed to start (triggers quality incident + central refund if guide fault).
- `CANCELLED` / `REFUND_PENDING` / `REFUNDED`: Governed by the frozen `cancellationPolicy` snapshot stored on the booking.

---

## 2. Automatic Branch Assignment & Availability Locking

### Automatic Branch Assignment Algorithm
When a customer books a destination package:
1. Verify both the `destination` and `tourPackage` have `approvalStatus === 'published'`.
2. If the package is owned/submitted by a specific approved Company-Owned Branch (`createdByBranchId`), prioritise that branch (when `branch.status === 'approved'`) or other approved branches serving the destination.
3. Otherwise, resolve `destination.assignedBranchIds` filtered by `branch.status === 'approved'` and territory coverage (`countryId` / `stateId` / `cityId`).
4. Filter branches that have verified guides matching the requested `experienceType` (2D / 360° / VR / Historical) and `language`.
5. If the customer selected a specific approved guide, assign that guide's `branchId`.
6. Otherwise, select the eligible branch + guide using balanced availability / quality score weighting (`ratingAvg`, `punctualityScore`, lowest active conflict).
7. Record `branchId` and `guideId` (or mark `guideAssignmentPending` for branch manager assignment within SLA window) on the booking.

### Double-Booking Prevention (PostgreSQL ACID + Row-Level Locks)
1. Optionally acquire a fast **Redis lock** (`SET lock:slot:<key> <token> NX PX 15000`) to fail fast under extreme burst load.
2. Inside a **PostgreSQL + Prisma ACID transaction** (`prisma.$transaction`):
   - For Group tours: run `SELECT id, capacity_total, capacity_booked FROM tour_sessions WHERE id = $1 FOR UPDATE`, verify `capacity_booked + participant_count <= capacity_total`, and update `capacity_booked` (enforced by `CHECK (capacity_booked <= capacity_total)`).
   - For Private/Family/One-to-One: lock the guide's availability/session range, verify no overlapping `tour_sessions` exist for `guide_id` in `[start_at_utc, end_at_utc]`, and insert the reserved `tour_sessions` row.
   - Insert the `bookings` row with `status = 'awaiting_payment'`, `lock_expires_at_utc = now() + interval '15 minutes'`, and immutable `JSONB` `package_snapshot` + `pricing_snapshot`.
3. Commit the PostgreSQL transaction (automatically releasing `FOR UPDATE` row locks) and release any Redis fast-lock.
4. A background Redis/BullMQ expiry job cancels unpaid bookings past `lock_expires_at_utc` inside an ACID transaction and releases reserved capacity.

---

## 3. Custom Activity Request Workflow

1. **Customer Submits Request:** Before payment, customer attaches one or more requested activities (e.g., *"Show local spice market"*, *"Explain Shah Jahan's architectural symmetry"*).
2. **Branch Coordination:** Assigned branch receives notification, checks local access/filming permissions and guide capability, and submits feasibility (`feasible` / `infeasible`) + optional `extraChargeMinor`.
3. **Central Policy Approval:** Head Office / authorised manager verifies request against global brand, safety, and pricing rules.
4. **Customer Confirmation:** Customer sees final itemised quote (`package + approved custom activity fee`) and approves or drops the extra activity.
5. **Execution:** Approved custom activities are pinned inside the Guide Live Tour Console checklist for that session.

---

## 4. Payment Processing, Webhooks & Central Refund Engine

### Gateway Routing
- **Razorpay:** Indian domestic transactions (INR, UPI, Indian cards, netbanking).
- **Stripe:** International transactions (USD, EUR, GBP, etc.).
- **Rule:** Payment acceptance and branch/franchise settlements are decoupled. All customer funds settle into **Main Company / Head Office** merchant accounts first.

### Trusted Payment Verification Flow
1. Customer clicks Pay → `POST /api/v1/payments/create-order` creates a `payments` record (`status: 'created'`) and returns gateway order/client secret.
2. Client completes gateway checkout UI.
3. **Never** mark a booking `CONFIRMED` solely from a browser redirect or mobile SDK success callback.
4. Both `POST /payments/verify` and `POST /payments/webhook/{razorpay|stripe}`:
   - Verify HMAC / Stripe signature using raw request body and secret.
   - Deduplicate via `webhookEventIds` (idempotent handling for duplicate deliveries).
   - Fetch/confirm authoritative payment status and `amount_minor` + `currency` match against `bookings.pricing_snapshot->>'total_minor'`.
   - Inside a PostgreSQL + Prisma ACID transaction (`prisma.$transaction`): update `payments.status = 'captured'`, update `bookings.status = 'confirmed'`, and insert the initial `commissions` ledger row.
5. Dispatch confirmation push notification, email receipt, and branch/guide assignment alert.

### Central Refund Engine
- Branches **cannot** directly issue gateway refunds; they submit a refund request.
- Central policy evaluates eligibility based on `bookings.packageSnapshot.cancellationPolicy` (e.g., 100% refund >48h prior, 50% 24–48h prior, 0% <24h, or 100% if guide/branch no-show or technical outage).
- Authorised `Finance Manager` / `Super Admin` approves `refunds` → backend invokes Razorpay/Stripe Refund API → webhook/response marks `refunds.status = 'completed'`, adjusts `commissions` ledger (reversing un-settled shares), and notifies customer.

---

## 5. Commission, Franchise Revenue Share & Payout Ledger

After a tour reaches `COMPLETED` (and passes any dispute/cool-off window):
1. `commissions` record moves from `unsettled` to `eligible`.
2. Split calculation (all in integer minor units, configurable per branch/franchise):
   - **Company-Owned Branch:** Tracks internal branch revenue attribution, branch operational expenses, and guide compensation (`guideShareMinor`).
   - **Franchise Branch:** Applies `franchises.revenueShareModel` (e.g., 85% franchise/local delivery share, 15% Head Office platform share—configurable per agreement) minus any pending franchise fees or compliance penalties.
3. Finance Manager batches eligible commissions into a `payouts` settlement run (`pending_approval` → `approved` → `paid`), visible in read-only detail inside `/branch-panel`.

---

## 6. Separation of Tour Bookings vs. Physical Product Orders

Although surfaced in one unified Customer app:
- **Tour Bookings (`bookings`)** lock time slots/guides, create live stream rooms, and follow tour cancellation policies.
- **Physical Orders (`orders`)** reserve `branchInventory` SKU counts at the eligible fulfilment branch, calculate shipping/taxes/duties, and follow physical carrier tracking & return policies.
- Both share the central `payments` / `refunds` gateway layer via `(referenceType: 'booking' | 'order', referenceId)` so financial reporting remains unified yet cleanly decoupled.

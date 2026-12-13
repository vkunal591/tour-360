# Database Architecture (PostgreSQL + PostGIS + Prisma ORM) — Tour360

**Engine:** PostgreSQL 16+ with **PostGIS** extension, managed via **Prisma ORM** (modular model-named schema files in `tour360-backend/prisma/schema/` & `prisma migrate`). **Do not use MongoDB.**

---

## 1. Core Design Rules

1. **Central Relational Master Database:** PostgreSQL serves as the single source of truth for geo hierarchy, branches, franchises, destinations, tour packages, pricing, products, customers, bookings, and financial ledgers—enforcing strict referential integrity via foreign keys (`ON DELETE RESTRICT` on historical/financial records).
2. **Never Store Large Media Files in PostgreSQL:** All destination images, videos, 360° panoramic media, recorded tours, product images, and verification documents are stored in **Cloudflare R2** (via S3-compatible pre-signed upload URLs) and served via **Cloudflare CDN**. PostgreSQL stores only `storage_key` and `cdn_url` references in `media_assets`.
3. **No Floating-Point Money:** Store all monetary values as **`BIGINT`** integer minor units (`amount_minor`, e.g., paise/cents) paired with `CHAR(3)` ISO-4217 `currency` codes. Store FX conversion rates using **`NUMERIC(18, 8)`**.
4. **UTC Timestamps + IANA Time Zones:** Persist all timestamps using **`TIMESTAMPTZ`** (UTC). Store destination and branch IANA time zone strings (`TEXT`, e.g., `Asia/Kolkata`) on `destinations` and `branches`.
5. **Immutable `JSONB` Booking & Order Snapshots:** Embed frozen `JSONB` snapshots (`package_snapshot`, `pricing_snapshot`, `items_snapshot`) inside `bookings` and `orders` so later Head Office or approved branch edits never alter historical records.
6. **Submission Approval Metadata:** `destinations`, `tour_packages`, and `products` carry `ownership_origin` (`'head_office' | 'company_branch'`), `created_by_branch_id` (nullable FK → `branches.id`), `approval_status` (`'draft' | 'pending_approval' | 'approved' | 'rejected' | 'published'`), `submitted_at_utc`, `reviewed_by_staff_id`, `approved_at_utc`, and `rejection_reason`. Company-Owned Branch creations default to `'pending_approval'`; customer queries filter strictly by `approval_status = 'published'`.
7. **Prisma ACID Transactions & Row-Level Locking:** Use Prisma interactive transactions (`prisma.$transaction`) with **`SELECT ... FOR UPDATE`** pessimistic row locks on `tour_sessions` / `branch_inventory` (paired with Redis fast slot locks and `CHECK` constraints like `capacity_booked <= capacity_total` and `available_qty >= 0`) to guarantee integrity across bookings, payments, and settlements.
8. **Schema & Migration Conventions:** `UUID` primary keys (`gen_random_uuid()` / UUIDv7), PostgreSQL `ENUM` types for state machines, `snake_case` table/column naming (`@@map` / `@map` in Prisma), B-tree indexes on FKs/schedules, **PostGIS `GIST`** indexes for spatial search, **`GIN`** indexes for `tsvector` full-text search and `JSONB` queries, and versioned `prisma migrate` history.

---

## 2. Entity Relationship Summary (Centralised Branch/Franchise Model)

- `admin_staff` ──* `staff_roles` *── `roles` *── `role_permissions` *── `permissions`
- `geo_nodes` (`country` → `state` → `city`) ──< `branches` (`ownership_type`: `'company_owned' | 'franchise'`)
- `branches` 1──0..1 `franchises` (agreements, fees, deposits, revenue-share splits, compliance)
- `branches` 1──* `guides` (standalone authenticated guide accounts, locally onboarded & centrally verified)
- `destinations` *──1 `geo_nodes` (`city_id`), *──0..1 `branches` (`created_by_branch_id`), & *──* `branches` via `destination_branches`
- `destinations` 1──* `tour_packages` & `products` (Head Office or Company-Owned Branch submitted, subject to approval)
- `destinations` / `tour_packages` / `products` 1──* `approval_logs`
- `tour_packages` 1──* `tour_sessions`; `guides` 1──* `availability` & `tour_sessions`
- `tour_sessions` 1──0..1 `stream_sessions` (decoupled MediaMTX HLS + LiveKit WebRTC metadata)
- `customers` 1──* `bookings` (FKs → `tour_packages`, `tour_sessions`, `branches`, `guides`)
- `bookings` 1──* `activity_requests`, `payments`, `refunds`
- `customers` 1──1 `carts` ──* `cart_items`; `customers` 1──* `orders` ──* `order_items`
- `branches` + `products` 1──* `branch_inventory`
- `bookings` / `orders` ──> `commissions` ──> `payouts` (via `payout_commissions`)

---

## 3. Complete PostgreSQL Table Catalogue

### 3.1 Identity, RBAC & Organisation

| Table | Purpose & Key Columns | Critical Indexes & Constraints |
| :--- | :--- | :--- |
| **`customers`** (`customer.prisma`) | Customer web & mobile accounts: `id (UUID PK)`, `email`, `phone`, `password_hash`, `google_sub`, `full_name`, `avatar_url`, `preferred_language`, `preferred_currency`, `addresses_json (JSONB)`, `status`, `otp_verified_at_utc`, `created_at_utc` | `UNIQUE(email)`, `UNIQUE(phone)` |
| **`admin_staff`** (`admin-staff.prisma`) | Head Office, Branch & Franchise staff accounts: `id (UUID PK)`, `email`, `phone`, `password_hash`, `full_name`, `avatar_url`, `org_scope_level`, `country_id (FK)`, `state_id (FK)`, `city_id (FK)`, `branch_id (FK)`, `preferred_language`, `status`, `created_at_utc` | `UNIQUE(email)`, `UNIQUE(phone)`, `INDEX(branch_id)` |
| **`guides`** (`guide.prisma`) | Standalone authenticated & centrally verified local guides: `id (UUID PK)`, `email (UNIQUE)`, `phone (UNIQUE)`, `password_hash`, `full_name`, `avatar_url`, `branch_id (FK)`, `category`, `languages (TEXT[])`, `specialisations (TEXT[])`, `qualifications (JSONB)`, `years_experience`, `certificates (JSONB)`, `verification_status` (`pending` \| `verified` \| `rejected` \| `suspended`), `compensation_config (JSONB)`, `rating_avg (NUMERIC(3,2))`, `rating_count`, `punctuality_score`, `preferred_language`, `status` | `UNIQUE(email)`, `INDEX(branch_id, verification_status)` |
| **`roles`** (`rbac.prisma`) | System & custom roles (`Super Admin`, `Head Office Admin`, `Branch Administrator`, `Country/State/City/Branch/Franchise Manager`, etc.): `id (UUID PK)`, `slug (UNIQUE)`, `name`, `scope_level`, `is_system` | `UNIQUE(slug)` |
| **`permissions`** (`rbac.prisma`) | Granular API permission registry (`destination.submit`, `destination.approve`, `pricing.manage`, `payment.refund`, etc.): `id (UUID PK)`, `key (UNIQUE)`, `module`, `description` | `UNIQUE(key)` |
| **`staff_roles` & `role_permissions`** (`rbac.prisma`) | Normalised M:N join tables (`staff_id -> admin_staff.id`, `role_id` / `role_id`, `permission_id`) | Composite `PRIMARY KEY(staff_id, role_id)` / `(role_id, permission_id)` |
| **`geo_nodes`** (`geo-branch.prisma`) | Hierarchical geography: `id (UUID PK)`, `node_type` (`country` \| `state` \| `city`), `name`, `iso_code`, `parent_id (FK -> geo_nodes)`, `default_timezone`, `default_currency`, `is_service_active` | `INDEX(node_type, parent_id)`, `INDEX(iso_code)` |
| **`branches`** (`geo-branch.prisma`) | Company-owned & franchise operating units: `id (UUID PK)`, `branch_code (UNIQUE)`, `name`, `ownership_type` (`company_owned` \| `franchise`), `country_id (FK)`, `state_id (FK)`, `city_id (FK)`, `address`, `timezone`, `supported_languages (TEXT[])`, `status` (`pending` \| `approved` \| `suspended` \| `terminated`), `manager_staff_id (FK -> admin_staff.id)`, `verification_docs (JSONB)` | `UNIQUE(branch_code)`, `INDEX(country_id, state_id, city_id, status)` |
| **`franchises`** (`geo-branch.prisma`) | Franchise commercial & compliance records: `id (UUID PK)`, `branch_id (UNIQUE FK)`, `legal_entity_name`, `agreement_doc_url`, `agreement_start_at_utc`, `agreement_end_at_utc`, `franchise_fee_minor (BIGINT)`, `security_deposit_minor (BIGINT)`, `currency (CHAR(3))`, `platform_share_bps (INT)`, `franchise_share_bps (INT)`, `compliance_score`, `violations_json (JSONB)`, `renewal_status` | `UNIQUE(branch_id)`, `INDEX(renewal_status, agreement_end_at_utc)` |

### 3.2 Destinations, Tours, Media, WebXR & Availability

| Table | Purpose & Key Columns | Critical Indexes & Constraints |
| :--- | :--- | :--- |
| **`destinations`** | Global & Company-Owned Branch submitted destinations: `id (UUID PK)`, `slug (UNIQUE)`, `name`, `country_id (FK)`, `state_id (FK)`, `city_id (FK)`, `geo_point (GEOGRAPHY(Point, 4326))`, `timezone`, `categories (TEXT[])`, `summary`, `history_timeline (JSONB)`, `attractions (JSONB)`, `preview_360_asset_id (FK)`, `filming_permission_status`, `ownership_origin` (`head_office` \| `company_branch`), `created_by_branch_id (FK nullable)`, `approval_status` (`draft` \| `pending_approval` \| `approved` \| `rejected` \| `published`), `reviewed_by_staff_id (FK nullable)`, `approved_at_utc`, `rejection_reason`, `is_trending`, `is_featured`, `rating_avg`, `search_tsv (TSVECTOR)` | `UNIQUE(slug)`, `GIST(geo_point)`, `INDEX(country_id, city_id, approval_status)`, `INDEX(created_by_branch_id, approval_status)`, `GIN(search_tsv)` |
| **`destination_branches`** | M:N join mapping authorised operating `branches` to `destinations` | `PRIMARY KEY(destination_id, branch_id)` |
| **`destination_change_requests`** | Branch & Franchise local correction requests: `id (UUID PK)`, `destination_id (FK)`, `branch_id (FK)`, `submitted_by_staff_id`, `proposed_patch (JSONB)`, `status` (`pending` \| `approved` \| `rejected`), `reviewed_by_staff_id` | `INDEX(status, destination_id)` |
| **`tour_packages`** | Head Office & Company-Owned Branch submitted packages: `id (UUID PK)`, `destination_id (FK)`, `slug`, `title`, `experience_type` (`2d_normal` \| `360` \| `vr_webxr` \| `historical_interactive`), `delivery_mode` (`live` \| `pre_recorded` \| `hybrid`), `booking_modes (TEXT[])`, `duration_minutes`, `min_participants`, `max_participants`, `base_price_minor (BIGINT)`, `base_currency (CHAR(3))`, `regional_prices (JSONB)`, `pricing_model` (`per_person` \| `fixed_package`), `inclusions (JSONB)`, `exclusions (JSONB)`, `cancellation_policy (JSONB)`, `supported_languages (TEXT[])`, `requires_approval`, `ownership_origin`, `created_by_branch_id (FK nullable)`, `approval_status`, `reviewed_by_staff_id`, `approved_at_utc`, `rejection_reason` | `INDEX(destination_id, approval_status)`, `INDEX(experience_type, approval_status)`, `INDEX(created_by_branch_id, approval_status)` |
| **`availability`** | Guide & branch schedule rules / overrides: `id (UUID PK)`, `branch_id (FK)`, `guide_id (FK)`, `day_of_week (SMALLINT nullable)`, `specific_date (DATE nullable)`, `windows_json (JSONB)`, `timezone`, `is_blocked` | `INDEX(guide_id, specific_date)`, `INDEX(branch_id, day_of_week)` |
| **`tour_sessions`** | Concrete scheduled or on-demand tour instances: `id (UUID PK)`, `tour_package_id (FK)`, `destination_id (FK)`, `branch_id (FK)`, `guide_id (FK)`, `session_type`, `language`, `start_at_utc (TIMESTAMPTZ)`, `end_at_utc (TIMESTAMPTZ)`, `capacity_total`, `capacity_booked`, `status` (`scheduled` \| `live` \| `completed` \| `cancelled`) | `CHECK(capacity_booked <= capacity_total)`, `INDEX(tour_package_id, start_at_utc, status)`, `INDEX(guide_id, start_at_utc)`, `INDEX(branch_id, start_at_utc)` |
| **`media_assets`** | **Cloudflare R2** object references (never store large binaries in PostgreSQL) for images, 2D/360° streams/VODs, recorded tours & 3D models: `id (UUID PK)`, `owner_type`, `owner_id`, `asset_type` (`image` \| `video_2d` \| `video_360` \| `model_3d` \| `document`), `stereo_layout` (`mono` \| `top_bottom` \| `side_by_side`), `storage_key`, `cdn_url`, `hls_manifest_url`, `duration_sec`, `metadata (JSONB)`, `camera_consent_verified` | `INDEX(owner_type, owner_id)` |
| **`hotspots`** | Interactive 360° & 3D WebXR spatial coordinates: `id (UUID PK)`, `tour_package_id (FK)`, `media_asset_id (FK)`, `pitch`, `yaw`, `world_x`, `world_y`, `world_z`, `timestamp_sec`, `title`, `description`, `linked_media_url`, `historical_fact` | `INDEX(tour_package_id)`, `INDEX(media_asset_id)` |
| **`stream_sessions`** | Decoupled MediaMTX + LiveKit live session metadata (no automatic bridge): `id (UUID PK)`, `tour_session_id (UNIQUE FK)`, `stream_topology` (`dual_stream` \| `webrtc_only` \| `bridged`), `mediamtx_stream_path`, `hls_playback_url`, `livekit_room_name`, `recording_asset_id (FK nullable)`, `started_at_utc`, `ended_at_utc`, `status` (`idle` \| `broadcasting` \| `ended`) | `UNIQUE(tour_session_id)` |

### 3.3 Bookings, Activities, Marketplace & Orders

| Table | Purpose & Key Columns | Critical Indexes & Constraints |
| :--- | :--- | :--- |
| **`bookings`** | Customer virtual tour bookings: `id (UUID PK)`, `booking_code (UNIQUE)`, `customer_id (FK)`, `destination_id (FK)`, `tour_package_id (FK)`, `tour_session_id (FK)`, `branch_id (FK)`, `guide_id (FK nullable)`, `booking_type`, `participant_count`, `family_invite_code`, `language`, `package_snapshot (JSONB)`, `pricing_snapshot (JSONB)`, `status` (`draft` \| `pending_activity_quote` \| `pending_policy_approval` \| `awaiting_customer_confirm` \| `awaiting_payment` \| `payment_failed` \| `confirmed` \| `in_progress` \| `completed` \| `cancelled` \| `refund_pending` \| `refunded` \| `no_show`), `lock_expires_at_utc`, `coupon_code` | `UNIQUE(booking_code)`, `INDEX(customer_id, created_at_utc DESC)`, `INDEX(branch_id, status)`, `INDEX(tour_session_id)` |
| **`activity_requests`** | Pre-booking custom customer activity requests: `id (UUID PK)`, `booking_id (FK)`, `customer_id (FK -> customers.id)`, `branch_id (FK)`, `description`, `feasibility_status`, `extra_charge_minor (BIGINT)`, `currency (CHAR(3))`, `branch_notes`, `approved_by_staff_id` | `INDEX(booking_id)`, `INDEX(branch_id, feasibility_status)` |
| **`products`** | Head Office & Company-Owned Branch submitted destination-linked products: `id (UUID PK)`, `destination_id (FK)`, `sku (UNIQUE)`, `title`, `category`, `description`, `variants_json (JSONB)`, `base_price_minor (BIGINT)`, `base_currency (CHAR(3))`, `country_pricing (JSONB)`, `tax_category`, `weight_grams`, `ownership_origin`, `created_by_branch_id (FK nullable)`, `approval_status`, `reviewed_by_staff_id`, `approved_at_utc`, `rejection_reason` | `UNIQUE(sku)`, `INDEX(destination_id, approval_status)`, `INDEX(created_by_branch_id, approval_status)` |
| **`branch_inventory`** | Branch-level stock allocation: `id (UUID PK)`, `branch_id (FK)`, `product_id (FK)`, `variant_id`, `allocated_qty`, `reserved_qty`, `available_qty`, `fulfilment_countries (TEXT[])` | `UNIQUE(branch_id, product_id, variant_id)`, `CHECK(available_qty >= 0)` |
| **`carts` & `cart_items`** | Physical product carts (`carts.customer_id UNIQUE FK`; `cart_items`: `cart_id`, `product_id`, `variant_id`, `qty`) | `UNIQUE(cart_id, product_id, variant_id)` |
| **`orders` & `order_items`** | Physical product orders (strictly separate from `bookings`): `orders` (`id`, `order_code UNIQUE`, `customer_id`, `fulfilment_branch_id`, `shipping_address (JSONB)`, `pricing_snapshot (JSONB)`, `status`, `tracking_number`, `carrier`) + `order_items` (`order_id`, `product_id`, `variant_id`, `qty`, `unit_price_minor`, `item_snapshot (JSONB)`) | `UNIQUE(order_code)`, `INDEX(customer_id, created_at_utc DESC)`, `INDEX(fulfilment_branch_id, status)` |
| **`wishlist_items`** | Customer saved destinations & packages: `id`, `user_id (FK)`, `target_type` (`destination` \| `tour_package`), `target_id` | `UNIQUE(user_id, target_type, target_id)` |

### 3.4 Payments, Ledger, Quality, Support & Audit

| Table | Purpose & Key Columns | Critical Indexes & Constraints |
| :--- | :--- | :--- |
| **`payments`** | Gateway transactions (shared for Bookings & Orders): `id (UUID PK)`, `reference_type` (`booking` \| `order`), `reference_id (UUID)`, `customer_id (FK)`, `gateway` (`razorpay` \| `stripe`), `gateway_order_id (UNIQUE)`, `gateway_payment_id`, `amount_minor (BIGINT)`, `currency (CHAR(3))`, `status`, `webhook_event_ids (TEXT[])`, `verified_at_utc` | `INDEX(reference_type, reference_id)`, `UNIQUE(gateway_order_id)`, `GIN(webhook_event_ids)` |
| **`refunds`** | Central refund records: `id (UUID PK)`, `payment_id (FK)`, `reference_type`, `reference_id`, `requested_by_staff_id`, `approved_by_staff_id`, `amount_minor (BIGINT)`, `currency (CHAR(3))`, `reason`, `policy_applied`, `gateway_refund_id`, `status` | `INDEX(payment_id)`, `INDEX(status)` |
| **`commissions`** | Per-transaction financial split ledger: `id (UUID PK)`, `source_type` (`booking` \| `order`), `source_id`, `branch_id (FK)`, `guide_id (FK nullable)`, `gross_minor (BIGINT)`, `gateway_fee_minor`, `tax_minor`, `platform_share_minor`, `branch_share_minor`, `guide_share_minor`, `currency (CHAR(3))`, `settlement_status` | `UNIQUE(source_type, source_id)`, `INDEX(branch_id, settlement_status)` |
| **`payouts` & `payout_commissions`** | Branch / Franchise / Guide settlement batches (`approved_by_staff_id`) + M:N join to settled `commissions` | `INDEX(recipient_type, recipient_id, status)` |
| **`reviews`** | Verified ratings: `id`, `target_type`, `target_id`, `customer_id (FK -> customers.id)`, `booking_or_order_id`, `rating (SMALLINT CHECK 1..5)`, `comment`, `moderation_status` | `INDEX(target_type, target_id, moderation_status)` |
| **`support_tickets`** | Centralised complaints & disputes: `id`, `ticket_code (UNIQUE)`, `customer_id (FK -> customers.id)`, `category`, `reference_id`, `branch_id (FK nullable)`, `assigned_staff_id`, `escalated_to_head_office`, `priority`, `status`, `messages_json (JSONB)` | `INDEX(customer_id, status)`, `INDEX(branch_id, status)` |
| **`notifications`** | Multi-actor notification inbox: `id`, `recipient_type` (`customer` \| `staff` \| `guide`), `customer_id (FK nullable)`, `staff_id (FK nullable)`, `guide_id (FK nullable)`, `channel`, `template_key`, `title`, `body`, `data (JSONB)`, `read_at_utc`, `sent_at_utc` | `INDEX(customer_id, read_at_utc, created_at_utc DESC)`, `INDEX(staff_id, read_at_utc, created_at_utc DESC)`, `INDEX(guide_id, read_at_utc, created_at_utc DESC)` |
| **`coupons`** | Central promo codes: `id`, `code (UNIQUE)`, `scope`, `discount_type`, `discount_value`, `currency`, `max_uses`, `used_count`, `valid_from_utc`, `valid_until_utc`, `is_active` | `UNIQUE(code)` |
| **`audit_logs`** | Immutable admin & operational audit trail: `id`, `actor_type`, `actor_staff_id (FK nullable -> admin_staff.id)`, `actor_guide_id`, `actor_role`, `branch_id`, `action`, `resource_type`, `resource_id`, `diff (JSONB)`, `ip_address`, `user_agent`, `created_at_utc` | `INDEX(created_at_utc DESC)`, `INDEX(resource_type, resource_id)`, `INDEX(actor_staff_id)` |
| **`approval_logs`** | Immutable submission review, approval, rejection & publish history: `id`, `entity_type` (`destination` \| `tour_package` \| `product`), `entity_id`, `branch_id (FK)`, `submitted_by_staff_id (FK -> admin_staff.id)`, `reviewer_staff_id (FK nullable -> admin_staff.id)`, `reviewer_role`, `from_status`, `to_status`, `decision`, `comment`, `created_at_utc` | `INDEX(entity_type, entity_id, created_at_utc DESC)`, `INDEX(branch_id, created_at_utc DESC)` |
| **`platform_settings`** | Persisted Head Office configuration (`pricing_config`: platform BPS splits, GST %): `key (PK)`, `value_json (JSONB)`, `updated_by_staff_id`, `updated_at_utc` | `PRIMARY KEY(key)` |

---

## 4. Modular Prisma Schema Directory (`tour360-backend/prisma/schema/`)

Prisma loads all `.prisma` files in `prisma/schema/` (`package.json#prisma.schema`):
- `schema.prisma` (generator, datasource, shared enums)
- `customer.prisma` (`Customer`)
- `admin-staff.prisma` (`AdminStaff`)
- `guide.prisma` (`Guide`, `Availability`)
- `rbac.prisma` (`Role`, `Permission`, `RolePermission`, `StaffRole`)
- `geo-branch.prisma` (`GeoNode`, `Branch`, `Franchise`)
- `destination-tour.prisma` (`Destination`, `DestinationBranch`, `DestinationChangeRequest`, `TourPackage`, `TourSession`)
- `booking-activity.prisma` (`Booking`, `ActivityRequest`)
- `marketplace-order.prisma` (`Product`, `BranchInventory`, `Cart`, `CartItem`, `Order`, `OrderItem`)
- `payment-ledger.prisma` (`Payment`, `Refund`, `Commission`, `Payout`, `PayoutCommission`)
- `streaming-media.prisma` (`MediaAsset`, `Hotspot`, `StreamSession`)
- `operations-audit.prisma` (`Notification`, `SupportTicket`, `Review`, `Coupon`, `CmsBanner`, `ApprovalLog`, `AuditLog`, `PlatformSetting`)

---

## 5. Development Demo Seed Dataset (`tour360-backend/prisma/seed.ts`)

Run `npm run prisma:seed` inside `tour360-backend` (idempotent via `upsert` / `findFirst` checks) to populate realistic test data across every portal table and state:

- **Geo Hierarchy (`geo_nodes`):** India (Uttar Pradesh -> Agra, Rajasthan -> Jaipur), Italy (Lazio -> Rome), Japan (Kyoto Prefecture -> Kyoto).
- **Branches & Franchises:** `IN-AGR-01` (Agra Company-Owned), `IN-JAI-01` (Jaipur Franchise + active agreement & violation log), `IT-ROM-01` (Rome Flagship), `JP-KYO-01` (Kyoto Franchise `pending`).
- **Demo Accounts (`*` quick-login presets available on `/login` in dev):**
  - `admin@tour360.com` / `Tour360Admin#2026` — Super Admin (`global`)
  - `approver@tour360.com` / `Tour360Admin#2026` — Branch Approval Administrator (`global`)
  - `branch@tour360.com` / `Tour360Branch#2026` — Agra Company Branch Manager (`IN-AGR-01`, plus extra team `agra.ops@tour360.com` & suspended `ops.suspended@tour360.com`)
  - `jaipur@tour360.com` / `Tour360Branch#2026` — Jaipur Franchise Manager (`IN-JAI-01`)
  - `rome@tour360.com` / `Tour360Branch#2026` — Rome Branch Manager (`IT-ROM-01`)
  - `guide@tour360.com` / `Tour360Guide#2026` — Verified Guide (`Arjun Verma`, plus `priya.guide@tour360.com` pending, `marco.guide@tour360.com` verified, `meera.guide@tour360.com` verified, `dev.rejected@tour360.com` rejected, `sanjay.suspended@tour360.com` suspended)
  - `customer@tour360.com` / `Tour360User#2026` — Customer (`Aarav Mehta`, plus `elena.rossi@example.com`, `kenji.tanaka@example.com`, and suspended `sophia.clark@example.com`)
- **Catalog, Operations & Ledger:** 5 destinations (`published`, `pending_approval`, `rejected`) + change request, 5 tour packages + hotspots + VOD media asset, 4 tour sessions (scheduled, live broadcasting + `StreamSession`, completed), 4 bookings + custom `ActivityRequest` quotes (`pending_branch`, `branch_quoted`), 4 products + `branch_inventory` + 3 marketplace orders (`confirmed`, `shipped`, `delivered`), payments, refund request, commissions, branch payouts, 3 support tickets (`open`, `escalated`, `resolved`), reviews, coupons (`WELCOME20`, `VRHERITAGE500`), CMS banners, approval/audit logs, notifications, and `pricing_config` setting.

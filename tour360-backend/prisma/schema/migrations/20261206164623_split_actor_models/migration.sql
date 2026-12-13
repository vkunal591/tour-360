-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('customer', 'staff', 'guide');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('active', 'suspended');

-- CreateEnum
CREATE TYPE "ScopeLevel" AS ENUM ('global', 'country', 'state', 'city', 'branch');

-- CreateEnum
CREATE TYPE "GeoNodeType" AS ENUM ('country', 'state', 'city');

-- CreateEnum
CREATE TYPE "OwnershipType" AS ENUM ('company_owned', 'franchise');

-- CreateEnum
CREATE TYPE "BranchStatus" AS ENUM ('pending', 'approved', 'suspended', 'terminated');

-- CreateEnum
CREATE TYPE "OwnershipOrigin" AS ENUM ('head_office', 'company_branch');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('draft', 'pending_approval', 'approved', 'rejected', 'published');

-- CreateEnum
CREATE TYPE "ExperienceType" AS ENUM ('2d_normal', '360', 'vr_webxr', 'historical_interactive');

-- CreateEnum
CREATE TYPE "DeliveryMode" AS ENUM ('live', 'pre_recorded', 'hybrid');

-- CreateEnum
CREATE TYPE "GuideVerificationStatus" AS ENUM ('pending', 'verified', 'rejected', 'suspended');

-- CreateEnum
CREATE TYPE "TourSessionStatus" AS ENUM ('scheduled', 'live', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('draft', 'pending_activity_quote', 'pending_policy_approval', 'awaiting_customer_confirm', 'awaiting_payment', 'payment_failed', 'confirmed', 'in_progress', 'completed', 'cancelled', 'refund_pending', 'refunded', 'no_show');

-- CreateEnum
CREATE TYPE "ActivityFeasibilityStatus" AS ENUM ('pending_branch', 'branch_quoted', 'branch_rejected', 'head_office_approved', 'head_office_rejected', 'customer_accepted', 'customer_declined');

-- CreateEnum
CREATE TYPE "PaymentGateway" AS ENUM ('razorpay', 'stripe');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('created', 'authorized', 'captured', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('requested', 'approved', 'processing', 'completed', 'rejected');

-- CreateEnum
CREATE TYPE "SettlementStatus" AS ENUM ('unsettled', 'eligible', 'scheduled', 'settled');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('pending_approval', 'approved', 'paid', 'failed');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('awaiting_payment', 'confirmed', 'packing', 'shipped', 'delivered', 'cancelled', 'return_requested', 'refunded');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('open', 'in_progress', 'escalated', 'resolved', 'closed');

-- CreateEnum
CREATE TYPE "TicketPriority" AS ENUM ('low', 'medium', 'high', 'urgent');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('percent', 'fixed_minor');

-- CreateEnum
CREATE TYPE "StreamTopology" AS ENUM ('dual_stream', 'webrtc_only', 'bridged');

-- CreateEnum
CREATE TYPE "StreamStatus" AS ENUM ('idle', 'broadcasting', 'ended');

-- CreateTable
CREATE TABLE "admin_staff" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "org_scope_level" "ScopeLevel" NOT NULL DEFAULT 'global',
    "country_id" UUID,
    "state_id" UUID,
    "city_id" UUID,
    "branch_id" UUID,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "admin_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "booking_code" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "tour_package_id" UUID NOT NULL,
    "tour_session_id" UUID,
    "branch_id" UUID NOT NULL,
    "guide_id" UUID,
    "booking_type" TEXT NOT NULL,
    "participant_count" INTEGER NOT NULL,
    "family_invite_code" TEXT,
    "language" TEXT NOT NULL,
    "package_snapshot" JSONB NOT NULL,
    "pricing_snapshot" JSONB NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'draft',
    "lock_expires_at_utc" TIMESTAMPTZ,
    "coupon_code" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_requests" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "feasibility_status" "ActivityFeasibilityStatus" NOT NULL DEFAULT 'pending_branch',
    "extra_charge_minor" BIGINT NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL DEFAULT 'USD',
    "branch_notes" TEXT,
    "approved_by_staff_id" UUID,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "activity_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" UUID NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "password_hash" TEXT,
    "google_sub" TEXT,
    "full_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "preferred_currency" CHAR(3) NOT NULL DEFAULT 'USD',
    "addresses_json" JSONB NOT NULL DEFAULT '[]',
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "otp_verified_at_utc" TIMESTAMPTZ,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "destinations" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID NOT NULL,
    "city_id" UUID NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "timezone" TEXT NOT NULL,
    "categories" TEXT[],
    "summary" TEXT NOT NULL,
    "history_timeline" JSONB NOT NULL DEFAULT '[]',
    "attractions" JSONB NOT NULL DEFAULT '[]',
    "filming_permission_status" TEXT NOT NULL DEFAULT 'pending',
    "ownership_origin" "OwnershipOrigin" NOT NULL DEFAULT 'head_office',
    "created_by_branch_id" UUID,
    "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'pending_approval',
    "reviewed_by_staff_id" UUID,
    "approved_at_utc" TIMESTAMPTZ,
    "rejection_reason" TEXT,
    "is_trending" BOOLEAN NOT NULL DEFAULT false,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "destinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "destination_branches" (
    "destination_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,

    CONSTRAINT "destination_branches_pkey" PRIMARY KEY ("destination_id","branch_id")
);

-- CreateTable
CREATE TABLE "destination_change_requests" (
    "id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "submitted_by_staff_id" UUID NOT NULL,
    "proposed_patch" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewed_by_staff_id" UUID,
    "review_notes" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "destination_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tour_packages" (
    "id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "experience_type" "ExperienceType" NOT NULL,
    "delivery_mode" "DeliveryMode" NOT NULL,
    "booking_modes" TEXT[],
    "duration_minutes" INTEGER NOT NULL,
    "min_participants" INTEGER NOT NULL DEFAULT 1,
    "max_participants" INTEGER NOT NULL DEFAULT 20,
    "base_price_minor" BIGINT NOT NULL,
    "base_currency" CHAR(3) NOT NULL,
    "regional_prices" JSONB NOT NULL DEFAULT '[]',
    "pricing_model" TEXT NOT NULL DEFAULT 'per_person',
    "inclusions" JSONB NOT NULL DEFAULT '[]',
    "exclusions" JSONB NOT NULL DEFAULT '[]',
    "cancellation_policy" JSONB NOT NULL DEFAULT '{}',
    "supported_languages" TEXT[],
    "requires_approval" BOOLEAN NOT NULL DEFAULT false,
    "ownership_origin" "OwnershipOrigin" NOT NULL DEFAULT 'head_office',
    "created_by_branch_id" UUID,
    "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'pending_approval',
    "reviewed_by_staff_id" UUID,
    "approved_at_utc" TIMESTAMPTZ,
    "rejection_reason" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tour_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tour_sessions" (
    "id" UUID NOT NULL,
    "tour_package_id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "guide_id" UUID,
    "session_type" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "start_at_utc" TIMESTAMPTZ NOT NULL,
    "end_at_utc" TIMESTAMPTZ NOT NULL,
    "capacity_total" INTEGER NOT NULL,
    "capacity_booked" INTEGER NOT NULL DEFAULT 0,
    "status" "TourSessionStatus" NOT NULL DEFAULT 'scheduled',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tour_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "geo_nodes" (
    "id" UUID NOT NULL,
    "node_type" "GeoNodeType" NOT NULL,
    "name" TEXT NOT NULL,
    "iso_code" VARCHAR(16),
    "parent_id" UUID,
    "default_timezone" TEXT NOT NULL DEFAULT 'UTC',
    "default_currency" CHAR(3) NOT NULL DEFAULT 'USD',
    "is_service_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "geo_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "branch_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownership_type" "OwnershipType" NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID NOT NULL,
    "city_id" UUID NOT NULL,
    "address" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "supported_languages" TEXT[],
    "status" "BranchStatus" NOT NULL DEFAULT 'pending',
    "manager_staff_id" UUID,
    "verification_docs" JSONB NOT NULL DEFAULT '[]',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "franchises" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "legal_entity_name" TEXT NOT NULL,
    "agreement_doc_key" TEXT,
    "agreement_start_at_utc" TIMESTAMPTZ NOT NULL,
    "agreement_end_at_utc" TIMESTAMPTZ NOT NULL,
    "franchise_fee_minor" BIGINT NOT NULL,
    "security_deposit_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "platform_share_bps" INTEGER NOT NULL,
    "franchise_share_bps" INTEGER NOT NULL,
    "compliance_score" INTEGER NOT NULL DEFAULT 100,
    "violations_json" JSONB NOT NULL DEFAULT '[]',
    "renewal_status" TEXT NOT NULL DEFAULT 'active',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "franchises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guides" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "branch_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "languages" TEXT[],
    "specialisations" TEXT[],
    "qualifications" JSONB NOT NULL DEFAULT '[]',
    "years_experience" INTEGER NOT NULL DEFAULT 0,
    "certificates" JSONB NOT NULL DEFAULT '[]',
    "verification_status" "GuideVerificationStatus" NOT NULL DEFAULT 'pending',
    "compensation_config" JSONB NOT NULL DEFAULT '{}',
    "rating_avg" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "rating_count" INTEGER NOT NULL DEFAULT 0,
    "punctuality_score" INTEGER NOT NULL DEFAULT 100,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "guides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "guide_id" UUID NOT NULL,
    "day_of_week" SMALLINT,
    "specific_date" DATE,
    "windows_json" JSONB NOT NULL DEFAULT '[]',
    "timezone" TEXT NOT NULL,
    "is_blocked" BOOLEAN NOT NULL DEFAULT false,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "destination_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "variants_json" JSONB NOT NULL DEFAULT '[]',
    "base_price_minor" BIGINT NOT NULL,
    "base_currency" CHAR(3) NOT NULL,
    "country_pricing" JSONB NOT NULL DEFAULT '[]',
    "weight_grams" INTEGER NOT NULL,
    "ownership_origin" "OwnershipOrigin" NOT NULL DEFAULT 'head_office',
    "created_by_branch_id" UUID,
    "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'pending_approval',
    "reviewed_by_staff_id" UUID,
    "approved_at_utc" TIMESTAMPTZ,
    "rejection_reason" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_inventory" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" TEXT NOT NULL DEFAULT 'default',
    "allocated_qty" INTEGER NOT NULL DEFAULT 0,
    "reserved_qty" INTEGER NOT NULL DEFAULT 0,
    "available_qty" INTEGER NOT NULL DEFAULT 0,
    "fulfilment_countries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "branch_inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carts" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" TEXT NOT NULL DEFAULT 'default',
    "qty" INTEGER NOT NULL,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "order_code" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "fulfilment_branch_id" UUID NOT NULL,
    "shipping_address" JSONB NOT NULL,
    "pricing_snapshot" JSONB NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'awaiting_payment',
    "tracking_number" TEXT,
    "carrier" TEXT,
    "return_reason" TEXT,
    "shipped_at_utc" TIMESTAMPTZ,
    "delivered_at_utc" TIMESTAMPTZ,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" TEXT NOT NULL DEFAULT 'default',
    "qty" INTEGER NOT NULL,
    "unit_price_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "item_snapshot" JSONB NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "recipient_type" "UserType" NOT NULL DEFAULT 'customer',
    "customer_id" UUID,
    "staff_id" UUID,
    "guide_id" UUID,
    "channel" TEXT NOT NULL,
    "template_key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "read_at_utc" TIMESTAMPTZ,
    "sent_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" UUID NOT NULL,
    "ticket_code" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "reference_id" TEXT,
    "branch_id" UUID,
    "assigned_staff_id" UUID,
    "escalated_to_head_office" BOOLEAN NOT NULL DEFAULT false,
    "priority" "TicketPriority" NOT NULL DEFAULT 'medium',
    "status" "TicketStatus" NOT NULL DEFAULT 'open',
    "subject" TEXT NOT NULL,
    "messages_json" JSONB NOT NULL DEFAULT '[]',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "booking_or_order_id" UUID NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT,
    "moderation_status" TEXT NOT NULL DEFAULT 'published',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'global',
    "discount_type" "DiscountType" NOT NULL,
    "discount_value" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'USD',
    "max_uses" INTEGER NOT NULL DEFAULT 1000,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "valid_from_utc" TIMESTAMPTZ NOT NULL,
    "valid_until_utc" TIMESTAMPTZ NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_banners" (
    "id" UUID NOT NULL,
    "placement" TEXT NOT NULL DEFAULT 'hero',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "cta_label" TEXT,
    "cta_url" TEXT,
    "image_cdn_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cms_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_logs" (
    "id" UUID NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "submitted_by_staff_id" UUID NOT NULL,
    "reviewer_staff_id" UUID,
    "reviewer_role" TEXT,
    "from_status" "ApprovalStatus" NOT NULL,
    "to_status" "ApprovalStatus" NOT NULL,
    "decision" TEXT NOT NULL,
    "comment" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_type" "UserType",
    "actor_staff_id" UUID,
    "actor_guide_id" UUID,
    "actor_role" TEXT,
    "branch_id" UUID,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "diff" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "gateway" "PaymentGateway" NOT NULL,
    "gateway_order_id" TEXT NOT NULL,
    "gateway_payment_id" TEXT,
    "amount_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'created',
    "webhook_event_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "verified_at_utc" TIMESTAMPTZ,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" UUID NOT NULL,
    "requested_by_staff_id" UUID,
    "approved_by_staff_id" UUID,
    "amount_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "policy_applied" TEXT,
    "gateway_refund_id" TEXT,
    "status" "RefundStatus" NOT NULL DEFAULT 'requested',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commissions" (
    "id" UUID NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "guide_id" UUID,
    "gross_minor" BIGINT NOT NULL,
    "gateway_fee_minor" BIGINT NOT NULL DEFAULT 0,
    "tax_minor" BIGINT NOT NULL DEFAULT 0,
    "platform_share_minor" BIGINT NOT NULL,
    "branch_share_minor" BIGINT NOT NULL,
    "guide_share_minor" BIGINT NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL,
    "settlement_status" "SettlementStatus" NOT NULL DEFAULT 'unsettled',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payouts" (
    "id" UUID NOT NULL,
    "recipient_type" TEXT NOT NULL,
    "recipient_id" UUID NOT NULL,
    "period_start_utc" TIMESTAMPTZ NOT NULL,
    "period_end_utc" TIMESTAMPTZ NOT NULL,
    "deductions_minor" BIGINT NOT NULL DEFAULT 0,
    "net_amount_minor" BIGINT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'pending_approval',
    "approved_by_staff_id" UUID,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_commissions" (
    "payout_id" UUID NOT NULL,
    "commission_id" UUID NOT NULL,

    CONSTRAINT "payout_commissions_pkey" PRIMARY KEY ("payout_id","commission_id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "scope_level" "ScopeLevel" NOT NULL DEFAULT 'branch',
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at_utc" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "description" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "staff_roles" (
    "staff_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,

    CONSTRAINT "staff_roles_pkey" PRIMARY KEY ("staff_id","role_id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "owner_type" TEXT NOT NULL,
    "owner_id" UUID NOT NULL,
    "asset_type" TEXT NOT NULL,
    "stereo_layout" TEXT NOT NULL DEFAULT 'mono',
    "storage_key" TEXT NOT NULL,
    "cdn_url" TEXT NOT NULL,
    "hls_manifest_url" TEXT,
    "duration_sec" INTEGER,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "camera_consent_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotspots" (
    "id" UUID NOT NULL,
    "tour_package_id" UUID NOT NULL,
    "media_asset_id" UUID,
    "pitch" DOUBLE PRECISION NOT NULL,
    "yaw" DOUBLE PRECISION NOT NULL,
    "world_x" DOUBLE PRECISION,
    "world_y" DOUBLE PRECISION,
    "world_z" DOUBLE PRECISION,
    "timestamp_sec" INTEGER,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "linked_media_url" TEXT,
    "historical_fact" TEXT,
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotspots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stream_sessions" (
    "id" UUID NOT NULL,
    "tour_session_id" UUID NOT NULL,
    "stream_topology" "StreamTopology" NOT NULL DEFAULT 'dual_stream',
    "mediamtx_stream_path" TEXT NOT NULL,
    "stream_publish_key" TEXT NOT NULL,
    "hls_playback_url" TEXT NOT NULL,
    "livekit_room_name" TEXT NOT NULL,
    "recording_asset_id" UUID,
    "started_at_utc" TIMESTAMPTZ,
    "ended_at_utc" TIMESTAMPTZ,
    "status" "StreamStatus" NOT NULL DEFAULT 'idle',
    "created_at_utc" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stream_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_staff_email_key" ON "admin_staff"("email");

-- CreateIndex
CREATE UNIQUE INDEX "admin_staff_phone_key" ON "admin_staff"("phone");

-- CreateIndex
CREATE INDEX "admin_staff_branch_id_idx" ON "admin_staff"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_booking_code_key" ON "bookings"("booking_code");

-- CreateIndex
CREATE INDEX "bookings_customer_id_created_at_utc_idx" ON "bookings"("customer_id", "created_at_utc");

-- CreateIndex
CREATE INDEX "bookings_branch_id_status_idx" ON "bookings"("branch_id", "status");

-- CreateIndex
CREATE INDEX "bookings_tour_session_id_idx" ON "bookings"("tour_session_id");

-- CreateIndex
CREATE INDEX "activity_requests_booking_id_idx" ON "activity_requests"("booking_id");

-- CreateIndex
CREATE INDEX "activity_requests_branch_id_feasibility_status_idx" ON "activity_requests"("branch_id", "feasibility_status");

-- CreateIndex
CREATE UNIQUE INDEX "customers_email_key" ON "customers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "customers_phone_key" ON "customers"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "customers_google_sub_key" ON "customers"("google_sub");

-- CreateIndex
CREATE UNIQUE INDEX "destinations_slug_key" ON "destinations"("slug");

-- CreateIndex
CREATE INDEX "destinations_country_id_city_id_approval_status_idx" ON "destinations"("country_id", "city_id", "approval_status");

-- CreateIndex
CREATE INDEX "destinations_created_by_branch_id_approval_status_idx" ON "destinations"("created_by_branch_id", "approval_status");

-- CreateIndex
CREATE INDEX "destination_change_requests_status_destination_id_idx" ON "destination_change_requests"("status", "destination_id");

-- CreateIndex
CREATE UNIQUE INDEX "tour_packages_slug_key" ON "tour_packages"("slug");

-- CreateIndex
CREATE INDEX "tour_packages_destination_id_approval_status_idx" ON "tour_packages"("destination_id", "approval_status");

-- CreateIndex
CREATE INDEX "tour_packages_created_by_branch_id_approval_status_idx" ON "tour_packages"("created_by_branch_id", "approval_status");

-- CreateIndex
CREATE INDEX "tour_sessions_tour_package_id_start_at_utc_status_idx" ON "tour_sessions"("tour_package_id", "start_at_utc", "status");

-- CreateIndex
CREATE INDEX "tour_sessions_guide_id_start_at_utc_idx" ON "tour_sessions"("guide_id", "start_at_utc");

-- CreateIndex
CREATE INDEX "tour_sessions_branch_id_start_at_utc_idx" ON "tour_sessions"("branch_id", "start_at_utc");

-- CreateIndex
CREATE INDEX "geo_nodes_node_type_parent_id_idx" ON "geo_nodes"("node_type", "parent_id");

-- CreateIndex
CREATE INDEX "geo_nodes_iso_code_idx" ON "geo_nodes"("iso_code");

-- CreateIndex
CREATE UNIQUE INDEX "branches_branch_code_key" ON "branches"("branch_code");

-- CreateIndex
CREATE INDEX "branches_country_id_state_id_city_id_status_idx" ON "branches"("country_id", "state_id", "city_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "franchises_branch_id_key" ON "franchises"("branch_id");

-- CreateIndex
CREATE INDEX "franchises_renewal_status_agreement_end_at_utc_idx" ON "franchises"("renewal_status", "agreement_end_at_utc");

-- CreateIndex
CREATE UNIQUE INDEX "guides_email_key" ON "guides"("email");

-- CreateIndex
CREATE UNIQUE INDEX "guides_phone_key" ON "guides"("phone");

-- CreateIndex
CREATE INDEX "guides_branch_id_verification_status_idx" ON "guides"("branch_id", "verification_status");

-- CreateIndex
CREATE INDEX "availability_guide_id_specific_date_idx" ON "availability"("guide_id", "specific_date");

-- CreateIndex
CREATE INDEX "availability_branch_id_day_of_week_idx" ON "availability"("branch_id", "day_of_week");

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");

-- CreateIndex
CREATE INDEX "products_destination_id_approval_status_idx" ON "products"("destination_id", "approval_status");

-- CreateIndex
CREATE INDEX "products_created_by_branch_id_approval_status_idx" ON "products"("created_by_branch_id", "approval_status");

-- CreateIndex
CREATE INDEX "branch_inventory_product_id_available_qty_idx" ON "branch_inventory"("product_id", "available_qty");

-- CreateIndex
CREATE UNIQUE INDEX "branch_inventory_branch_id_product_id_variant_id_key" ON "branch_inventory"("branch_id", "product_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "carts_customer_id_key" ON "carts"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_cart_id_product_id_variant_id_key" ON "cart_items"("cart_id", "product_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_code_key" ON "orders"("order_code");

-- CreateIndex
CREATE INDEX "orders_customer_id_created_at_utc_idx" ON "orders"("customer_id", "created_at_utc");

-- CreateIndex
CREATE INDEX "orders_fulfilment_branch_id_status_idx" ON "orders"("fulfilment_branch_id", "status");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "notifications_customer_id_read_at_utc_created_at_utc_idx" ON "notifications"("customer_id", "read_at_utc", "created_at_utc");

-- CreateIndex
CREATE INDEX "notifications_staff_id_read_at_utc_created_at_utc_idx" ON "notifications"("staff_id", "read_at_utc", "created_at_utc");

-- CreateIndex
CREATE INDEX "notifications_guide_id_read_at_utc_created_at_utc_idx" ON "notifications"("guide_id", "read_at_utc", "created_at_utc");

-- CreateIndex
CREATE UNIQUE INDEX "support_tickets_ticket_code_key" ON "support_tickets"("ticket_code");

-- CreateIndex
CREATE INDEX "support_tickets_customer_id_status_idx" ON "support_tickets"("customer_id", "status");

-- CreateIndex
CREATE INDEX "support_tickets_branch_id_status_idx" ON "support_tickets"("branch_id", "status");

-- CreateIndex
CREATE INDEX "reviews_target_type_target_id_moderation_status_idx" ON "reviews"("target_type", "target_id", "moderation_status");

-- CreateIndex
CREATE UNIQUE INDEX "coupons_code_key" ON "coupons"("code");

-- CreateIndex
CREATE INDEX "cms_banners_placement_is_active_sort_order_idx" ON "cms_banners"("placement", "is_active", "sort_order");

-- CreateIndex
CREATE INDEX "approval_logs_entity_type_entity_id_created_at_utc_idx" ON "approval_logs"("entity_type", "entity_id", "created_at_utc");

-- CreateIndex
CREATE INDEX "approval_logs_branch_id_created_at_utc_idx" ON "approval_logs"("branch_id", "created_at_utc");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_utc_idx" ON "audit_logs"("created_at_utc");

-- CreateIndex
CREATE INDEX "audit_logs_resource_type_resource_id_idx" ON "audit_logs"("resource_type", "resource_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_staff_id_idx" ON "audit_logs"("actor_staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_gateway_order_id_key" ON "payments"("gateway_order_id");

-- CreateIndex
CREATE INDEX "payments_reference_type_reference_id_idx" ON "payments"("reference_type", "reference_id");

-- CreateIndex
CREATE INDEX "payments_customer_id_created_at_utc_idx" ON "payments"("customer_id", "created_at_utc");

-- CreateIndex
CREATE INDEX "refunds_payment_id_idx" ON "refunds"("payment_id");

-- CreateIndex
CREATE INDEX "refunds_status_idx" ON "refunds"("status");

-- CreateIndex
CREATE INDEX "commissions_branch_id_settlement_status_idx" ON "commissions"("branch_id", "settlement_status");

-- CreateIndex
CREATE UNIQUE INDEX "commissions_source_type_source_id_key" ON "commissions"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "payouts_recipient_type_recipient_id_status_idx" ON "payouts"("recipient_type", "recipient_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "roles_slug_key" ON "roles"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");

-- CreateIndex
CREATE INDEX "media_assets_owner_type_owner_id_idx" ON "media_assets"("owner_type", "owner_id");

-- CreateIndex
CREATE INDEX "hotspots_tour_package_id_idx" ON "hotspots"("tour_package_id");

-- CreateIndex
CREATE UNIQUE INDEX "stream_sessions_tour_session_id_key" ON "stream_sessions"("tour_session_id");

-- AddForeignKey
ALTER TABLE "admin_staff" ADD CONSTRAINT "admin_staff_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_tour_package_id_fkey" FOREIGN KEY ("tour_package_id") REFERENCES "tour_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_tour_session_id_fkey" FOREIGN KEY ("tour_session_id") REFERENCES "tour_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_requests" ADD CONSTRAINT "activity_requests_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_requests" ADD CONSTRAINT "activity_requests_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_requests" ADD CONSTRAINT "activity_requests_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_created_by_branch_id_fkey" FOREIGN KEY ("created_by_branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destination_branches" ADD CONSTRAINT "destination_branches_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destination_branches" ADD CONSTRAINT "destination_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destination_change_requests" ADD CONSTRAINT "destination_change_requests_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_packages" ADD CONSTRAINT "tour_packages_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_packages" ADD CONSTRAINT "tour_packages_created_by_branch_id_fkey" FOREIGN KEY ("created_by_branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_sessions" ADD CONSTRAINT "tour_sessions_tour_package_id_fkey" FOREIGN KEY ("tour_package_id") REFERENCES "tour_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_sessions" ADD CONSTRAINT "tour_sessions_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_sessions" ADD CONSTRAINT "tour_sessions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_sessions" ADD CONSTRAINT "tour_sessions_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "geo_nodes" ADD CONSTRAINT "geo_nodes_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "geo_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "franchises" ADD CONSTRAINT "franchises_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guides" ADD CONSTRAINT "guides_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability" ADD CONSTRAINT "availability_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability" ADD CONSTRAINT "availability_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_destination_id_fkey" FOREIGN KEY ("destination_id") REFERENCES "destinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_branch_id_fkey" FOREIGN KEY ("created_by_branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_inventory" ADD CONSTRAINT "branch_inventory_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_inventory" ADD CONSTRAINT "branch_inventory_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_fulfilment_branch_id_fkey" FOREIGN KEY ("fulfilment_branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "admin_staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "guides"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_logs" ADD CONSTRAINT "approval_logs_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_logs" ADD CONSTRAINT "approval_logs_submitted_by_staff_id_fkey" FOREIGN KEY ("submitted_by_staff_id") REFERENCES "admin_staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_logs" ADD CONSTRAINT "approval_logs_reviewer_staff_id_fkey" FOREIGN KEY ("reviewer_staff_id") REFERENCES "admin_staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_staff_id_fkey" FOREIGN KEY ("actor_staff_id") REFERENCES "admin_staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_commissions" ADD CONSTRAINT "payout_commissions_payout_id_fkey" FOREIGN KEY ("payout_id") REFERENCES "payouts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_commissions" ADD CONSTRAINT "payout_commissions_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "commissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "admin_staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotspots" ADD CONSTRAINT "hotspots_tour_package_id_fkey" FOREIGN KEY ("tour_package_id") REFERENCES "tour_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stream_sessions" ADD CONSTRAINT "stream_sessions_tour_session_id_fkey" FOREIGN KEY ("tour_session_id") REFERENCES "tour_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

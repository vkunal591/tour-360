# Deployment, Hosting, Streaming, WebXR & Operations Guide — Tour360

---

## 1. Hosting, Domain & Subdomain Architecture (ADR-07)

Tour360 is deployed from **separate repositories** (`tour360-web`, `tour360-admin`, `tour360-backend`, `tour360-customer-mobile`, `tour360-infrastructure`) on **Hostinger VPS** using **Docker** and **Docker Compose** behind **Nginx** reverse proxy and **Cloudflare** (DNS, SSL, CDN, WAF/security protection).

| Component / Repo | Domain / Subdomain | Upstream | Notes |
| :--- | :--- | :--- | :--- |
| **`tour360-web`** *(Public Customer Site)* | **Main Domain:** `https://<domain>` *(+ `www.<domain>` redirect)* | `tour360-web:3000` | Public discovery, bookings, marketplace, checkout, 360° & WebXR VR |
| **`tour360-admin`** *(Admin & Branch Portal)* | **Subdomain:** `https://admin.<domain>` | `tour360-admin:3001` | Head Office `/admin` + `/branch-panel` (can add Cloudflare Zero Trust / IP WAF) |
| **`tour360-backend`** *(API & Socket.IO)* | **Subdomain:** `https://api.<domain>` | `tour360-backend:4000` | NestJS `/api/v1/*`, Socket.IO, PostgreSQL + Prisma, Redis |
| **Cloudflare R2 + CDN** | **Subdomain:** `https://cdn.<domain>` | R2 Custom Domain | Media & recorded tours; CORS allows `https://<domain>` & `https://admin.<domain>` |
| **MediaMTX & LiveKit** | `stream.<domain>` & `rtc.<domain>` | Streaming VPS / Docker | Decoupled 360° HLS ingestion and WebRTC two-way voice/cam |

```text
Internet / Customers (Web + WebXR Headsets + Android) & Admin/Branches
                    |
      [Cloudflare (DNS, SSL, CDN, WAF, Custom Media Domain cdn.<domain>)]
         /                         |                              \
 (cdn.<domain>)          (Main Domain <domain>)         (admin.<domain> / api.<domain>)
       /                           |                                \
[Cloudflare R2]            [Hostinger VPS — Nginx Reverse Proxy (TLS)]
(Media + Recorded)          /                  |                 |                \
                    [tour360-web]       [tour360-admin]   [tour360-backend]   [Streaming VPS*]
                    (Next.js :3000)     (Next.js :3001)   (NestJS + BullMQ)   (MediaMTX + LiveKit)
                                                                  |           (*separable VPS tier)
                                                          +-------+-------+
                                                          |               |
                                                    [PostgreSQL+PostGIS] [Redis]
                                                    (Prisma Migrations)  (Cache/Locks/Queues)
```

---

## 2. Infrastructure Repository (`tour360-infrastructure`)

| Directory | Contents & Responsibility |
| :--- | :--- |
| `docker/` | `docker-compose.dev.yml`, `docker-compose.staging.yml`, `docker-compose.prod.yml`, Dockerfiles for `tour360-web`, `tour360-admin`, and `tour360-backend` on Hostinger VPS |
| `streaming/` | `mediamtx.yml` (RTMP/SRT ingest + auth webhook + HLS output), `livekit.yaml` (WebRTC SFU + TURN/STUN ports), FFmpeg adaptive bitrate presets (4K/6K/1080p/720p equirectangular) |
| `nginx/` | Reverse proxy virtual hosts (`<domain>`, `www.<domain>`, `admin.<domain>`, `api.<domain>`, `stream.<domain>`, `rtc.<domain>`), WebSocket upgrades, HLS caching + **CORS headers for WebXR `VideoTexture`** |
| `deployment/` | Automated PostgreSQL `pg_dump` + WAL archiving scripts to encrypted **Cloudflare R2**, recovery drill scripts, rolling deploy scripts, healthcheck probes |

---

## 3. Environment Separation, Cross-Domain Auth & Scaling

1. **Strict Environment Isolation:** Maintain separate **`development`**, **`staging`**, and **`production`** environments with independent Hostinger VPS instances/containers, PostgreSQL databases, Redis instances, Cloudflare R2 buckets, and payment sandbox/live keys.
2. **Cross-Domain CORS & Isolated Cookies:**
   - `tour360-backend` (`https://api.<domain>`) sets `CORS_ORIGINS=https://<domain>,https://www.<domain>,https://admin.<domain>` with `credentials: true`.
   - Customer Web (`<domain>`) and Admin Portal (`admin.<domain>`) use distinct refresh-token cookie names (`tour360_customer_rt` vs `tour360_admin_rt`) so sessions never conflict in the same browser.
3. **Horizontal Multi-VPS Scaling:**
   - `tour360-backend` runs statelessly behind Nginx using Redis (`@socket.io/redis-adapter` + BullMQ) so additional Hostinger/cloud VPS app servers can be added behind a load balancer without application rewrites.
   - **MediaMTX + LiveKit** can run alongside on initial pilot VPS or be broken out onto dedicated high-bandwidth **streaming VPS infrastructure** as concurrent live tours grow.

---

## 4. Decoupled Streaming Infrastructure (MediaMTX + LiveKit)

**Key Rule:** MediaMTX and LiveKit are deployed as **independent services** and are **not automatically connected**.
1. **MediaMTX (360° Video Ingestion & HLS):**
   - Accepts RTMP/RTMPS/SRT from guide 360° cameras/encoders (`stream.<domain>`).
   - `runOnReady` / HTTP auth hook validates stream keys via `POST /api/v1/internal/streaming/auth`.
   - FFmpeg packages adaptive bitrate HLS/LL-HLS variants (`4K`/`6K`, `1080p`, `720p`) served through **Cloudflare R2 + Cloudflare CDN (`cdn.<domain>`)**, and stores recorded sessions in **Cloudflare R2**.
2. **LiveKit (Independent WebRTC SFU):**
   - Handles low-latency two-way voice Q&A and optional guide face-cam (`rtc.<domain>`) without relaying the heavy 360° panoramic stream.
   - Requires UDP range open (e.g., `50000-60000/udp`) plus TURN over TLS (`443/tcp`).
3. **Optional Bridge Fallback:** Only enable an explicit MediaMTX ↔ LiveKit bridge (LiveKit Ingress/Egress) for constrained hardware that cannot publish dual streams.
4. **Socket.IO (with Redis Adapter):** Shares live chat, WebXR hotspot triggers, and notifications across horizontally scaled `tour360-backend` instances.

---

## 5. WebXR & Cloudflare R2 CDN Requirements

1. **Mandatory HTTPS/TLS:** Browser WebXR (`navigator.xr`) is disabled on non-HTTPS origins. Enforce valid TLS via Cloudflare + Nginx on both staging/VR test and production domains.
2. **R2 Browser CORS:** Configure the bucket for `PUT`, `GET`, and `HEAD` from the exact admin upload origins (production `https://admin.<domain>` and local `http://localhost:3001`). Allow the `Content-Type` request header and expose `ETag`. Configure read CORS on the CDN for `https://<domain>` and `https://admin.<domain>` for WebXR/HLS assets; bucket upload CORS and CDN read CORS are separate settings.
3. **Pre-Signed Direct Uploads:** Admin and branch uploads use the S3-compatible Cloudflare R2 presign endpoint; large media binaries must never be stored in PostgreSQL. The browser requests a presign from the API, PUTs directly to R2, then calls the completion endpoint so the backend verifies the stored object.
4. **Headset QA Matrix:** Test frame pacing (72–90 FPS), stereo layout (`mono` / `top_bottom` / `side_by_side`), controller raycasting, gaze reticle, and HRTF spatial audio on Meta Quest Browser, Pico Browser, and PCVR Chrome/Edge.

---

## 6. Environment Configuration Checklist (`tour360-backend`)

Validated env schemas on startup (`src/config/`):

- **Core App:** `NODE_ENV` (`development` | `staging` | `production`), `PORT`, `WEB_APP_URL` (`https://<domain>`), `ADMIN_URL` (`https://admin.<domain>`), `API_URL` (`https://api.<domain>`), `CORS_ORIGINS`, `AUTH_RATE_LIMIT_MAX`
- **PostgreSQL (Prisma) & Cache:** `DATABASE_URL` *(Local Docker dev maps `127.0.0.1:5433` → container `5432` to avoid native Windows PostgreSQL conflicts)*, `REDIS_URL` *(Local Docker dev maps `127.0.0.1:6380` → container `6379`)*
- **Production Entrypoint:** `tour360-backend` builds to `dist/src/main.js` (`npm run start` / `Dockerfile` runs `npx prisma migrate deploy && node dist/src/main`)
- **Auth & Security:** `JWT_ACCESS_SECRET` *(production boot rejects `dev_access_secret`)*, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN`, `GOOGLE_CLIENT_ID`, `OTP_PROVIDER_KEY`
- **Cloudflare R2 & CDN:** `R2_ENDPOINT` (`https://<account-id>.r2.cloudflarestorage.com`), `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_CDN_URL` (`https://cdn.<domain>`). Keep credentials backend-only; see [R2 Media Setup](R2-MEDIA-SETUP.md).
- **Streaming (Independent):** `MEDIAMTX_API_URL`, `MEDIAMTX_INGEST_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_WS_URL`
- **Payments:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- **Notifications & Maps:** `FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, `MAPS_API_KEY`

---

## 7. Separate Repository CI/CD Pipelines

- **`tour360-shared-contracts`:** Lint, build TypeScript types/SDK, publish semantic-versioned package (or OpenAPI client) on tag.
- **`tour360-backend` (`api.<domain>`):** Run unit/integration tests against ephemeral PostgreSQL + PostGIS + Redis, execute **`npx prisma migrate deploy`**, build Docker image, and deploy to Hostinger VPS.
- **`tour360-web` (`<domain>`):** Build Next.js customer production bundle (`next build`), enforce CSP/HSTS, run WebXR smoke checks, and deploy via Docker on Hostinger VPS.
- **`tour360-admin` (`admin.<domain>`):** Build Next.js admin/branch production bundle (`next build`), enforce strict RBAC & Cloudflare WAF/Access headers, and deploy via Docker on Hostinger VPS.
- **`tour360-customer-mobile`:** React Native CLI Android pipeline generating signed `.aab` (Google Play) and `.apk` (QA), configured for LiveKit WebRTC native modules, 360° video player, Google Sign-In SHA fingerprints, and FCM `google-services.json`.

---

## 8. Security, Backups & Launch Readiness Checklist (Sprint 11)

- [ ] **PostgreSQL + Prisma & Recovery Drills:** `prisma migrate deploy` verified; daily automated `pg_dump` + WAL archiving to encrypted **Cloudflare R2** tested via full restore drill; `prisma.$transaction` + `SELECT ... FOR UPDATE` booking/inventory/settlement concurrency tested under load.
- [ ] **No Large Media in PostgreSQL:** Audited schema and upload endpoints to ensure all images, videos, 360° assets, recorded tours, and documents live exclusively in Cloudflare R2.
- [ ] **Decoupled Streaming Verified:** Confirmed MediaMTX (360° HLS) and LiveKit (voice/cam) run independently with zero redundant 360° video transcoding/relaying, and recorded tours persist to Cloudflare R2.
- [ ] **WebXR HTTPS & R2 CORS Verified:** Confirmed `immersive-vr` launches cleanly on `https://<domain>/virtual-tour/...` across Meta Quest / Pico / desktop WebXR browsers with untainted HLS `VideoTexture` and 72–90 FPS stability.
- [ ] **Domain Separation & Hostinger VPS Hardening:** Verified `<domain>` serves only `tour360-web`, `admin.<domain>` serves `tour360-admin` (with WAF/Zero Trust), `api.<domain>` serves `tour360-backend`, isolated cookies work cleanly, and UFW firewall is locked to required ports.
- [ ] **Webhook Security:** Razorpay & Stripe raw-body signature verification tested against tampered payloads & replay events.
- [ ] **RBAC & Submission Gate Penetration Test:** Verified branch users cannot read other branches or access `/admin/*` APIs; verified Franchises receive `403` on destination/package/product creation endpoints; verified Company-Owned Branch creations default to `pending_approval` and remain hidden from public discovery until approved/published by `Branch Administrator` or Head Office.
- [ ] **Media Token Expiry:** Verified HLS, LiveKit, and `/vr-handoff` tokens expire and cannot be shared across non-booked accounts.
- [ ] **Observability:** Structured JSON logs, Sentry error tracking, healthcheck endpoints (`/health/live`, `/health/ready`), and CPU/RAM/bandwidth alerts active.
- [ ] **Legal & Filming Compliance:** Destination filming permission flags, camera-person consent records, privacy policy, and refund policy pages published.

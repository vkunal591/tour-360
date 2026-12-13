# Tour360 Global Launch Readiness Checklist (Hostinger VPS + Cloudflare + Play Store)

## 1. Domain & SSL Separation
- Main Domain (`https://<domain>`): Routes via Nginx to `tour360-web` (`127.0.0.1:3000`) — Customer Website & WebXR only.
- Admin Subdomain (`https://admin.<domain>`): Routes via Nginx to `tour360-admin` (`127.0.0.1:3001`) — Head Office + Branch/Franchise portals.
- API Subdomain (`https://api.<domain>`): Routes via Nginx (HTTP + Socket.IO Upgrade) to `tour360-backend` (`127.0.0.1:4000`).
- Streaming (`stream.<domain>` / `rtc.<domain>`): MediaMTX HLS/RTMP/SRT + LiveKit WebRTC signaling, strictly decoupled.

## 2. WebXR & Cloudflare R2 CORS Pre-Flight
- Cloudflare R2 upload CORS allows `PUT, GET, HEAD` from `https://admin.<domain>` (and `http://localhost:3001` for local development), permits the `Content-Type` request header, and exposes `ETag`.
- Verify browser preflight and the actual presigned `PUT` from both the production admin origin and local development; API CORS and R2 bucket CORS are separate controls.
- Cloudflare CDN read CORS allows `GET, HEAD` from `https://<domain>` and `https://admin.<domain>` for images, HLS, and WebXR media.
- Backend has the correct `R2_ENDPOINT`, `R2_BUCKET`, access key, secret, and public CDN URL; no R2 secret is present in web/admin client env.
- Presigned upload completion verifies size and content type, and deleting media removes the corresponding R2 object.
- `Permissions-Policy: xr-spatial-tracking=(self), microphone=(self), camera=(self)` enabled on main domain & backend API.
- HTTPS enforced end-to-end (`navigator.xr` is unavailable over insecure HTTP).

## 3. Secrets & Payment Verification
- Confirm `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` rotated (production boot rejects `dev_access_secret`).
- Configure live `RAZORPAY_WEBHOOK_SECRET` and `STRIPE_WEBHOOK_SECRET`; verify webhook replay & HMAC rejection tests pass.

## 4. Backup & Recovery Drill
- Cron runs `deployment/backup-postgres-r2.sh` daily to encrypted Cloudflare R2 bucket.
- Execute `deployment/restore-postgres-r2.sh <latest-dump.sql.gz>` prior to launch sign-off.

## 5. Android Mobile Release (`tour360-customer-mobile`)
- Build signed Play Store AAB with release API/WebXR origins and test VR QR Handoff (`POST /api/v1/sessions/:id/vr-handoff`).

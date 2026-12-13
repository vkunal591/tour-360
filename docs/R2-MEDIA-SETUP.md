# Cloudflare R2 Media Setup

## 1. Create the bucket and credentials

Create a private Cloudflare R2 bucket for Tour360 media (the current default name is `tour360-media`). Create an R2 API token restricted to that bucket with object read/write permissions. Use the S3-compatible endpoint:

```text
https://<account-id>.r2.cloudflarestorage.com
```

Attach a public custom domain to the bucket for read-only delivery, for example `https://cdn.example.com`. The S3 endpoint and public CDN URL are different values.

## 2. Configure backend environment

Use `tour360-backend/.env.example` for local development and `tour360-infrastructure/.env.prod.example` for production as the variable checklist. Copy the appropriate template to the real ignored file and replace placeholders with values from Cloudflare:

```env
R2_ACCOUNT_ID=<cloudflare-account-id>
R2_ENDPOINT=https://<cloudflare-account-id>.r2.cloudflarestorage.com
R2_BUCKET=tour360-media
R2_ACCESS_KEY_ID=<server-only-token-id>
R2_SECRET_ACCESS_KEY=<server-only-token-secret>
R2_PUBLIC_CDN_URL=https://cdn.example.com
R2_PRESIGNED_URL_TTL_SECONDS=900
R2_MAX_IMAGE_BYTES=26214400
R2_MAX_VIDEO_BYTES=1073741824
R2_MAX_MODEL_BYTES=262144000
R2_MAX_DOCUMENT_BYTES=26214400
R2_BACKUP_BUCKET=tour360-backups
```

Never add real credentials to Git or to `NEXT_PUBLIC_*` variables. The development Docker Compose service reads the backend `.env` file. Production Compose already reads `tour360-infrastructure/.env.prod`.

Create the R2 API token with object read/write access restricted to `tour360-media`; create a separate token/bucket for `R2_BACKUP_BUCKET`. `R2_ACCOUNT_ID` is validated as required in production and is useful for checking the endpoint; the backend S3 client uses `R2_ENDPOINT` directly.

## 3. Configure CORS

R2 bucket CORS is required for browser `PUT` uploads. Add the actual admin site origin and the local admin origin used during development:

Use the ready-to-apply policy in `tour360-infrastructure/deployment/r2-media-cors.json`, replacing `<your-domain>` before applying it. The policy must be configured on the `tour360` media bucket, not only on the CDN domain.

```json
[
  {
    "AllowedOrigins": [
      "https://admin.example.com",
      "http://localhost:3001"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

If another trusted frontend uploads directly to R2, add its exact origin. Do not use `*` for production origins. Browser preflight is handled by R2 using the matching CORS rule; `OPTIONS` is not the upload method to authorize.

The API has a separate `CORS_ORIGINS` allowlist. Include the admin origin there so it can request a presigned URL. CDN read CORS is a third concern: allow `GET`/`HEAD` for the public site and any admin preview that displays R2 images or video textures.

## 4. Upload flow

Admin screens use the shared `uploadMediaFile` helper:

1. The admin asks the backend for a presigned URL, owner metadata, and the expected MIME type and byte size.
2. The browser uploads the binary directly to R2 with the same `Content-Type` used to create the signature.
3. The admin calls the completion endpoint. The backend checks the R2 object’s content type and size before marking the media record complete.
4. On failure, the admin removes the pending media record/object. On media deletion, the backend deletes the R2 object before removing its database record.

Images are limited to 25 MiB, MP4 video to 1 GiB, 3D models to 250 MiB, and PDF documents to 25 MiB. The backend rejects unsupported MIME types and verifies the uploaded object after the PUT.

## 5. Verify the setup

- Confirm the backend starts with R2 configured and the admin user has the media-management permission.
- Upload a JPEG/PNG/WebP image from Destinations, a package, Hero settings, and Why Tour360 settings.
- Upload an MP4 where the form permits video.
- Confirm the completion call succeeds, the CDN URL loads, and the media appears after saving/publishing its owning record.
- Confirm unsupported types, oversized files, wrong content type, expired presigned URLs, and failed PUTs show an error and do not leave pending records.
- Delete an uploaded media asset and confirm the R2 object is removed.
- Test from the production admin origin; local success alone does not verify production CORS.

## Troubleshooting

- **Browser CORS/preflight error:** add the exact uploader origin and `PUT` to the R2 bucket CORS rule; separately check API `CORS_ORIGINS`.
- **Signature mismatch/403:** ensure the upload `Content-Type` and `Content-Length` match the values used to request the presigned URL, and confirm the URL has not expired.
- **CDN 404:** confirm the custom domain is connected to the same bucket and that the uploaded key exists.
- **API 503:** verify the backend has `R2_ENDPOINT`, access key, secret, bucket, and public CDN URL; restart the backend after changing environment values.

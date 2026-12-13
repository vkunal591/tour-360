#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup to encrypted Cloudflare R2 bucket via AWS CLI S3-compatible endpoint
TIMESTAMP=$(date -u +"%Y%m%dT%H%M%SZ")
BACKUP_FILE="/tmp/tour360_${TIMESTAMP}.sql.gz"

pg_dump "${DATABASE_URL}" | gzip > "${BACKUP_FILE}"

aws s3 cp "${BACKUP_FILE}" "s3://${R2_BACKUP_BUCKET}/postgres/daily/tour360_${TIMESTAMP}.sql.gz" \
  --endpoint-url "${R2_ENDPOINT}"

rm -f "${BACKUP_FILE}"
echo "Backup uploaded: tour360_${TIMESTAMP}.sql.gz"

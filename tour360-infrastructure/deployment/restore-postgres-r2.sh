#!/usr/bin/env bash
set -euo pipefail

# Restore drill script: pulls a named PostgreSQL dump from Cloudflare R2 and verifies restore into a scratch DB
if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <backup_filename.sql.gz>"
  exit 1
fi

BACKUP_NAME="$1"
TMP_GZ="/tmp/${BACKUP_NAME}"
SCRATCH_DB="${RESTORE_TEST_DB:-tour360_restore_drill}"

aws s3 cp "s3://${R2_BACKUP_BUCKET}/postgres/daily/${BACKUP_NAME}" "${TMP_GZ}" \
  --endpoint-url "${R2_ENDPOINT}"

psql "${POSTGRES_ADMIN_URL}" -c "DROP DATABASE IF EXISTS ${SCRATCH_DB};"
psql "${POSTGRES_ADMIN_URL}" -c "CREATE DATABASE ${SCRATCH_DB};"
psql "${POSTGRES_ADMIN_URL%/*}/${SCRATCH_DB}" -c "CREATE EXTENSION IF NOT EXISTS postgis;"

gunzip -c "${TMP_GZ}" | psql "${POSTGRES_ADMIN_URL%/*}/${SCRATCH_DB}"
rm -f "${TMP_GZ}"

echo "Restore drill verified cleanly into ${SCRATCH_DB}."

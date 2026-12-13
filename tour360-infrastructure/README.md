# tour360-infrastructure

Infrastructure-as-Code for Tour360 on **Hostinger VPS + Docker + Docker Compose + Nginx + Cloudflare**.

## Directory Layout
- `docker/` — Development (`postgres` + `postgis`, `redis`, `mediamtx`, `livekit`) & production Docker Compose stacks
- `streaming/` — Decoupled `mediamtx.yml` (360° RTMP/SRT ingest → HLS) & `livekit.yaml` (two-way WebRTC SFU)
- `nginx/` — Virtual host routing for Main Domain (`<domain>` → `tour360-web:3000`) and Subdomains (`admin.<domain>` → `tour360-admin:3001`, `api.<domain>` → `tour360-backend:4000`, `stream.<domain>`, `rtc.<domain>`)
- `deployment/` — Automated PostgreSQL `pg_dump` backup to Cloudflare R2 & restore drill scripts

## Local Development Quick Start
```bash
docker compose -f docker/docker-compose.dev.yml up -d
```

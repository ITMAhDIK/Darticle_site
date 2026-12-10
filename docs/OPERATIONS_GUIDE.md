# Operations Guide — Darticle (دارتیکل)

## 1. Environment Configuration
Set variables in `.env` (see `.env.example`):
- `GEMINI_API_KEY`: Required only when running live Gemini summarization from the Admin Panel (`AI Ingestion Center`).
- `ADMIN_PASSCODE`: Recommended in production deployments; otherwise the first Admin Panel visitor claims the admin passcode once via atomic `scrypt` persistence.
- `SESSION_SECRET`: Recommended persistent 32+ byte random hex string in production so sessions survive server restarts.

## 2. Database Management
- **Location**: `data/darticle.db` (plus `-wal` / `-shm` files under WAL mode).
- **Backup**: Run SQLite online backup or pause writes briefly before copying `data/darticle.db`.
- **Re-seeding**: Delete `data/darticle.db` and restart the server; `ensureSeeded()` idempotently initializes all tables when `persons` count is `0`.

## 3. Admin Panel Operations
- **Moderation Queue**: Review user-submitted unverified KOL profiles (`new_kol`) and global knowledge graph relationship proposals (`relationship_proposal`).
- **Source Monitoring**: Pause failing feeds or tune `poll_interval_hours`.
- **Ranking & AI Tuning**: Adjust domain ranking weights (`ranking_configs`) and Gemini prompt templates / confidence gates (`ai_config`) without restarting the server.
- **Audit Trail**: Every admin mutation is logged in `admin_audit_logs`.

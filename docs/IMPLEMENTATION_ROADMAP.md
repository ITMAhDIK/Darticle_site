# Implementation Roadmap — Darticle (دارتیکل)

## Phase 1 — Core Foundation & Curated Launch (Completed in Current Build)
- Normalized SQLite schema with WAL mode and 183 real seeded KOLs, 20 organizations, 14 hierarchical topics, 20 verified relationships, 12 curated post-launch content items, and 3 starter collections.
- Decoupled ranking, deduplication, watermark, attribution, SSRF, and graph layout engine (`server/lib/engine.ts`) with full unit test coverage.
- Complete Persian RTL editorial UI (`Explore`, `People`, `Profile`, `My Universe`, `Knowledge Graph`, `Topics`, `Rankings & Compare`, `Collections`, `Briefings & Alerts`, `My Activity`, `Admin Panel`) with light/dark theme support.
- Server-side Gemini AI content ingestion pipeline (`gemini-4-hydrogen`) and security controls (`scrypt`, HMAC cookies, CSRF, audit logs).

## Phase 2 — Automated Background Ingestion Workers (Planned)
- Scheduled background polling cron/worker reading `sources.poll_interval_hours` for active RSS, Substack, YouTube transcript, and podcast feeds.
- Automatic retry backoff with dead-letter error reporting into `sources.last_error`.
- Multi-version summary diffs stored automatically in `content_summary_versions`.

## Phase 3 — Semantic Retrieval & Collaborative Intelligence (Planned)
- Vector embeddings (Persian + English bilingual embeddings) for semantic similarity across claims and cross-lingual search.
- Scheduled email/Telegram digest delivery driven by `users.briefing_frequency` and `user_alerts`.
- Monetization tier enforcement (`free` vs `pro` vs `enterprise`) for custom alert quotas, API exports, and workspace teams.

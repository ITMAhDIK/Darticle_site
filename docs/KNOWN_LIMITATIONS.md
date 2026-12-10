# Known Limitations — Darticle (دارتیکل)

1. **Manual Trigger vs. Background Cron for Live Feeds**: While the `sources` registry tracks `poll_interval_hours` and pause/resume state, live Gemini ingestion runs on-demand via the Admin Panel (`/api/v1/admin/content/ingest`) rather than an autonomous background daemon in this single-process runtime.
2. **External Paywalls & Anti-Bot Sites**: `fetchUrlMetadataSafe` performs direct HTTP HTML extraction with SSRF validation. Sites requiring JavaScript execution or paywall credentials fall back cleanly to `limitedMetadataOnly: true` rather than fabricating unverified full-text depth.
3. **Ephemeral `SESSION_SECRET` Default**: If `SESSION_SECRET` is omitted from environment variables, a cryptographically random secret is generated per server boot, meaning user/admin sessions reset on server restart.
4. **Live Gemini Key Dependency**: Live AI summarization requires a valid `GEMINI_API_KEY` secret; all curated seeded content, feed personalization, network graph, and moderation flows work without external API keys.
5. **Monetization Tier Hooks Deferred**: `users.plan_tier` is persisted in SQLite, but payment processing and feature-gating paywalls are intentionally deferred.

# Implementation Roadmap — Darticle 3.0

This roadmap is aligned with [DARTICLE_3_0_IMPLEMENTATION_SPEC.md](./DARTICLE_3_0_IMPLEMENTATION_SPEC.md). Existing 2.1 features and data must be preserved. A feature is not complete merely because a UI element exists.

## Phase 0 — Repository, Data, and Product Audit

- Inspect the current UI, API routes, schema, migrations, seeds, SQLite data, content ingestion, KOL enrichment, research checkpoints, knowledge graph, admin tools, deployment, and tests.
- Classify every Darticle 3.0 requirement as implemented, partial, absent, or externally blocked.
- Confirm which current tables/services can be extended, particularly persons, content_items, user_universes, user_universe_items, user_entity_follows, user_interaction_events, research_checkpoints, and relationships.
- Produce a compatibility map, threat model, data migration plan, API contract, cost model, and dependency-aware backlog.
- Do not wipe, reseed, or destructively migrate existing data.

## Phase 1 — Personal Groups and Name-First KOL Discovery

- First-visit experience centered on «ساخت گروه شخصی», without mandatory domain selection.
- Personal group CRUD, sorting, and member management.
- Free limits: 3 groups and 10 KOLs per group; configurable Pro entitlements.
- Name-only KOL search with Persian/English aliases and transliteration.
- Ambiguous identity selection and minimal no-match KOL request.
- Automatically follow canonical KOLs added to groups.
- Enforce membership and follow semantics on the server.
- Add migration, authorization, quota, and identity-resolution tests.

## Phase 2 — One-Time Global KOL Content Ingestion and Home

- Route user-requested KOLs through the same content pipeline as team-added KOLs.
- Discover articles, tweets/threads, interviews, and other supported content with evidence-backed attribution.
- Global deduplication and canonical content reuse across all users/groups.
- Update Home / Analytical Home to surface the user's own groups, followed people, and new content.
- Do not backfill historical content unless separately approved; retain existing source watermark policy where applicable.

## Phase 3 — Explore Groups and Pro Sharing

- Team-curated groups.
- Explicit opt-in publishing for Pro-owned groups.
- Public/private visibility enforcement and owner controls.
- Group likes with one vote per account, abuse prevention, and most-liked sorting.
- Clear follow-live vs. clone-independent-copy behavior.
- Moderation/reporting and privacy tests.

## Phase 4 — Asynchronous KOL Profile Enrichment

- Immediate profile shell and transparent enrichment status.
- Source-backed Persian biography and career/life timeline.
- Verified public profile image and image provenance.
- Research checkpoints and persistent idempotent job queue.
- Three-hour target SLO with observable queue age, retries, provider errors, and completion status.

## Phase 5 — Incremental Relationship Discovery

- Candidate generation using indexed organization/career/event/source/community/content signals.
- Bounded top-K candidate set; never compare every new KOL with the entire database.
- Deterministic scoring, batch AI verification, cached evidence fingerprints, and local graph updates.
- Evidence-backed global relationships remain separate from personal network overlays.
- Performance tests at projected KOL scale and tests proving bounded candidate counts.

## Phase 6 — Telegram Delivery and Paid Entitlement

- 30-day Telegram delivery product at 449,000 Toman.
- Secure Darticle API key lifecycle (generate once, hash, expire, revoke, rotate).
- Free-tier key restrictions enforced on backend.
- Secure linking through @Darticle_ir_BOT.
- Site-side delivery schedule, timezone, preferences, quiet hours, digest scheduling, deduplication, retry, and delivery audit.
- Global cached content delivery; no per-user LLM pipeline.

## Phase 7 — SEP Payments, Wallet, and Referrals

- Integrate SEP only after the exact merchant documentation and credentials are available.
- Server-to-server verification, idempotent callbacks, payment order lifecycle, and integer Rial accounting.
- Immutable wallet ledger with separate cash and promotional buckets.
- Atomic balances, no negative values, reconciliation, and mathematically enforced withdrawal limits.
- Referral code = immutable user ID, visible in profile; 100,000-Toman non-withdrawable reward for qualifying new referred users.
- Financial invariant tests, duplicate callback tests, race/concurrency tests, and audit review.

## Phase 8 — Personalization Reset and Like/Save UX Repair

- Reset inferred interests without deleting durable follows/groups/likes/saves.
- Add reset generation/timestamp and cache invalidation.
- Diagnose and fix like/save scroll-to-top bug at its root.
- Preserve feed filters/cursor and intentional route navigation scroll behavior.
- Desktop and mobile E2E regression tests.

## Phase 9 — Security, Performance, and Production Readiness

- Access-control audit for all user-owned data.
- Security review of API keys, Telegram webhook, secrets, payment callbacks, wallet operations, CSRF, SSRF, and admin controls.
- Migration rehearsal on copied existing DB, backup and restore verification.
- Load tests for content feeds, group membership, background job queue, and Telegram scheduling.
- Monitoring for ingestion freshness, duplicate content, enrichment SLOs, payment reconciliation, wallet invariant violations, and Telegram delivery failures.
- No production release until critical security, financial, migration, and E2E gates pass.

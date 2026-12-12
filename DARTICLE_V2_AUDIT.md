# Darticle 2.0 Repository Audit (`DARTICLE_V2_AUDIT.md`)

## 1. Executive Summary
Darticle is a Persian-first RTL editorial knowledge intelligence platform tracking influential thinkers, founders, investors, companies, research labs, and venture funds across AI, financial markets, startups, and technology. Version 2.0 completes the separation between static frontend hosting (GitHub Pages `/Darticle_site/`) and the Express + SQLite backend runtime, simplifies the product surface into 6 clear routes, and introduces unified followable entities, private-only multi-network graphs, user `@username` identity, an isolated Super Admin change-approval workflow, and a separated Explore hybrid discovery engine.

## 2. Architecture Audit
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`), RTL layout (`dir="rtl"`), `Vazirmatn` + `Playfair Display` + `JetBrains Mono` typography.
- **Backend**: Node.js + Express (`server.ts`), built-in `node:sqlite` (`DatabaseSync`) with WAL mode and idempotent `ensureColumn` additive migrations (`server/db/schema.ts`), HMAC-SHA256 session cookies (`darticle_session`, `darticle_admin_session`), CSRF protection (`requireCsrfOnMutation`), scrypt salted password hashing, and SSRF validation (`isSafePublicHttpUrl`) before external metadata fetches or Gemini summarization.
- **AI Content Pipeline**: Server-side `@google/genai` integration (`server/services/aiService.ts`) with strict JSON schema output, post-launch watermark enforcement (`2026-12-01T00:00:00Z`), deduplication (`normalizeSourceUrl` + fingerprint), and attribution guardrails (`mentioned` is never promoted as primary author).

## 3. Feature Triage (Preserved / Modified / Removed)
### Preserved & Enhanced
- Bilingual (FA/EN) searchable knowledge base with editorial Persian summaries and original source links.
- Interactive Knowledge Graph supporting Focus, Cluster, Hierarchy, and Path Discovery modes with curved Bezier edges and collision-free labels.
- Unified Entities (`person`, `company`, `research_lab`, `investment_firm`, `fund`, `institution`) with Career & Company Journey SVG Graph, company outcomes (`still_operating | acquired | merged | publicly_listed | shut_down | bankrupt | rebranded | unknown`), and chronological Direct vs Fund Investments timeline.

### Modified
- **Navigation**: Simplified strictly to 6 primary user routes (`Home`, `Explore`, `My World`, `Network`, `Topics`, `User Profile`) with Super Admin isolated behind `?view=admin` / `#admin`.
- **Home vs Explore**: Home is strictly a prioritized feed of followed entities and followed-topic recommendations; Explore uses an independent hybrid discovery formula (`ExploreScore`) with signal-backed reasons and reversible Explore-only `Not Interested`.
- **Personal Networks**: Up to 10 private personal networks per user enforced transactionally in SQLite (`is_public = 0` always).

### Removed
- Collections (`collections`, `collection_items` UI)
- Daily Briefings & Alerts UI
- Multi-person Rankings/Compare matrix view
- Public Personal Network Sharing endpoints/toggles
- General Dislike, Hide Content, and Hide KOL buttons
- Public Contributor Scores & Gamification Badges

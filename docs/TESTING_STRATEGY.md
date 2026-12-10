# Testing Strategy — Darticle (دارتیکل)

## 1. Unit Tests (`server/lib/engine.test.ts`)
Run via `npx --yes tsx --test server/lib/engine.test.ts`. Covers pure deterministic domain invariants:
- Domain-independent personal priority isolation.
- Like neutrality (likes never inflate personal score or editorial rank).
- Exclusion of hidden KOLs and hidden content.
- URL normalization (`utm_*`, `www.`, trailing slashes) and 4-layer deduplication.
- Attribution validation rejecting `mentioned` references.
- Post-launch watermark filtering.
- Summary constraint validation (2–4 sentences, max 3 takeaways).
- Confidence-based publication gates (`published` vs `review` vs `rejected`).
- Missing birth date -> `null` (no fabricated age).
- Bilingual Persian/Arabic/English text search (`matchBilingualText`).
- SSRF URL validation blocking internal/loopback hosts.
- List reordering and deterministic Knowledge Graph layout.

## 2. API, Persistence & Security Integration Tests (`server/routes/api.test.ts`)
Run via `npx --yes tsx --test server/routes/api.test.ts`. Spins up Express against an isolated temporary SQLite DB (`DARTICLE_DB_PATH`):
- Auth boundaries (401/403 on private/admin routes, CSRF rejection).
- User registration, login, and persistent My Universe reordering.
- Public likes vs. strictly private saves (never exposing save count).
- Collection Follow vs. independent private Clone.
- Personal network overlay isolation vs. moderation-approved global relationship.
- Unverified KOL submission, atomic Admin first-run claim, and ingestion guardrails.

## 3. End-to-End Browser Verification
Executed with headless Chromium via `playwright-cli` on `http://localhost:3000` covering desktop (`1440x900`) and mobile (`390x844`) viewports, DOM accessibility snapshots, network status checks, and zero runtime console errors.

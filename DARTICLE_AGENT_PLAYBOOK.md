# DARTICLE_AGENT_PLAYBOOK.md
## Permanent AI Agent Instructions & Editorial Research Standard (Darticle 3.0)

> **Version 3.0 product direction is authoritative.** Read docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md in full before product or engineering work. The original v2.1 research standards remain applicable only where they do not conflict with the Darticle 3.0 rules appended below.

This playbook is the authoritative operational specification for automated research, AI summarization, media provenance, and database persistence across Darticle. Every agent session extending Darticle's knowledge base or summarization engine must follow these rules strictly.

---

## 1. Persian Newsroom Presenter Summarization Standard

Darticle summaries are NOT robotic bullet lists or literal sentence-by-sentence translations. Every summary is written in the voice of a seasoned, authoritative **Persian economic-technology TV newsroom presenter** (inspired by fluent Iranian financial-tech journalism).

### Core Voice & Style Rules
1. **Persian-Native Syntax**: Think and write directly in idiomatic, crisp contemporary Persian (فارسی معیار خبری). Never produce stiff word-for-word English translations ("ترجمه‌زده"). Keep Persian terminology concise and clear; place technical English terms or tickers in parentheses only where genuinely clarifying.
2. **Broadcast Rhythm & Lead-In**:
   - **Lead (`persianTitle`)**: Crisp, accurate editorial headline capturing the core strategic shift or news hook without clickbait exaggeration.
   - **Summary (`persianSummary`)**: Written as a tight 3-part broadcast report:
     1. **What happened (خبر اصلی)**: Immediate news hook in the opening sentence.
     2. **Why it matters (اهمیت راهبردی)**: Capital allocation, competitive moat, AI infrastructure, or macroeconomic implication.
     3. **What follows (پیامد یا نکته کلیدی)**: Concrete signal for founders, investors, or market observers.
3. **Structured Takeaways (`persianTakeaways`)**:
   - Up to 3 distinct, non-overlapping analytical bullets (`bullet_1`, `bullet_2`, `bullet_3`).
   - Each takeaway must carry verifiable signal (metrics, valuations, governance shifts, product milestones, or thesis shifts) rather than vague generalizations.
4. **No Hallucinated Figures**: Every date, round size, equity stake, benchmark, or quote in `persianSummary` and `persianTakeaways` must originate from the inspected primary source text.

### Model & SDK Configuration
- Default Gemini model: `gemini-4-hydrogen` (or `aiConfig.model` configured in `system_settings`).
- Required SDK transport header: `httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }`.
- Prompt builder helper: `buildNewsroomPrompt(input)` in `/server/services/aiService.ts` with `promptVersion: 'darticle-fa-v2.1-newsroom'`.

---

## 2. Investment Research Methodology

Investment data is high-signal financial intelligence. **Never fabricate rounds, valuations, or direct angel checks.**

### Direct vs. Fund vs. Affiliated Attribution Rule
Every investment record MUST explicitly classify its relationship mechanism via `investment_type` and `vehicle_name`:
- `direct` / `angel`: Personal balance-sheet capital or individual angel check (e.g., Reid Hoffman's 2004 angel check in Facebook; Elad Gil's personal angel checks in Stripe/Figma; Peter Thiel's personal Founders check in Facebook).
- `fund_investment`: Capital deployed via a managed venture capital, hedge, or private equity fund where the investor is GP/PM/CIO (e.g., Sequoia Capital, Andreessen Horowitz, Khosla Ventures, Founders Fund, Pershing Square, Coatue, ARK Invest). Always set `vehicle_name` to the fund/firm name.
- `affiliated_firm`: Strategic balance-sheet or corporate M&A/investment executed by an operating conglomerate or corporate entity (e.g., Berkshire Hathaway's Apple/BYD/Occidental stakes, Microsoft's multi-billion strategic OpenAI partnership, Daily Journal Corp's portfolio overseen by Charlie Munger).

### Required Fields & Completeness
- `investor_id`: Valid ID in `persons` table (must exist before insert).
- `company_name` / `company_name_fa` (+ `target_entity_id` when company exists as an org node).
- `investment_date`: ISO year/month/date (`YYYY` or `YYYY-MM` or `YYYY-MM-DD`) when verified.
- `round_or_stage`: Verified stage (`Seed`, `Series A`, `Public Equity`, `Strategic Partnership`, `Buyout`, etc.).
- `investment_type`: `direct`, `angel`, `fund_investment`, or `affiliated_firm`.
- `vehicle_name`: Specific vehicle (e.g., `Berkshire Hathaway`, `Pershing Square Capital Management`, `Initial Capital / Personal Angel`, `Khosla Ventures`).
- `amount_display` & `amount_usd`: Provide **only when publicly disclosed** in SEC 13F filings, company press releases, S-1/10-K filings, or reputable financial reporting. Otherwise keep **`null`** — never guess or estimate hidden check sizes.
- `status`: `active`, `exited`, `ipo`, or `acquired`.
- `verification_status`: `'verified'` (primary source / regulatory filing / credible Tier-1 confirmation), `'unverified'` (secondary unconfirmed claim), or `'disputed'`.
- `source_name` & `source_url`: Specific authoritative reference (e.g., SEC EDGAR, Berkshire Annual Letter, Company Press Release, Wikipedia/Wikimedia verified citations, Tier-1 tech/finance press).

---

## 3. Career History & Relationship Documentation Rules

1. **Preserve Historical Links**: Never delete past executive roles, former funds, or departed founders when updating recent moves (e.g., keep Andreessen Horowitz, OpenAI, Stanford, Google, PayPal, and TCW records alongside current affiliations).
2. **Track Outcomes (`company_outcome`)**: Record verified acquisitions, IPOs, shutdowns, or ongoing private/public status on `career_events` (`Acquired by Microsoft ($26.2B)`, `IPO (NASDAQ: COIN)`, `Independent Public (NASDAQ: NVDA)`).
3. **Evidence-Backed Edges Only**: In `relationships`, connect entities only on documented facts (`co_founded`, `executive_at`, `invested_in`, `board_member`, `affiliated_with`, `mentored`, `partnered_with`). Mark strength (`1–10`) conservatively based on duration and structural importance, and attach `source_url` whenever known.
4. **Community Cluster Restraint**: Do not force weak one-off conference appearances or social media replies into formal network clusters (`PayPal Mafia`, `Berkshire Hathaway`, `OpenAI Network`, etc.).

---

## 4. Profile Image & Visual Asset Rules

1. **Source Priority**:
   1. Official verified corporate / institutional press kits & portraits.
   2. Wikimedia Commons / Wikipedia verified biographical portraits and official organization SVGs/PNGs with clear attribution.
   3. Official verified X (`@handle`) / public CDN portraits only when hotlink-stable or downloaded locally.
2. **Local Mirroring & Binary Verification**:
   - Store verified entity assets under `/public/assets/avatars/<entity-id>.<ext>` and save `/assets/avatars/<entity-id>.<ext>` in `persons.image_url`.
   - Always inspect HTTP response status, MIME type, file size (> 1 KB), and visual appearance (never accidentally keep a generic diagram, wrong namesake portrait, or HTML error page).
3. **Provenance Tracking**: Populate `persons.image_provenance_json` with `sourceUrl`, `license`, and `attribution`.
4. **Honest Fallback**: If no verified portrait exists for an individual or organization, keep `image_url = null`. Never fabricate AI portraits of real living people or attach stock photos. The UI renders crisp initials/monograms gracefully.

---

## 5. Database Persistence & Incremental Checkpoints

1. **Single Source of Truth**: Every discovered investment, career event, relationship edge, and avatar must be persisted inside SQLite (`data/darticle.db`), never hard-coded solely into React components.
2. **Idempotent Migrations (`ensureV2Sync`)**:
   - Production databases retain pre-existing rows, so `ensureSeeded()` does not re-run initial inserts once populated.
   - All incremental research packs (like `/server/db/seedResearch21.ts`) must be idempotently upserted inside `ensureV2Sync()` (`ON CONFLICT DO UPDATE` / safe `INSERT OR IGNORE`).
3. **Research Checkpoints (`research_checkpoints`)**:
   - Track research coverage per `(entity_id, category)` across categories: `investments`, `career`, `relationships`, `profile_image`.
   - Before starting new enrichment passes, query `GET /api/v1/research/checkpoints` to avoid duplicate scraping and resume from `source_cursor`.
   - After persisting verified records, record completion via `POST /api/v1/admin/research/checkpoints` (or seed sync) with accurate `records_added`, `status` (`completed` | `partial` | `needs_review`), and concise `notes`.

---

## 6. Verification Checklist Before Completing Any Research or Code Change

1. Confirm SQLite schema, `ensureV2Sync()`, and `/api/v1/*` endpoints reflect newly persisted records cleanly.
2. Confirm automated tests (`npm test`) cover DB sync idempotency, search normalization, prompt rules, and API routes.
3. Confirm `compile_applet` and `lint_applet` pass cleanly.
4. Visually inspect the rendered application in Chromium (desktop & mobile viewports, LTR/RTL, light & dark modes) with zero console errors.


---

# DARTICLE 3.0 — AUTHORITATIVE PRODUCT AND AGENT EXECUTION RULES

**This section supersedes any conflicting Darticle 2.1 product, onboarding, or audience assumptions above.** The existing editorial, attribution, source-provenance, anti-hallucination, database-persistence, and security standards remain active unless this section explicitly changes them.

The complete implementation contract is maintained in docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md. Every agent session implementing Darticle 3.0 must read that document and this playbook before making changes.

## 7. Universal Audience and Person-First Product Model

Darticle is for people from **all fields and interests**, not only finance, AI, startups, and technology. Do not make a fixed domain selection mandatory during onboarding. The primary new-user action is **«ساخت گروه شخصی»**. Users decide which people matter to them and organize them into arbitrary personal groups.

The current domain values are optional internal metadata and may support ranking/search. They must not limit which people can be added or be presented as the only way to navigate the product. A KOL may have no domain classification and still be a valid, fully supported person.

## 8. Name-Only KOL Addition and Canonical Identity

- The minimum user input is the KOL's name.
- Search canonical people, aliases, transliterations, alternate scripts, and available verified identities.
- When names collide, present concise identity candidates and let the user choose. Never merge on name similarity alone.
- If there is no match, create a minimal pending profile/request and enqueue enrichment. Do not make the user fill a long form.
- Adding a KOL to any personal group automatically follows the canonical person.
- Separate group membership from global follow state so removal from one group does not accidentally unfollow a person still present in another group.
- A KOL has one canonical profile and one shared content corpus, irrespective of how many users/groups contain that KOL.

## 9. Global-Once Content Ingestion

Run source discovery, fetching, attribution validation, summarization, and deduplication once per canonical person/source item. Reuse the same canonical content_items across all relevant users. Never download or summarize one person's content separately for each group or user.

All source, copyright, licensing, confidence, and attribution requirements in this playbook remain mandatory. The same content tabs and evidence standards must apply to both editorial KOLs and user-requested KOLs.

**Editorial voice update:** Keep Persian output concise, clear, and source-faithful, but adapt the style to the actual subject. Do not force finance/economics framing onto medicine, law, science, art, culture, history, sport, or other fields.

## 10. Group Entitlements and Explore Groups

- Free plan: maximum 3 personal groups and 10 KOLs in each group.
- Free plan: no Darticle Telegram API key.
- Pro users may explicitly publish/share their own groups in «اکسپلور حوزه‌ها».
- Explore Groups includes team-curated groups and opted-in public Pro groups; default popularity sorting is based on valid unique likes.
- Keep private groups private. Public sharing is opt-in and must preview what becomes public.
- Other users should be able to preview and follow a public group or clone it into an independent copy. Document the difference.
- Apply group quotas, Pro entitlements, ownership checks, and anti-abuse controls on the server, not just in the UI.
- Do not destroy existing users' records when new Free quotas are deployed; define a grandfathering or upgrade path.

## 11. Analytical Home and Personalization Reset

Home / Analytical Home must surface the user's custom groups and the KOLs followed through them, alongside useful group recommendations.

A user settings action must reset inferred interests learned from browsing, explore behavior, and likes. It must not delete follows, groups, group memberships, likes, saves, account profile, Telegram settings, or financial records. Use a reset timestamp/generation so pre-reset interactions are ignored when computing future interest scores, while original likes remain intact.

Keep explicit follows, group membership, likes/saves, editorial rankings, popularity, and inferred interests as separate data concepts.

## 12. Telegram, Darticle API Credentials, and Delivery

- Telegram delivery entitlement price: 449,000 Toman per 30 days (4,490,000 Rial internally if storing Rial).
- A Free user must not receive a Darticle Telegram API key. Enforce this on the server.
- Do not confuse a user's Darticle API credential with the Telegram BotFather token. BotFather credentials remain server secrets.
- Generate a high-entropy credential after verified payment; display raw key once; store only a secure hash; support expiry, rotation, and revocation.
- Users send the Darticle key to @Darticle_ir_BOT in a private chat to link their Telegram account. Do not log or echo the key.
- Users choose delivery windows/times and timezone in the website.
- Prefer website-to-bot delivery: ingest and summarize content globally once, then let a scheduler select cached eligible items and send digests. Do not run an LLM agent for every user or each delivery.
- Delivery must be deduplicated, retryable, logged, and subject to quiet hours, user preferences, entitlement expiry, and Telegram rate limits.

## 13. SEP, Wallet, and Referral Financial Rules

- Integrate SEP only with the exact merchant documentation and credentials provided. Never guess endpoint paths, signatures, terminal data, or callback protocol. Never trust the browser redirect; verify payments server-to-server.
- Store money as integer Rial. Display Toman explicitly. 449,000 Toman = 4,490,000 Rial; 100,000 Toman = 1,000,000 Rial.
- Wallet must use an immutable ledger and atomic DB transactions. Separate verified cash funds from promotional credits.
- Withdrawable cash must not exceed verified net cash deposits less cash-funded spending, completed withdrawals, fees, and reserved withdrawals. Promo/referral credits are never withdrawable.
- No negative balances, duplicate payment credits, duplicate referral rewards, or non-idempotent callbacks.
- The user's immutable high-entropy user ID is also the referral code. Display it and a shareable referral link in the account profile.
- A qualifying referred new user receives 100,000 Toman promotional Darticle credit, usable only on the platform and never withdrawable. Issue once, after configured eligibility/anti-abuse checks.
- Do not claim legal approval. Flag stored-value, refund, withdrawal, payment, or compliance questions that need provider/legal confirmation.

## 14. KOL Research Jobs: Three-Hour Target Without O(N²) Graph Scans

Every newly added KOL (team- or user-added) must enter the same background enrichment pipeline. Create the profile shell immediately; enrich biography, career path, and image asynchronously. Target completion for core biography and relationship research within three hours under normal source/worker availability. Show statuses and failures honestly.

**Never compare the new KOL against every KOL in the database.** Generate a bounded candidate set using indexes and cheap structured signals: shared organizations, roles/career events, documented co-founding/investment/advisory links, co-authored/interview evidence, communities, content/topic overlap, local graph neighborhoods, and optional embeddings. Score candidates deterministically, run expensive AI verification only on a bounded top-K set, batch work, cache evidence fingerprints, and update only the new KOL's local graph neighborhood.

Every accepted relationship needs a source URL/source record, relationship type, confidence, provenance, and status. Shared industry or topic alone is not a relationship. Preserve the separation between the global evidence-backed graph and personal graph overlays.

Use persistent jobs, checkpoints, bounded concurrency, provider rate limits, retries/backoff, dead-letter visibility, idempotency keys, and resume-on-restart behavior. Reuse existing research_checkpoints and project research infrastructure where practical.

## 15. Like/Save Scroll Regression

The Darticle 2.1 bug where liking or saving content jumps the feed to the top is a release-blocking regression. Inspect the actual React tree, handler flow, parent keys, routing, history updates, and feed refetch behavior. Fix the cause, not just the symptom. A like/save action must update one card without remounting the entire feed and must preserve scroll position, filters, and feed cursor. Preserve intentional scroll-to-top when navigating to a genuinely new route/profile. Add browser regression tests on desktop and mobile.

## 16. Required Agent Workflow for Darticle 3.0

1. Read this playbook and docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md in full. Also read the original AI Studio master prompt under public/assets/aistudio/ and the current README, product spec, roadmap, API docs, schema docs, security docs, and relevant source files.
2. Audit before coding. Mark each requirement as implemented, partial, absent, or blocked. Verify the real schema and migrations; do not infer current behavior from old documentation alone.
3. Preserve existing data and working functionality. Prefer additive, idempotent migrations and extension of existing tables/services over parallel subsystems.
4. Make a phased implementation plan with dependencies, migration risks, API contracts, UI flows, acceptance criteria, and tests.
5. Use creative product and engineering judgment. Challenge weak assumptions, identify better approaches, and explain trade-offs. Do not silently omit any explicit requirement.
6. Implement complete vertical slices (UI + API + DB + authorization + background work + tests), not decorative or mocked UI.
7. Run relevant unit, integration, migration, security, and end-to-end tests after each phase. Test with a copy of existing data, never wipe production data to make a migration pass.
8. Do not claim SEP payments, Telegram delivery, AI research, biography, image, or graph functionality is complete unless the actual provider/worker/integration ran and evidence is available.
9. Report exact files changed, migrations, endpoints, background workers, tests executed/results, unresolved blockers, required external credentials, and remaining risks.
10. Do not deploy or merge a risky financial/security change without the relevant release gates.


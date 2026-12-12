# DARTICLE_AGENT_PLAYBOOK.md
## Permanent AI Agent Instructions & Editorial Research Standard (Darticle 2.1)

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

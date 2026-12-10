# Darticle (دارتیکل) — Persian AI Knowledge & KOL Intelligence Platform

Darticle is a Persian-first (`fa`, RTL), source-preserving knowledge intelligence platform that curates, structures, summarizes, and connects insights from 180+ Key Opinion Leaders (KOLs) across **Financial Markets**, **Artificial Intelligence**, and **Startups & Entrepreneurship**.

## Key Implemented Capabilities

- **Source-First Explore & Personalized Feed (`برای شما` / `جدیدترین` / `محبوب‌ترین`)**: Preserves original English titles and canonical source URLs while delivering concise 2–4 sentence Persian summaries, up to 3 key takeaways, optional bilingual terminology, and video timestamps.
- **KOL Directory & Rich Provenance Profiles**: Verified catalog of 183 real KOLs across finance, AI, and startups plus user-submitted unverified profiles. Missing biographical or financial fields explicitly display `یافت نشد` (never fabricated), and public net-worth values carry provenance records.
- **My Universe (Domain-Independent Rankings)**: Personal lists per domain (`هوش مصنوعی من`, `بازارهای مالی من`, `استارتاپ‌های من`, or custom lists) where reordering is strictly isolated per domain and separate from global editorial rankings.
- **Knowledge Graph & Personal Overlay**: Interactive SVG network graph separating verified global relationships (with evidence links) from private personal overlay nodes/edges and moderation-gated global relationship proposals.
- **Topics & Consensus vs. Disagreement**: Hierarchical topic pages aggregating direct statements (`بیانیه مستقیم`) vs. syntheses across KOLs.
- **Collections (Follow vs. Clone)**: Follow curated collections for live updates or clone them into independent private editable copies.
- **Briefings & Alerts**: Daily/weekly intelligence briefings and user-managed keyword/entity alerts.
- **Admin Control Center**: Protected by `ADMIN_PASSCODE` or atomic first-run passcode claim (`scrypt`), featuring KOL verification, moderation queue, source health toggles, ranking weight tuning, AI prompt/threshold configuration, and live Gemini content ingestion (`gemini-4-hydrogen` via `@google/genai`).

## Running Locally

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

### Optional Environment Variables (`.env`)

- `GEMINI_API_KEY`: Enables live server-side Gemini summarization in the Admin Panel (`/api/v1/admin/content/ingest`). Curated seeded content works out-of-the-box without a key.
- `ADMIN_PASSCODE`: Optional preset admin passcode. When omitted, the Admin Panel offers an atomic first-run passcode claim flow.
- `SESSION_SECRET`: Optional HMAC signing secret for session cookies/tokens.

## Verification & Testing

```bash
npx --yes tsx --test server/lib/engine.test.ts server/routes/api.test.ts
npm run lint
npm run build
```

## Documentation Index (`/docs`)

- [`PRODUCT_SPECIFICATION.md`](./docs/PRODUCT_SPECIFICATION.md)
- [`SYSTEM_ARCHITECTURE.md`](./docs/SYSTEM_ARCHITECTURE.md)
- [`DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md)
- [`API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)
- [`CONTENT_INGESTION_ARCHITECTURE.md`](./docs/CONTENT_INGESTION_ARCHITECTURE.md)
- [`AI_PROCESSING_ARCHITECTURE.md`](./docs/AI_PROCESSING_ARCHITECTURE.md)
- [`KNOWLEDGE_GRAPH_DESIGN.md`](./docs/KNOWLEDGE_GRAPH_DESIGN.md)
- [`RANKING_METHODOLOGY.md`](./docs/RANKING_METHODOLOGY.md)
- [`SECURITY_AND_PRIVACY.md`](./docs/SECURITY_AND_PRIVACY.md)
- [`TESTING_STRATEGY.md`](./docs/TESTING_STRATEGY.md)
- [`IMPLEMENTATION_ROADMAP.md`](./docs/IMPLEMENTATION_ROADMAP.md)
- [`OPERATIONS_GUIDE.md`](./docs/OPERATIONS_GUIDE.md)
- [`KNOWN_LIMITATIONS.md`](./docs/KNOWN_LIMITATIONS.md)
- [`PRODUCT_IDEAS_AND_INNOVATIONS.md`](./docs/PRODUCT_IDEAS_AND_INNOVATIONS.md)

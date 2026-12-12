# Darticle (دارتیکل) — A Person-First Knowledge & Intelligence Platform

Darticle is a Persian-first (fa, RTL) knowledge and intelligence platform for **people from every field and interest**. It helps each user build a personal information space around the people they choose, then discovers, verifies, summarizes, and connects those people's public articles, posts, interviews, and ideas.

Darticle is not limited to finance, AI, startups, or technology. Those may remain useful optional metadata areas, but users are not required to choose a predefined domain. The central experience is **personal groups → selected people → shared source-backed content → knowledge and relationships**.

## Product direction — Darticle 3.0

- **Personal groups first**: Users create groups with names of their choice and add KOLs by searching names. A KOL does not need a predefined domain.
- **Name-first KOL discovery**: Ambiguous names are disambiguated with candidate identities; unknown names can be submitted with only a name and enriched asynchronously.
- **One canonical person and content corpus**: Each KOL and each source item is stored/processed once globally and reused by all groups and users.
- **Universal audience**: The product can support science, medicine, arts, education, history, sports, law, design, finance, technology, and any other field.
- **Explore Groups**: Team-curated groups and explicitly shared Pro-user groups are discoverable and sorted by valid likes.
- **Home / Analytical Home**: Surfaces the user's own groups, followed people, and new content.
- **Evidence-backed enrichment**: Biography, career timeline, photos, and KOL relationships are researched asynchronously with provenance and bounded-cost candidate generation.
- **Optional Telegram delivery**: A paid 30-day Darticle credential connects users to @Darticle_ir_BOT; the site schedules preprocessed content digests.
- **Financial safety**: SEP payment verification, ledger-based wallet accounting, non-withdrawable referral credit, and strict withdrawal limits.
- **Privacy and control**: Users can reset inferred interest signals without losing follows, groups, likes, or saves.

The authoritative implementation requirements are in [docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md](./docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md). Agent-specific rules are in [DARTICLE_AGENT_PLAYBOOK.md](./DARTICLE_AGENT_PLAYBOOK.md).

## Current technology baseline

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Vite.
- **Backend**: Express on Node.js.
- **Database**: SQLite via node:sqlite, WAL mode, foreign keys enabled.
- **AI processing**: Server-side @google/genai; secrets must never be exposed to the browser.
- **Architecture principle**: Preserve existing useful code and data; extend the current stack unless an evidence-based audit justifies a change.

## Running locally

    npm install
    npm run dev

The Express + Vite server runs on http://localhost:3000.

### Environment variables

See .env.example. Values such as Gemini credentials, SEP merchant credentials, Telegram BotFather token, session secrets, and admin secrets must remain server-side. Never commit production secrets.

## Verification & testing

    npm test
    npm run lint
    npm run build

Run migration and integration tests against an isolated copy of existing data. Never delete production data to make tests pass.

## Documentation index

- [DARTICLE_AGENT_PLAYBOOK.md](./DARTICLE_AGENT_PLAYBOOK.md) — permanent agent research, provenance, and implementation rules.
- [docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md](./docs/DARTICLE_3_0_IMPLEMENTATION_SPEC.md) — authoritative Darticle 3.0 product and engineering requirements.
- [docs/PRODUCT_SPECIFICATION.md](./docs/PRODUCT_SPECIFICATION.md) — concise product specification.
- [docs/SYSTEM_ARCHITECTURE.md](./docs/SYSTEM_ARCHITECTURE.md) — current application architecture.
- [docs/DATABASE_SCHEMA.md](./docs/DATABASE_SCHEMA.md) — current database schema overview.
- [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) — current API contracts.
- [docs/CONTENT_INGESTION_ARCHITECTURE.md](./docs/CONTENT_INGESTION_ARCHITECTURE.md) — ingestion and deduplication.
- [docs/AI_PROCESSING_ARCHITECTURE.md](./docs/AI_PROCESSING_ARCHITECTURE.md) — server-side AI processing and quality gates.
- [docs/KNOWLEDGE_GRAPH_DESIGN.md](./docs/KNOWLEDGE_GRAPH_DESIGN.md) — graph provenance and personal/global isolation.
- [docs/SECURITY_AND_PRIVACY.md](./docs/SECURITY_AND_PRIVACY.md) — security and privacy invariants.
- [docs/TESTING_STRATEGY.md](./docs/TESTING_STRATEGY.md) — current testing strategy.
- [docs/IMPLEMENTATION_ROADMAP.md](./docs/IMPLEMENTATION_ROADMAP.md) — implementation phases.
- [docs/OPERATIONS_GUIDE.md](./docs/OPERATIONS_GUIDE.md) — operational guidance.
- [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md) — verified implementation gaps and limitations.
- [docs/PRODUCT_IDEAS_AND_INNOVATIONS.md](./docs/PRODUCT_IDEAS_AND_INNOVATIONS.md) — future opportunities.


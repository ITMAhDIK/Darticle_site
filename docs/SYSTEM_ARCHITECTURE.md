# System Architecture — Darticle (دارتیکل)

## 1. High-Level Stack
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons, compiled via Vite (`@vitejs/plugin-react`, `@tailwindcss/vite`).
- **Backend Server**: Express (`server.ts`) running on port `3000`, mounting `vite.middlewares` in development and serving `dist/` static assets in production.
- **Database**: Embedded SQLite via Node.js native `node:sqlite` (`DatabaseSync`) with WAL journaling (`PRAGMA journal_mode = WAL`) and foreign key enforcement (`PRAGMA foreign_keys = ON`).
- **AI Processing**: Server-side `@google/genai` SDK using `gemini-4-hydrogen` with structured JSON `responseSchema` output.
- **Pure Domain Engine**: Decoupled deterministic business logic in `server/lib/engine.ts` shared across routes and unit tests.

## 2. Module Boundaries

| Layer | Location | Responsibilities |
| :--- | :--- | :--- |
| Entry & Static/Vite | `/server.ts` | Bootstraps DB seed (`ensureSeeded`), auth context, CSRF guard, `/api/v1` and `/api/v1/admin` routers, Vite middleware. |
| Pure Engine | `/server/lib/engine.ts` | Personal feed scoring, URL normalization, content fingerprinting, attribution validation, watermark checks, summary validation, SSRF URL guard, deterministic graph layout, list reordering. |
| Data Layer | `/server/db/schema.ts`, `init.ts`, `queries.ts`, `seedData.ts`, `seedContent.ts` | Schema DDL, WAL setup, idempotent initial seeding of 183 KOLs, 20 orgs, 14 topics, 20 relationships, 12 curated items, 3 collections. |
| Auth & CSRF | `/server/middleware/auth.ts` | `scrypt` password hashing, HMAC-SHA256 tokens, `HttpOnly`/`Partitioned` cookies + Bearer tokens, Origin/`X-Requested-With` CSRF guard. |
| AI & Fetch Service | `/server/services/aiService.ts` | SSRF-guarded URL metadata fetcher (`fetchUrlMetadataSafe`) and Gemini summarization pipeline (`runAiContentPipeline`). |
| Frontend Views | `/src/components/*` | Modular RTL screens (`ExploreView`, `PeopleDirectoryView`, `PersonProfileView`, `MyUniverseView`, `NetworkView`, `TopicsView`, `RankingsCompareView`, `CollectionsView`, `BriefingsAlertsView`, `MyActivityView`, `AdminPanelView`). |

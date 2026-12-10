# Product Specification — Darticle (دارتیکل)

## 1. Vision & Scope
Darticle serves Persian-speaking investors, founders, AI researchers, and analysts who follow global intellectual leaders without having time to monitor fragmented X/Twitter threads, long-form essays, shareholder letters, podcasts, and interviews.

## 2. Core Product Invariants
1. **Source-First Attribution**: Every summarized item stores and renders the original title, original language indicator, canonical URL (`nofollow noopener noreferrer`), and explicit attribution role (`author`, `co_author`, `interview_guest`, `podcast_guest`). Mere third-party mentions (`mentioned`) are rejected from profile feeds.
2. **No Historical Backfill**: Content ingestion enforces a launch watermark (`2026-12-01T00:00:00Z`). Pre-launch historical archives are not backfilled into the feed.
3. **Concise Persian Summaries**: Summaries strictly target 2–4 concise Persian sentences, maximum 3 key takeaways, optional terminology explanations, and optional video/podcast timestamps.
4. **Strict Separation of Rankings**:
   - **Global Editorial Ranks**: Maintained by editors per domain (`finance`, `ai`, `startups`, `technology`).
   - **Personal Universe Ranks**: Maintained per user and per domain (`user_universes` + `user_universe_items`).
   - **Public Likes (`content_likes`)**: Public popularity signal only; never alters editorial rank or personal score.
   - **Private Saves (`content_saves`)**: Strictly private to the user; global save counts are never exposed.
5. **Knowledge Graph Isolation**: Global verified relationships (`relationships`) are strictly separate from personal user overlays (`user_network_overlays`). Proposals to add global relationships enter `moderation_items` and never award contributor points or badges.
6. **Verified vs. Unverified Profiles & Anti-Fabrication**: Unverified KOLs created by users are labeled explicitly (`پروفایل تاییدنشده`). Missing biographical fields (`birthDate`, `netWorthUsdBillions`, `nationality`) display `یافت نشد` rather than invented placeholders.
7. **Monetization-Ready Schema**: `users.plan_tier` (`free` | `pro` | `enterprise`) is modeled in SQLite with paid gates deferred.
8. **Bilingual RTL UX & Dual Theme**: Full `dir="rtl"` Vazirmatn interface with light ("Archival Warm Paper" `#F9F7F3`) and dark ("Obsidian Intelligence" `#0B0F17`) themes.

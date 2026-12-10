# Content Ingestion Architecture — Darticle (دارتیکل)

## 1. Ingestion Principles
- **Post-Launch Watermark Enforcement**: Implemented in `isPostWatermarkEligible` (`server/lib/engine.ts`). Every ingested document's `publishedAt` timestamp must be on or after the launch watermark (`2026-12-01T00:00:00Z`).
- **Source-Specific Identity & URL Normalization**: `normalizeSourceUrl` strips `www.`, tracking query parameters (`utm_*`, `ref`, `fbclid`, `gclid`, `mc_*`), fragments, and trailing slashes to construct stable deduplication keys.
- **Defensive Multi-Layer Deduplication**: `isDuplicateContent` checks `(1)` `sourceSpecificId`, `(2)` normalized `canonicalUrl`, `(3)` content SHA-256 fingerprint, and `(4)` normalized `(authorId + originalTitle)` pair.
- **Strict Attribution Validation**: `isValidPersonAttribution` permits `author`, `co_author`, `interview_guest`, `podcast_guest`, and `featured_speaker`, while explicitly blocking `mentioned` so passing third-party citations never pollute a KOL's primary corpus.
- **SSRF Protection**: `isSafePublicHttpUrl` blocks non-HTTP(S) schemes, `localhost`, `.local`, IPv4 private/loopback/link-local ranges (`10/8`, `127/8`, `169.254/16`, `172.16/12`, `192.168/16`), and IPv6 local addresses before any outbound fetch in `fetchUrlMetadataSafe`.
- **Limited-Metadata Flagging**: When only short metadata (`< 180` chars or `< 300` chars extracted from HTML) is available, `limitedMetadataOnly` is stored as `true` and lowers `extractionQuality` confidence so the item triggers editorial review if needed.

## 2. Source Registry (`sources` table)
Each tracked feed stores `source_type` (`rss`, `podcast`, `youtube`, `x_account`, `substack`), `poll_interval_hours`, `activation_watermark_date`, `status` (`active` | `paused`), `discovered_count`, `success_rate`, and `last_error`.

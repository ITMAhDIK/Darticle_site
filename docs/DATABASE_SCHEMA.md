# Database Schema — Darticle (دارتیکل)

SQLite database located at `data/darticle.db` (overridable via `DARTICLE_DB_PATH` for isolated tests). Managed in `server/db/schema.ts`.

## Core Tables

- **`users`**: `id`, `email` (UNIQUE), `display_name`, `password_hash` (`salt:scrypt`), `role` (`user`|`admin`|`system`), `language_pref`, `onboarding_completed`, `briefing_frequency`, `plan_tier`, `created_at`.
- **`user_interests`**: `(user_id, interest_slug)` composite PK.
- **`persons`**: `id`, `slug` (UNIQUE), `name`, `name_fa`, `aliases_json`, `title`, `title_fa`, `short_bio_fa`, `domains_json`, `roles_json`, `strategies_json`, `communities_json`, `organizations_json`, `birth_date`, `nationality`, `net_worth_usd_billions`, `net_worth_provenance_json`, `career_start_year`, `investment_experience_years`, `official_website`, `social_accounts_json`, `verification_status` (`verified`|`unverified`|`rejected`), `created_by_user_id`, `editorial_ranks_json`, `investment_profile_json`, `beliefs_timeline_json`, `created_at`.
- **`organizations`** & **`communities`**: Institutional entities and intellectual cohorts.
- **`topics`**: Hierarchical taxonomy (`parent_id`, `slug`, `name_en`, `name_fa`, `domain`, `related_topic_ids_json`).
- **`content_items`**: `id`, `canonical_url` (UNIQUE), `normalized_url`, `source_specific_id`, `fingerprint`, `content_type`, `original_title`, `persian_title`, `original_language`, `persian_summary`, `key_takeaways_json`, `terminology_json`, `timestamps_json`, `published_at`, `ingested_at`, `author_id` (FK `persons`), `attribution_role`, `domains_json`, `topic_ids_json`, `organization_ids_json`, `confidence_score`, `confidence_dimensions_json`, `limited_metadata_only`, `publication_status` (`published`|`review`|`rejected`), `model_version`, `prompt_version`.
- **`content_summary_versions`**: Historical revision tracking for regenerated summaries.
- **Interactions**:
  - `content_likes (user_id, content_id)` — public like count only.
  - `content_saves (user_id, content_id)` — strictly private bookmarks.
  - `content_views (user_id, content_id, viewed_at)` — reading history.
  - `content_feedback (user_id, content_id, feedback_type)` — `not_interested` | `hidden`.
  - `hidden_people (user_id, person_id)` — per-user KOL muting.
- **Personalization & Curations**:
  - `user_universes` & `user_universe_items (universe_id, person_id, rank_order, personal_tags_json)` — domain-independent rankings.
  - `collections` & `collection_followers` — supports live following (`collection_followers`) and independent cloning (`cloned_from_id`).
- **Knowledge Graph & Positions**:
  - `relationships` — verified global edges with `evidence_source`, `evidence_url`, `confidence`.
  - `user_network_overlays` — per-user private `added_nodes_json`, `added_edges_json`, `removed_edge_ids_json`, `node_positions_json`.
  - `topic_positions` — stance, summary, evidence quote, and direct statement flag per KOL/topic.
- **Operations & Governance**:
  - `user_alerts`, `sources`, `moderation_items`, `ranking_configs`, `system_settings`, `admin_audit_logs`.

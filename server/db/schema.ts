import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

let dbInstance: DatabaseSync | null = null;
let currentDbPath: string | null = null;

export function getDb(): DatabaseSync {
  const targetPath = process.env.DARTICLE_DB_PATH
    ? path.resolve(process.env.DARTICLE_DB_PATH)
    : path.join(path.resolve(process.cwd(), 'data'), 'darticle.db');

  if (dbInstance && currentDbPath === targetPath) return dbInstance;
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore
    }
    dbInstance = null;
  }

  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  applyMigrations(db);
  dbInstance = db;
  currentDbPath = targetPath;
  return db;
}

export function closeDbForTests(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore
    }
    dbInstance = null;
    currentDbPath = null;
  }
}

export function applyMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user', -- 'user' | 'admin'
      language_pref TEXT NOT NULL DEFAULT 'fa',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      briefing_frequency TEXT NOT NULL DEFAULT 'daily',
      plan_tier TEXT NOT NULL DEFAULT 'free',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_interests (
      user_id TEXT NOT NULL,
      interest_slug TEXT NOT NULL,
      PRIMARY KEY (user_id, interest_slug),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS persons (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      title TEXT NOT NULL,
      title_fa TEXT NOT NULL,
      short_bio_fa TEXT NOT NULL,
      domains_json TEXT NOT NULL DEFAULT '[]',
      roles_json TEXT NOT NULL DEFAULT '[]',
      strategies_json TEXT NOT NULL DEFAULT '[]',
      communities_json TEXT NOT NULL DEFAULT '[]',
      organizations_json TEXT NOT NULL DEFAULT '[]',
      birth_date TEXT,
      nationality TEXT,
      net_worth_usd_billions REAL,
      net_worth_provenance_json TEXT,
      career_start_year INTEGER,
      investment_experience_years INTEGER,
      official_website TEXT,
      social_accounts_json TEXT NOT NULL DEFAULT '{}',
      verification_status TEXT NOT NULL DEFAULT 'verified', -- 'verified' | 'unverified' | 'rejected'
      created_by_user_id TEXT,
      editorial_ranks_json TEXT NOT NULL DEFAULT '{}',
      investment_profile_json TEXT,
      beliefs_timeline_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_persons_verification ON persons(verification_status);

    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      org_type TEXT NOT NULL,
      domain TEXT NOT NULL,
      description_fa TEXT NOT NULL,
      website TEXT
    );

    CREATE TABLE IF NOT EXISTS communities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      description_fa TEXT NOT NULL,
      domain TEXT NOT NULL,
      member_person_ids_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name_en TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      parent_id TEXT,
      domain TEXT NOT NULL,
      description_fa TEXT NOT NULL,
      related_topic_ids_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      canonical_url TEXT NOT NULL UNIQUE,
      normalized_url TEXT NOT NULL,
      source_specific_id TEXT NOT NULL,
      fingerprint TEXT NOT NULL,
      content_type TEXT NOT NULL,
      original_title TEXT NOT NULL,
      persian_title TEXT NOT NULL,
      original_language TEXT NOT NULL DEFAULT 'en',
      persian_summary TEXT NOT NULL,
      key_takeaways_json TEXT NOT NULL DEFAULT '[]',
      terminology_json TEXT NOT NULL DEFAULT '[]',
      timestamps_json TEXT NOT NULL DEFAULT '[]',
      published_at TEXT NOT NULL,
      ingested_at TEXT NOT NULL,
      author_id TEXT NOT NULL,
      attribution_role TEXT NOT NULL,
      domains_json TEXT NOT NULL DEFAULT '[]',
      topic_ids_json TEXT NOT NULL DEFAULT '[]',
      organization_ids_json TEXT NOT NULL DEFAULT '[]',
      confidence_score REAL NOT NULL DEFAULT 0.9,
      confidence_dimensions_json TEXT NOT NULL DEFAULT '{}',
      limited_metadata_only INTEGER NOT NULL DEFAULT 0,
      publication_status TEXT NOT NULL DEFAULT 'published',
      model_version TEXT NOT NULL DEFAULT 'gemini-4-hydrogen',
      prompt_version TEXT NOT NULL DEFAULT 'v1.0',
      FOREIGN KEY (author_id) REFERENCES persons(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_content_published ON content_items(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_content_author ON content_items(author_id);
    CREATE INDEX IF NOT EXISTS idx_content_status ON content_items(publication_status);

    CREATE TABLE IF NOT EXISTS content_summary_versions (
      id TEXT PRIMARY KEY,
      content_id TEXT NOT NULL,
      persian_summary TEXT NOT NULL,
      key_takeaways_json TEXT NOT NULL,
      model_version TEXT NOT NULL,
      prompt_version TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_likes (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_saves (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_views (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_feedback (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      feedback_type TEXT NOT NULL, -- 'not_interested' | 'hidden'
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content_items(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hidden_people (
      user_id TEXT NOT NULL,
      person_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, person_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (person_id) REFERENCES persons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_universes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      domain TEXT NOT NULL DEFAULT 'general',
      is_public INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_universe_items (
      universe_id TEXT NOT NULL,
      person_id TEXT NOT NULL,
      rank_order INTEGER NOT NULL,
      personal_tags_json TEXT NOT NULL DEFAULT '[]',
      PRIMARY KEY (universe_id, person_id),
      FOREIGN KEY (universe_id) REFERENCES user_universes(id) ON DELETE CASCADE,
      FOREIGN KEY (person_id) REFERENCES persons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 1,
      tags_json TEXT NOT NULL DEFAULT '[]',
      person_ids_json TEXT NOT NULL DEFAULT '[]',
      topic_ids_json TEXT NOT NULL DEFAULT '[]',
      cloned_from_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS collection_followers (
      user_id TEXT NOT NULL,
      collection_id TEXT NOT NULL,
      followed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, collection_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS relationships (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      relationship_type TEXT NOT NULL,
      relationship_label_fa TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed', -- 'confirmed' | 'documented' | 'inferred'
      evidence_source TEXT,
      evidence_url TEXT,
      start_date TEXT,
      end_date TEXT,
      confidence REAL NOT NULL DEFAULT 0.9,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_network_overlays (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 0,
      added_nodes_json TEXT NOT NULL DEFAULT '[]',
      added_edges_json TEXT NOT NULL DEFAULT '[]',
      removed_edge_ids_json TEXT NOT NULL DEFAULT '[]',
      node_positions_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS topic_positions (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      person_id TEXT NOT NULL,
      stance TEXT NOT NULL,
      summary_fa TEXT NOT NULL,
      evidence_quote TEXT NOT NULL,
      source_title TEXT NOT NULL,
      source_url TEXT NOT NULL,
      published_at TEXT NOT NULL,
      is_direct_statement INTEGER NOT NULL DEFAULT 1,
      confidence REAL NOT NULL DEFAULT 0.9,
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
      FOREIGN KEY (person_id) REFERENCES persons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      keyword TEXT,
      is_paused INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source_type TEXT NOT NULL,
      url TEXT NOT NULL,
      person_id TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      poll_interval_hours INTEGER NOT NULL DEFAULT 4,
      activation_watermark_date TEXT NOT NULL,
      last_polled_at TEXT,
      next_poll_at TEXT,
      discovered_count INTEGER NOT NULL DEFAULT 0,
      success_rate REAL NOT NULL DEFAULT 1.0,
      last_error TEXT
    );

    CREATE TABLE IF NOT EXISTS moderation_items (
      id TEXT PRIMARY KEY,
      item_type TEXT NOT NULL,
      title TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      submitted_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ranking_configs (
      id TEXT PRIMARY KEY,
      domain TEXT NOT NULL UNIQUE,
      topic_relevance_weight REAL NOT NULL,
      personal_priority_weight REAL NOT NULL,
      editorial_priority_weight REAL NOT NULL,
      content_quality_weight REAL NOT NULL,
      recency_weight REAL NOT NULL,
      interest_match_weight REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);
}

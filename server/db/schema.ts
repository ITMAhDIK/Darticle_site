import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let dbInstance: DatabaseSync | null = null;
let currentDbPath: string | null = null;

export function getDbPath(): string {
  return process.env.DARTICLE_DB_PATH || path.resolve(process.cwd(), 'data', 'darticle.db');
}

export function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function applyMigrations(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT,
      username_lower TEXT,
      display_name TEXT NOT NULL,
      bio_fa TEXT,
      avatar_url TEXT,
      is_public_profile INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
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
      slug TEXT UNIQUE NOT NULL,
      entity_type TEXT NOT NULL DEFAULT 'person',
      name TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      title TEXT NOT NULL,
      title_fa TEXT NOT NULL,
      short_bio_fa TEXT NOT NULL,
      life_story_fa TEXT,
      career_summary_fa TEXT,
      education_json TEXT NOT NULL DEFAULT '[]',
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
      x_numeric_id TEXT,
      image_url TEXT,
      image_provenance_json TEXT,
      founded_date TEXT,
      headquarters TEXT,
      founders_json TEXT NOT NULL DEFAULT '[]',
      products_json TEXT NOT NULL DEFAULT '[]',
      funding_history_json TEXT NOT NULL DEFAULT '[]',
      acquisitions_json TEXT NOT NULL DEFAULT '[]',
      research_areas_json TEXT NOT NULL DEFAULT '[]',
      major_models_json TEXT NOT NULL DEFAULT '[]',
      org_status TEXT,
      source_links_json TEXT NOT NULL DEFAULT '[]',
      verification_status TEXT NOT NULL DEFAULT 'verified',
      created_by_user_id TEXT,
      editorial_ranks_json TEXT NOT NULL DEFAULT '{}',
      investment_profile_json TEXT,
      beliefs_timeline_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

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

    CREATE TABLE IF NOT EXISTS career_events (
      id TEXT PRIMARY KEY,
      entity_id TEXT NOT NULL,
      organization_id TEXT,
      organization_name TEXT NOT NULL,
      organization_name_fa TEXT NOT NULL,
      role_title TEXT NOT NULL,
      role_title_fa TEXT NOT NULL,
      relationship_role TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      is_current INTEGER NOT NULL DEFAULT 0,
      company_outcome TEXT NOT NULL DEFAULT 'unknown',
      outcome_note_fa TEXT,
      summary_fa TEXT,
      source_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS investments (
      id TEXT PRIMARY KEY,
      investor_entity_id TEXT NOT NULL,
      target_entity_id TEXT,
      target_name TEXT NOT NULL,
      target_name_fa TEXT NOT NULL,
      investment_date TEXT NOT NULL,
      investment_type TEXT NOT NULL DEFAULT 'direct',
      vehicle_name TEXT,
      round_or_stage TEXT,
      amount_display TEXT,
      status TEXT NOT NULL DEFAULT 'unknown',
      source_name TEXT,
      source_url TEXT,
      notes_fa TEXT,
      verification_status TEXT NOT NULL DEFAULT 'verified'
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      parent_id TEXT,
      domain TEXT NOT NULL,
      description_fa TEXT NOT NULL,
      related_topic_ids_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS content_items (
      id TEXT PRIMARY KEY,
      canonical_url TEXT UNIQUE NOT NULL,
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
      confidence_score REAL NOT NULL,
      confidence_dimensions_json TEXT NOT NULL,
      limited_metadata_only INTEGER NOT NULL DEFAULT 0,
      publication_status TEXT NOT NULL DEFAULT 'published',
      model_version TEXT NOT NULL,
      prompt_version TEXT NOT NULL,
      FOREIGN KEY (author_id) REFERENCES persons(id)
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
      confidence REAL NOT NULL DEFAULT 0.9
    );

    CREATE TABLE IF NOT EXISTS relationships (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      relationship_type TEXT NOT NULL,
      relationship_label_fa TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      evidence_source TEXT,
      evidence_url TEXT,
      start_date TEXT,
      end_date TEXT,
      confidence REAL NOT NULL DEFAULT 0.9,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_universes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      domain TEXT NOT NULL,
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
      FOREIGN KEY (universe_id) REFERENCES user_universes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_entity_follows (
      user_id TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, entity_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_topic_follows (
      user_id TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, topic_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_custom_taxonomies (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      name_en TEXT NOT NULL,
      slug TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS taxonomy_proposals (
      id TEXT PRIMARY KEY,
      proposal_type TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      name_en TEXT NOT NULL,
      parent_id TEXT,
      domain TEXT NOT NULL,
      description_fa TEXT NOT NULL DEFAULT '',
      submitted_by TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note_fa TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS entity_change_proposals (
      id TEXT PRIMARY KEY,
      entity_id TEXT NOT NULL,
      proposed_by_user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      current_snapshot_json TEXT NOT NULL DEFAULT '{}',
      proposed_changes_json TEXT NOT NULL DEFAULT '{}',
      source_urls_json TEXT NOT NULL DEFAULT '[]',
      rationale_fa TEXT NOT NULL DEFAULT '',
      admin_note_fa TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS content_likes (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_saves (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_views (
      user_id TEXT NOT NULL,
      content_id TEXT NOT NULL,
      viewed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, content_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_interaction_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_negative_preferences (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      scope_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT 'Explore Not Interested',
      created_at TEXT NOT NULL,
      UNIQUE (user_id, scope_type, target_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_networks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description_fa TEXT NOT NULL DEFAULT '',
      is_public INTEGER NOT NULL DEFAULT 0,
      added_nodes_json TEXT NOT NULL DEFAULT '[]',
      added_edges_json TEXT NOT NULL DEFAULT '[]',
      removed_edge_ids_json TEXT NOT NULL DEFAULT '[]',
      node_positions_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      source_type TEXT NOT NULL,
      url TEXT NOT NULL,
      person_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      poll_interval_hours INTEGER NOT NULL DEFAULT 24,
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
      domain TEXT UNIQUE NOT NULL,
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

    CREATE TABLE IF NOT EXISTS research_checkpoints (
      id TEXT PRIMARY KEY,
      entity_id TEXT NOT NULL,
      category TEXT NOT NULL,
      last_researched_at TEXT NOT NULL,
      source_cursor TEXT,
      status TEXT NOT NULL DEFAULT 'completed',
      records_added INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      UNIQUE (entity_id, category)
    );
  `);

  // Additive non-destructive column migrations for existing SQLite databases
  ensureColumn(db, 'users', 'username', 'TEXT');
  ensureColumn(db, 'users', 'username_lower', 'TEXT');
  ensureColumn(db, 'users', 'bio_fa', 'TEXT');
  ensureColumn(db, 'users', 'avatar_url', 'TEXT');
  ensureColumn(db, 'users', 'is_public_profile', 'INTEGER NOT NULL DEFAULT 1');

  ensureColumn(db, 'persons', 'entity_type', "TEXT NOT NULL DEFAULT 'person'");
  ensureColumn(db, 'persons', 'life_story_fa', 'TEXT');
  ensureColumn(db, 'persons', 'career_summary_fa', 'TEXT');
  ensureColumn(db, 'persons', 'education_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'x_numeric_id', 'TEXT');
  ensureColumn(db, 'persons', 'founded_date', 'TEXT');
  ensureColumn(db, 'persons', 'headquarters', 'TEXT');
  ensureColumn(db, 'persons', 'founders_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'products_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'funding_history_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'acquisitions_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'research_areas_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'major_models_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'persons', 'org_status', 'TEXT');
  ensureColumn(db, 'persons', 'source_links_json', "TEXT NOT NULL DEFAULT '[]'");

  ensureColumn(db, 'user_networks', 'name', "TEXT NOT NULL DEFAULT 'شبکه دانش شخصی من'");
  ensureColumn(db, 'user_networks', 'description_fa', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'user_networks', 'is_public', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'user_networks', 'created_at', "TEXT NOT NULL DEFAULT '2026-12-10T07:00:00Z'");
  ensureColumn(db, 'investments', 'verification_status', "TEXT NOT NULL DEFAULT 'verified'");

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(username_lower) WHERE username_lower IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_content_author ON content_items(author_id);
    CREATE INDEX IF NOT EXISTS idx_content_pub ON content_items(publication_status, published_at);
    CREATE INDEX IF NOT EXISTS idx_career_entity ON career_events(entity_id);
    CREATE INDEX IF NOT EXISTS idx_inv_investor ON investments(investor_entity_id, investment_date);
    CREATE INDEX IF NOT EXISTS idx_user_nets ON user_networks(user_id);
    CREATE INDEX IF NOT EXISTS idx_research_chk_entity ON research_checkpoints(entity_id, category);
  `);
}

export function getDb(): DatabaseSync {
  const targetPath = getDbPath();
  if (dbInstance && currentDbPath === targetPath) {
    return dbInstance;
  }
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
  dbInstance = new DatabaseSync(targetPath);
  currentDbPath = targetPath;
  applyMigrations(dbInstance);
  return dbInstance;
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

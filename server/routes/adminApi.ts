import crypto from 'node:crypto';
import express from 'express';
import type { AiConfig, AttributionRole, ContentType, DomainSlug, UnifiedEntityType } from '../../src/types/darticle';
import { getDb } from '../db/schema';
import {
  getAiConfig,
  getTopicMap,
  mapChangeProposalRow,
  mapContentRow,
  mapPersonRow,
} from '../db/queries';
import {
  computeContentFingerprint,
  isDuplicateContent,
  isPostWatermarkEligible,
  isSafePublicHttpUrl,
  isValidPersonAttribution,
  normalizeSourceUrl,
} from '../lib/engine';
import {
  clearSessionCookie,
  hashPassword,
  requireAdmin,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthedRequest,
} from '../middleware/auth';
import { fetchUrlMetadataSafe, runAiContentPipeline } from '../services/aiService';

export const adminRouter = express.Router();

function logAdminAction(
  adminUserId: string,
  action: string,
  targetId: string | null,
  details: Record<string, unknown>
): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO admin_audit_logs (id, admin_user_id, action, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    `aud-${crypto.randomBytes(6).toString('hex')}`,
    adminUserId,
    action,
    targetId,
    JSON.stringify(details),
    new Date().toISOString()
  );
}

// === SUPER ADMIN AUTHENTICATION ===

adminRouter.get('/auth/status', (req: AuthedRequest, res) => {
  const db = getDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const storedRow = db.prepare("SELECT value_json FROM system_settings WHERE key = 'admin_passcode_hash'").get() as
    | { value_json: string }
    | undefined;

  res.json({
    isAuthed: Boolean(req.isAdminAuthed),
    needsClaim: !envPass && !storedRow,
    usesEnvPasscode: Boolean(envPass),
  });
});

adminRouter.post('/auth/claim', (req: AuthedRequest, res) => {
  const db = getDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const storedRow = db.prepare("SELECT value_json FROM system_settings WHERE key = 'admin_passcode_hash'").get();
  if (envPass || storedRow) {
    res.status(409).json({ error: 'رمز سوپرادمین قبلاً تنظیم شده است.' });
    return;
  }
  const { passcode } = req.body as { passcode?: string };
  if (!passcode || passcode.trim().length < 6) {
    res.status(400).json({ error: 'رمز سوپرادمین باید حداقل ۶ کاراکتر باشد.' });
    return;
  }
  const hashed = hashPassword(passcode.trim());
  db.prepare("INSERT INTO system_settings (key, value_json) VALUES ('admin_passcode_hash', ?)").run(
    JSON.stringify({ hash: hashed })
  );

  const token = signSessionToken({ userId: 'super_admin', email: 'superadmin@darticle.local', role: 'super_admin' }, 24);
  setSessionCookie(req, res, 'darticle_admin_session', token);
  logAdminAction('super_admin', 'SUPER_ADMIN_CLAIMED', null, {});
  res.status(201).json({ ok: true, token });
});

adminRouter.post('/auth/login', (req: AuthedRequest, res) => {
  const { passcode } = req.body as { passcode?: string };
  if (!passcode) {
    res.status(400).json({ error: 'رمز سوپرادمین الزامی است.' });
    return;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  let valid = false;
  if (envPass) {
    const a = Buffer.from(passcode.trim());
    const b = Buffer.from(envPass);
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else {
    const db = getDb();
    const row = db.prepare("SELECT value_json FROM system_settings WHERE key = 'admin_passcode_hash'").get() as
      | { value_json: string }
      | undefined;
    if (row) {
      const { hash } = JSON.parse(row.value_json) as { hash: string };
      valid = verifyPassword(passcode.trim(), hash);
    }
  }
  if (!valid) {
    res.status(401).json({ error: 'رمز سوپرادمین نامعتبر است.' });
    return;
  }
  const token = signSessionToken({ userId: 'super_admin', email: 'superadmin@darticle.local', role: 'super_admin' }, 24);
  setSessionCookie(req, res, 'darticle_admin_session', token);
  res.json({ ok: true, token });
});

adminRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res, 'darticle_admin_session');
  res.json({ ok: true });
});

// === PROTECTED SUPER ADMIN DASHBOARD ===

adminRouter.get('/dashboard', requireAdmin, (_req, res) => {
  const db = getDb();
  const totalUsers = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE role != 'system'").get() as { c: number }
  ).c;
  const totalEntities = (db.prepare('SELECT COUNT(*) as c FROM persons').get() as { c: number }).c;
  const verifiedEntities = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE verification_status = 'verified'").get() as { c: number }
  ).c;
  const unverifiedEntities = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE verification_status = 'unverified'").get() as { c: number }
  ).c;
  const totalOrgs = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE entity_type != 'person'").get() as { c: number }
  ).c;
  const totalContent = (db.prepare('SELECT COUNT(*) as c FROM content_items').get() as { c: number }).c;
  const reviewContent = (
    db.prepare("SELECT COUNT(*) as c FROM content_items WHERE publication_status = 'review'").get() as { c: number }
  ).c;
  const pendingModeration = (
    db.prepare("SELECT COUNT(*) as c FROM moderation_items WHERE status = 'pending'").get() as { c: number }
  ).c;
  const pendingEditProposals = (
    db.prepare("SELECT COUNT(*) as c FROM entity_change_proposals WHERE status = 'pending'").get() as { c: number }
  ).c;
  const pendingTaxonomyProposals = (
    db.prepare("SELECT COUNT(*) as c FROM taxonomy_proposals WHERE status = 'pending'").get() as { c: number }
  ).c;
  const activeSources = (db.prepare("SELECT COUNT(*) as c FROM sources WHERE status = 'active'").get() as { c: number }).c;
  const totalSources = (db.prepare('SELECT COUNT(*) as c FROM sources').get() as { c: number }).c;
  const personalNetworksCount = (db.prepare('SELECT COUNT(*) as c FROM user_networks').get() as { c: number }).c;

  const sources = db.prepare('SELECT * FROM sources ORDER BY name ASC').all();
  const moderationQueue = db.prepare('SELECT * FROM moderation_items ORDER BY created_at DESC LIMIT 60').all();
  const changeProposalsRows = db
    .prepare(
      `SELECT ecp.*, p.name as entity_name, p.name_fa as entity_name_fa, u.display_name as proposer_name
       FROM entity_change_proposals ecp
       JOIN persons p ON p.id = ecp.entity_id
       LEFT JOIN users u ON u.id = ecp.proposed_by_user_id
       ORDER BY CASE WHEN ecp.status = 'pending' THEN 0 ELSE 1 END, ecp.created_at DESC
       LIMIT 60`
    )
    .all() as Array<Record<string, unknown>>;
  const taxonomyProposalRows = db
    .prepare('SELECT * FROM taxonomy_proposals ORDER BY created_at DESC LIMIT 40')
    .all() as Array<Record<string, unknown>>;
  const rankingConfigs = db.prepare('SELECT * FROM ranking_configs').all();
  const aiConfig = getAiConfig(db);
  const auditLogs = db.prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 40').all();

  const topicMap = getTopicMap(db);
  const allContentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.entity_type as author_entity_type, p.image_url as author_image_url,
              p.verification_status as author_verification_status
       FROM content_items ci JOIN persons p ON p.id = ci.author_id ORDER BY ci.ingested_at DESC LIMIT 50`
    )
    .all() as Array<Record<string, unknown>>;

  const entityRows = db
    .prepare('SELECT * FROM persons ORDER BY verification_status DESC, created_at DESC LIMIT 200')
    .all() as Array<Record<string, unknown>>;

  res.json({
    stats: {
      totalUsers,
      totalKols: totalEntities,
      totalEntities,
      verifiedKols: verifiedEntities,
      unverifiedKols: unverifiedEntities,
      totalOrgs,
      totalContent,
      reviewContent,
      pendingModeration,
      pendingEditProposals,
      pendingTaxonomyProposals,
      activeSources,
      totalSources,
      personalNetworksCount,
    },
    diagnostics: {
      geminiApiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      sessionSecretConfigured: Boolean(process.env.SESSION_SECRET),
      nodeEnv: process.env.NODE_ENV || 'development',
      dbPathConfigured: Boolean(process.env.DARTICLE_DB_PATH),
      sourceErrors: sources.filter((s: Record<string, unknown>) => s.last_error),
    },
    entities: entityRows.map((r) => mapPersonRow(r)),
    sources,
    moderationQueue: moderationQueue.map((m: Record<string, unknown>) => ({
      id: String(m.id),
      itemType: String(m.item_type),
      title: String(m.title),
      payload: JSON.parse(String(m.payload_json || '{}')),
      submittedBy: String(m.submitted_by),
      status: String(m.status),
      createdAt: String(m.created_at),
    })),
    changeProposals: changeProposalsRows.map(mapChangeProposalRow),
    taxonomyProposals: taxonomyProposalRows.map((t) => ({
      id: String(t.id),
      proposalType: String(t.proposal_type),
      nameFa: String(t.name_fa),
      nameEn: String(t.name_en),
      parentId: t.parent_id ? String(t.parent_id) : null,
      domain: String(t.domain),
      descriptionFa: String(t.description_fa || ''),
      submittedBy: String(t.submitted_by),
      status: String(t.status),
      adminNoteFa: t.admin_note_fa ? String(t.admin_note_fa) : null,
      createdAt: String(t.created_at),
    })),
    rankingConfigs: rankingConfigs.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      domain: String(r.domain),
      topicRelevanceWeight: Number(r.topic_relevance_weight),
      personalPriorityWeight: Number(r.personal_priority_weight),
      editorialPriorityWeight: Number(r.editorial_priority_weight),
      contentQualityWeight: Number(r.content_quality_weight),
      recencyWeight: Number(r.recency_weight),
      interestMatchWeight: Number(r.interest_match_weight),
    })),
    aiConfig,
    contentItems: allContentRows.map((r) => mapContentRow(db, r, topicMap)),
    auditLogs: auditLogs.map((a: Record<string, unknown>) => ({
      id: String(a.id),
      adminUserId: String(a.admin_user_id),
      action: String(a.action),
      targetId: a.target_id ? String(a.target_id) : null,
      details: JSON.parse(String(a.details_json || '{}')),
      createdAt: String(a.created_at),
    })),
  });
});

// === PROFILE CHANGE APPROVAL INBOX ===

adminRouter.post('/proposals/:id/resolve', requireAdmin, (req: AuthedRequest, res) => {
  const { decision, adminNoteFa } = req.body as {
    decision?: 'approved' | 'rejected' | 'clarification_requested';
    adminNoteFa?: string;
  };
  if (decision !== 'approved' && decision !== 'rejected' && decision !== 'clarification_requested') {
    res.status(400).json({ error: 'تصمیم نامعتبر است.' });
    return;
  }

  const db = getDb();
  const prop = db.prepare('SELECT * FROM entity_change_proposals WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!prop) {
    res.status(404).json({ error: 'پیشنهاد ویرایش یافت نشد.' });
    return;
  }

  const entityId = String(prop.entity_id);
  const proposedChanges = JSON.parse(String(prop.proposed_changes_json || '{}')) as Record<string, unknown>;
  const now = new Date().toISOString();
  const reviewer = req.user?.userId || 'super_admin';

  db.exec('BEGIN');
  try {
    if (decision === 'approved') {
      const entityRow = db.prepare('SELECT * FROM persons WHERE id = ?').get(entityId) as
        | Record<string, unknown>
        | undefined;
      if (entityRow) {
        if (typeof proposedChanges.nameFa === 'string' && proposedChanges.nameFa.trim()) {
          db.prepare('UPDATE persons SET name_fa = ? WHERE id = ?').run(proposedChanges.nameFa.trim(), entityId);
        }
        if (typeof proposedChanges.name === 'string' && proposedChanges.name.trim()) {
          db.prepare('UPDATE persons SET name = ? WHERE id = ?').run(proposedChanges.name.trim(), entityId);
        }
        if (typeof proposedChanges.titleFa === 'string' && proposedChanges.titleFa.trim()) {
          db.prepare('UPDATE persons SET title_fa = ? WHERE id = ?').run(proposedChanges.titleFa.trim(), entityId);
        }
        if (typeof proposedChanges.shortBioFa === 'string' && proposedChanges.shortBioFa.trim()) {
          db.prepare('UPDATE persons SET short_bio_fa = ? WHERE id = ?').run(proposedChanges.shortBioFa.trim(), entityId);
        }
        if (typeof proposedChanges.lifeStoryFa === 'string' && proposedChanges.lifeStoryFa.trim()) {
          db.prepare('UPDATE persons SET life_story_fa = ? WHERE id = ?').run(proposedChanges.lifeStoryFa.trim(), entityId);
        }
        if (typeof proposedChanges.officialWebsite === 'string' && isSafePublicHttpUrl(proposedChanges.officialWebsite)) {
          db.prepare('UPDATE persons SET official_website = ? WHERE id = ?').run(
            proposedChanges.officialWebsite.trim(),
            entityId
          );
        }
        if (Array.isArray(proposedChanges.domains) && proposedChanges.domains.length > 0) {
          db.prepare('UPDATE persons SET domains_json = ? WHERE id = ?').run(
            JSON.stringify(proposedChanges.domains),
            entityId
          );
        }
      }
    }

    db.prepare(
      `UPDATE entity_change_proposals
       SET status = ?, admin_note_fa = ?, reviewed_by = ?, reviewed_at = ?
       WHERE id = ?`
    ).run(decision, adminNoteFa?.trim() || null, reviewer, now, req.params.id);

    logAdminAction(reviewer, 'RESOLVE_ENTITY_CHANGE_PROPOSAL', entityId, {
      proposalId: req.params.id,
      decision,
      fields: Object.keys(proposedChanges),
    });

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true, status: decision });
});

// === SUPER ADMIN ENTITY MANAGEMENT, CAREER, INVESTMENTS & MERGE ===

adminRouter.post('/entities', requireAdmin, (req: AuthedRequest, res) => {
  const { entityType, name, nameFa, title, titleFa, shortBioFa, domains, officialWebsite, editorialRanks } = req.body as {
    entityType?: UnifiedEntityType;
    name?: string;
    nameFa?: string;
    title?: string;
    titleFa?: string;
    shortBioFa?: string;
    domains?: string[];
    officialWebsite?: string;
    editorialRanks?: Partial<Record<DomainSlug, number>>;
  };
  if (!name?.trim() || !nameFa?.trim()) {
    res.status(400).json({ error: 'نام فارسی و انگلیسی الزامی است.' });
    return;
  }
  if (officialWebsite && !isSafePublicHttpUrl(officialWebsite)) {
    res.status(400).json({ error: 'نشانی وب‌سایت نامعتبر است.' });
    return;
  }
  const db = getDb();
  const slugBase = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entity';
  const id = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO persons (
      id, slug, entity_type, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
      domains_json, roles_json, official_website, verification_status, editorial_ranks_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?)`
  ).run(
    id,
    id,
    entityType || 'person',
    name.trim(),
    nameFa.trim(),
    JSON.stringify([name.trim(), nameFa.trim()]),
    (title || 'Verified Entity').trim(),
    (titleFa || 'موجودیت تاییدشده').trim(),
    (shortBioFa || '').trim(),
    JSON.stringify(domains && domains.length > 0 ? domains : ['technology']),
    JSON.stringify([entityType || 'person']),
    officialWebsite?.trim() || null,
    JSON.stringify(editorialRanks ?? {}),
    now
  );

  logAdminAction(req.user?.userId || 'super_admin', 'CREATE_ENTITY', id, { entityType, nameFa });
  const row = db.prepare('SELECT * FROM persons WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ entity: mapPersonRow(row) });
});

function updateEntityHandler(req: AuthedRequest, res: express.Response) {
  const { verificationStatus, editorialRanks, shortBioFa, lifeStoryFa, domains, entityType, officialWebsite } =
    req.body as {
      verificationStatus?: 'verified' | 'unverified' | 'rejected';
      editorialRanks?: Partial<Record<DomainSlug, number>>;
      shortBioFa?: string;
      lifeStoryFa?: string;
      domains?: DomainSlug[];
      entityType?: UnifiedEntityType;
      officialWebsite?: string;
    };
  const db = getDb();
  const row = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'موجودیت یافت نشد.' });
    return;
  }

  if (verificationStatus) {
    db.prepare('UPDATE persons SET verification_status = ? WHERE id = ?').run(verificationStatus, req.params.id);
  }
  if (entityType) {
    db.prepare('UPDATE persons SET entity_type = ? WHERE id = ?').run(entityType, req.params.id);
  }
  if (editorialRanks) {
    const merged = { ...JSON.parse(String(row.editorial_ranks_json || '{}')), ...editorialRanks };
    db.prepare('UPDATE persons SET editorial_ranks_json = ? WHERE id = ?').run(JSON.stringify(merged), req.params.id);
  }
  if (shortBioFa?.trim()) {
    db.prepare('UPDATE persons SET short_bio_fa = ? WHERE id = ?').run(shortBioFa.trim(), req.params.id);
  }
  if (lifeStoryFa !== undefined) {
    db.prepare('UPDATE persons SET life_story_fa = ? WHERE id = ?').run(lifeStoryFa.trim() || null, req.params.id);
  }
  if (Array.isArray(domains) && domains.length > 0) {
    db.prepare('UPDATE persons SET domains_json = ? WHERE id = ?').run(JSON.stringify(domains), req.params.id);
  }
  if (officialWebsite && isSafePublicHttpUrl(officialWebsite)) {
    db.prepare('UPDATE persons SET official_website = ? WHERE id = ?').run(officialWebsite.trim(), req.params.id);
  }

  logAdminAction(req.user?.userId || 'super_admin', 'UPDATE_ENTITY', req.params.id, {
    verificationStatus,
    editorialRanks,
  });
  const updated = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id) as Record<string, unknown>;
  res.json({ person: mapPersonRow(updated), entity: mapPersonRow(updated) });
}

adminRouter.patch('/entities/:id', requireAdmin, updateEntityHandler);
adminRouter.patch('/people/:id', requireAdmin, updateEntityHandler);

adminRouter.post('/entities/merge', requireAdmin, (req: AuthedRequest, res) => {
  const { sourceEntityId, targetEntityId } = req.body as { sourceEntityId?: string; targetEntityId?: string };
  if (!sourceEntityId || !targetEntityId || sourceEntityId === targetEntityId) {
    res.status(400).json({ error: 'شناسه موجودیت مبدأ و مقصد معتبر و متفاوت الزامی است.' });
    return;
  }

  const db = getDb();
  const src = db.prepare('SELECT id, name_fa FROM persons WHERE id = ?').get(sourceEntityId) as
    | { id: string; name_fa: string }
    | undefined;
  const tgt = db.prepare('SELECT id, name_fa FROM persons WHERE id = ?').get(targetEntityId) as
    | { id: string; name_fa: string }
    | undefined;
  if (!src || !tgt) {
    res.status(404).json({ error: 'یکی از دو موجودیت یافت نشد.' });
    return;
  }

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE content_items SET author_id = ? WHERE author_id = ?').run(targetEntityId, sourceEntityId);
    db.prepare('UPDATE OR IGNORE user_entity_follows SET entity_id = ? WHERE entity_id = ?').run(
      targetEntityId,
      sourceEntityId
    );
    db.prepare('DELETE FROM user_entity_follows WHERE entity_id = ?').run(sourceEntityId);
    db.prepare('UPDATE career_events SET entity_id = ? WHERE entity_id = ?').run(targetEntityId, sourceEntityId);
    db.prepare('UPDATE investments SET investor_entity_id = ? WHERE investor_entity_id = ?').run(
      targetEntityId,
      sourceEntityId
    );
    db.prepare('UPDATE relationships SET source_id = ? WHERE source_id = ?').run(targetEntityId, sourceEntityId);
    db.prepare('UPDATE relationships SET target_id = ? WHERE target_id = ?').run(targetEntityId, sourceEntityId);
    db.prepare("UPDATE persons SET verification_status = 'rejected' WHERE id = ?").run(sourceEntityId);

    logAdminAction(req.user?.userId || 'super_admin', 'MERGE_ENTITIES', targetEntityId, {
      mergedFrom: sourceEntityId,
      sourceNameFa: src.name_fa,
      targetNameFa: tgt.name_fa,
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true, mergedInto: targetEntityId });
});

adminRouter.post('/moderation/:id/resolve', requireAdmin, (req: AuthedRequest, res) => {
  const { decision } = req.body as { decision?: 'approved' | 'rejected' };
  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ error: 'تصمیم نامعتبر است.' });
    return;
  }
  const db = getDb();
  const item = db.prepare('SELECT * FROM moderation_items WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!item) {
    res.status(404).json({ error: 'مورد صف بررسی یافت نشد.' });
    return;
  }

  const payload = JSON.parse(String(item.payload_json || '{}')) as Record<string, string>;
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE moderation_items SET status = ? WHERE id = ?').run(decision, req.params.id);

    if (item.item_type === 'new_kol' && payload.personId) {
      db.prepare('UPDATE persons SET verification_status = ? WHERE id = ?').run(
        decision === 'approved' ? 'verified' : 'rejected',
        payload.personId
      );
    }

    if (item.item_type === 'relationship_proposal' && decision === 'approved') {
      db.prepare(
        `INSERT INTO relationships (
          id, source_id, target_id, source_type, target_type, relationship_type,
          relationship_label_fa, status, evidence_source, evidence_url, confidence, notes, created_at
        ) VALUES (?, ?, ?, 'person', 'person', ?, ?, 'confirmed', 'تایید شده پس از بررسی سوپرادمین', ?, 0.9, ?, ?)`
      ).run(
        `rel-${crypto.randomBytes(6).toString('hex')}`,
        payload.sourceId,
        payload.targetId,
        payload.relationshipType || 'public_collaboration',
        payload.relationshipLabelFa,
        payload.evidenceUrl || null,
        payload.notes || null,
        now
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  logAdminAction(req.user?.userId || 'super_admin', 'RESOLVE_MODERATION', req.params.id, {
    decision,
    itemType: item.item_type,
  });
  res.json({ ok: true });
});

adminRouter.post('/taxonomy-proposals/:id/resolve', requireAdmin, (req: AuthedRequest, res) => {
  const { decision, adminNoteFa } = req.body as { decision?: 'approved' | 'rejected'; adminNoteFa?: string };
  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ error: 'تصمیم نامعتبر است.' });
    return;
  }
  const db = getDb();
  const row = db.prepare('SELECT * FROM taxonomy_proposals WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'پیشنهاد موضوع یافت نشد.' });
    return;
  }

  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE taxonomy_proposals SET status = ?, admin_note_fa = ?, reviewed_at = ? WHERE id = ?').run(
      decision,
      adminNoteFa?.trim() || null,
      now,
      req.params.id
    );
    if (decision === 'approved') {
      const slug =
        String(row.name_en)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `topic-${Date.now()}`;
      db.prepare(
        `INSERT OR IGNORE INTO topics (id, slug, name_en, name_fa, parent_id, domain, description_fa, related_topic_ids_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, '[]')`
      ).run(
        slug,
        slug,
        String(row.name_en),
        String(row.name_fa),
        row.parent_id ? String(row.parent_id) : null,
        String(row.domain),
        String(row.description_fa || '')
      );
    }
    logAdminAction(req.user?.userId || 'super_admin', 'RESOLVE_TAXONOMY_PROPOSAL', req.params.id, { decision });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});

adminRouter.patch('/sources/:id', requireAdmin, (req: AuthedRequest, res) => {
  const { status, pollIntervalHours } = req.body as { status?: 'active' | 'paused'; pollIntervalHours?: number };
  const db = getDb();
  if (status === 'active' || status === 'paused') {
    db.prepare('UPDATE sources SET status = ? WHERE id = ?').run(status, req.params.id);
  }
  if (typeof pollIntervalHours === 'number' && pollIntervalHours >= 1) {
    db.prepare('UPDATE sources SET poll_interval_hours = ? WHERE id = ?').run(pollIntervalHours, req.params.id);
  }
  logAdminAction(req.user?.userId || 'super_admin', 'UPDATE_SOURCE', req.params.id, { status, pollIntervalHours });
  res.json({ ok: true });
});

adminRouter.put('/ranking-configs/:domain', requireAdmin, (req: AuthedRequest, res) => {
  const {
    topicRelevanceWeight,
    personalPriorityWeight,
    editorialPriorityWeight,
    contentQualityWeight,
    recencyWeight,
    interestMatchWeight,
  } = req.body as Record<string, number>;

  const db = getDb();
  db.prepare(
    `UPDATE ranking_configs
     SET topic_relevance_weight = ?, personal_priority_weight = ?, editorial_priority_weight = ?,
         content_quality_weight = ?, recency_weight = ?, interest_match_weight = ?
     WHERE domain = ?`
  ).run(
    Number(topicRelevanceWeight),
    Number(personalPriorityWeight),
    Number(editorialPriorityWeight),
    Number(contentQualityWeight),
    Number(recencyWeight),
    Number(interestMatchWeight),
    req.params.domain
  );

  logAdminAction(req.user?.userId || 'super_admin', 'UPDATE_RANKING_CONFIG', req.params.domain, req.body);
  res.json({ ok: true });
});

adminRouter.put('/ai-config', requireAdmin, (req: AuthedRequest, res) => {
  const next = req.body as Partial<AiConfig>;
  const db = getDb();
  const current = getAiConfig(db);
  const merged: AiConfig = { ...current, ...next };
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value_json) VALUES ('ai_config', ?)").run(
    JSON.stringify(merged)
  );
  logAdminAction(req.user?.userId || 'super_admin', 'UPDATE_AI_CONFIG', null, {
    model: merged.model,
    promptVersion: merged.promptVersion,
  });
  res.json({ aiConfig: merged });
});

// === GEMINI AI CONTENT INGESTION & SUMMARIZATION PIPELINE ===

adminRouter.post('/content/ingest', requireAdmin, async (req: AuthedRequest, res) => {
  const {
    sourceUrl,
    originalTitle,
    rawText,
    authorId,
    attributionRole,
    contentType,
    publishedAt,
    fetchFromUrl,
  } = req.body as {
    sourceUrl?: string;
    originalTitle?: string;
    rawText?: string;
    authorId?: string;
    attributionRole?: AttributionRole;
    contentType?: ContentType;
    publishedAt?: string;
    fetchFromUrl?: boolean;
  };

  if (!sourceUrl || !authorId) {
    res.status(400).json({ error: 'نشانی منبع و شناسه موجودیت الزامی است.' });
    return;
  }
  if (!isSafePublicHttpUrl(sourceUrl)) {
    res.status(400).json({ error: 'نشانی منبع نامعتبر یا غیرمجاز است.' });
    return;
  }
  const role: AttributionRole = attributionRole || 'author';
  if (!isValidPersonAttribution(role)) {
    res.status(400).json({ error: 'صرفاً اشاره شدن به نام فرد در متن (mentioned) مجوز انتشار به نام او نیست.' });
    return;
  }

  const db = getDb();
  const personRow = db.prepare('SELECT id, name, name_fa FROM persons WHERE id = ?').get(authorId) as
    | { id: string; name: string; name_fa: string }
    | undefined;
  if (!personRow) {
    res.status(404).json({ error: 'موجودیت انتخاب‌شده یافت نشد.' });
    return;
  }

  const wmRow = db.prepare("SELECT value_json FROM system_settings WHERE key = 'launch_watermark'").get() as
    | { value_json: string }
    | undefined;
  const watermarkIso = wmRow ? (JSON.parse(wmRow.value_json) as { isoDate: string }).isoDate : '2026-12-01T00:00:00Z';
  const pubIso = publishedAt || new Date().toISOString();
  if (!isPostWatermarkEligible(pubIso, watermarkIso)) {
    res.status(400).json({ error: 'مطابق قانون منع بازگردانی تاریخی، محتوای پیش از تاریخ راه‌اندازی دارتیکل وارد نمی‌شود.' });
    return;
  }

  const existingRows = db
    .prepare('SELECT source_specific_id, canonical_url, fingerprint, original_title, author_id FROM content_items')
    .all() as Array<{
    source_specific_id: string;
    canonical_url: string;
    fingerprint: string;
    original_title: string;
    author_id: string;
  }>;
  if (
    isDuplicateContent(
      {
        canonicalUrl: sourceUrl,
        title: originalTitle || sourceUrl,
        authorId,
        body: rawText || '',
      },
      existingRows.map((r) => ({
        sourceSpecificId: r.source_specific_id,
        canonicalUrl: r.canonical_url,
        fingerprint: r.fingerprint,
        originalTitle: r.original_title,
        authorId: r.author_id,
      }))
    )
  ) {
    res.status(409).json({ error: 'این منبع پیش‌تر در پایگاه دانش دارتیکل ثبت شده است (جلوگیری از تکرار).' });
    return;
  }

  let effectiveTitle = originalTitle?.trim() || '';
  let effectiveText = rawText?.trim() || '';
  let limitedMetadataOnly = effectiveText.length < 180;

  if (fetchFromUrl && !effectiveText) {
    try {
      const fetched = await fetchUrlMetadataSafe(sourceUrl);
      effectiveTitle = effectiveTitle || fetched.title;
      effectiveText = fetched.textSnippet;
      limitedMetadataOnly = fetched.limitedMetadataOnly;
    } catch (err) {
      res.status(422).json({
        error: err instanceof Error ? err.message : 'دریافت متن از نشانی منبع ناموفق بود.',
      });
      return;
    }
  }

  if (!effectiveTitle) effectiveTitle = sourceUrl;
  if (!effectiveText) {
    effectiveText = effectiveTitle;
    limitedMetadataOnly = true;
  }

  const aiConfig = getAiConfig(db);
  const topicMap = getTopicMap(db);

  try {
    const processed = await runAiContentPipeline({
      originalTitle: effectiveTitle,
      rawText: effectiveText,
      sourceUrl,
      authorName: personRow.name,
      contentType: contentType || 'article',
      aiConfig,
      availableTopicIds: Array.from(topicMap.keys()),
      limitedMetadataOnly,
    });

    const id = `cnt-${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    const normUrl = normalizeSourceUrl(sourceUrl);
    const fp = computeContentFingerprint(effectiveTitle, authorId, processed.persianSummary);

    db.prepare(
      `INSERT INTO content_items (
        id, canonical_url, normalized_url, source_specific_id, fingerprint,
        content_type, original_title, persian_title, original_language,
        persian_summary, key_takeaways_json, terminology_json, timestamps_json,
        published_at, ingested_at, author_id, attribution_role, domains_json,
        topic_ids_json, organization_ids_json, confidence_score,
        confidence_dimensions_json, limited_metadata_only, publication_status,
        model_version, prompt_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      sourceUrl.trim(),
      normUrl,
      `manual-${Date.now()}`,
      fp,
      contentType || 'article',
      effectiveTitle,
      processed.persianTitle,
      processed.originalLanguage,
      processed.persianSummary,
      JSON.stringify(processed.keyTakeaways),
      JSON.stringify(processed.terminology),
      pubIso,
      now,
      authorId,
      role,
      JSON.stringify(processed.domains),
      JSON.stringify(processed.suggestedTopicIds),
      processed.overallConfidence,
      JSON.stringify(processed.confidenceDimensions),
      processed.limitedMetadataOnly ? 1 : 0,
      processed.publicationStatus,
      aiConfig.model,
      aiConfig.promptVersion
    );

    logAdminAction(req.user?.userId || 'super_admin', 'INGEST_CONTENT_AI', id, {
      publicationStatus: processed.publicationStatus,
      confidence: processed.overallConfidence,
      model: aiConfig.model,
    });

    res.status(201).json({ id, processed });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'خطا در پردازش هوش مصنوعی Gemini.',
    });
  }
});

adminRouter.patch('/content/:id', requireAdmin, (req: AuthedRequest, res) => {
  const { publicationStatus, persianSummary, persianTitle } = req.body as {
    publicationStatus?: 'published' | 'review' | 'rejected';
    persianSummary?: string;
    persianTitle?: string;
  };
  const db = getDb();
  if (publicationStatus) {
    db.prepare('UPDATE content_items SET publication_status = ? WHERE id = ?').run(publicationStatus, req.params.id);
  }
  if (persianSummary?.trim()) {
    db.prepare('UPDATE content_items SET persian_summary = ? WHERE id = ?').run(persianSummary.trim(), req.params.id);
  }
  if (persianTitle?.trim()) {
    db.prepare('UPDATE content_items SET persian_title = ? WHERE id = ?').run(persianTitle.trim(), req.params.id);
  }
  logAdminAction(req.user?.userId || 'super_admin', 'UPDATE_CONTENT', req.params.id, { publicationStatus });
  res.json({ ok: true });
});

adminRouter.post('/entities/:id/career', requireAdmin, (req: AuthedRequest, res) => {
  const { organizationName, organizationNameFa, roleTitle, roleTitleFa, relationshipRole, startDate, endDate, isCurrent, companyOutcome, outcomeNoteFa, sourceUrl } = req.body as Record<string, unknown>;
  if (!organizationNameFa || !roleTitleFa) {
    res.status(400).json({ error: 'نام سازمان و عنوان نقش الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `car-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO career_events (id, entity_id, organization_id, organization_name, organization_name_fa, role_title, role_title_fa, relationship_role, start_date, end_date, is_current, company_outcome, outcome_note_fa, source_url, sort_order)
     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99)`
  ).run(
    id,
    req.params.id,
    String(organizationName || organizationNameFa),
    String(organizationNameFa),
    String(roleTitle || roleTitleFa),
    String(roleTitleFa),
    String(relationshipRole || 'executive'),
    startDate ? String(startDate) : null,
    endDate ? String(endDate) : null,
    isCurrent ? 1 : 0,
    String(companyOutcome || 'unknown'),
    outcomeNoteFa ? String(outcomeNoteFa) : null,
    sourceUrl && isSafePublicHttpUrl(String(sourceUrl)) ? String(sourceUrl) : null
  );
  logAdminAction(req.user?.userId || 'super_admin', 'ADD_CAREER_EVENT', req.params.id, { id });
  res.status(201).json({ id });
});

adminRouter.post('/entities/:id/investments', requireAdmin, (req: AuthedRequest, res) => {
  const { targetName, targetNameFa, investmentDate, investmentType, vehicleName, amountDisplay, status, sourceUrl, notesFa, verificationStatus } = req.body as Record<string, unknown>;
  if (!targetNameFa || !investmentDate) {
    res.status(400).json({ error: 'نام شرکت هدف و تاریخ سرمایه‌گذاری الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `inv-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO investments (id, investor_entity_id, target_entity_id, target_name, target_name_fa, investment_date, investment_type, vehicle_name, amount_display, status, source_url, notes_fa, verification_status)
     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.params.id,
    String(targetName || targetNameFa),
    String(targetNameFa),
    String(investmentDate),
    String(investmentType || 'direct'),
    vehicleName ? String(vehicleName) : null,
    amountDisplay ? String(amountDisplay) : null,
    String(status || 'unknown'),
    sourceUrl && isSafePublicHttpUrl(String(sourceUrl)) ? String(sourceUrl) : null,
    notesFa ? String(notesFa) : null,
    String(verificationStatus || 'verified')
  );
  logAdminAction(req.user?.userId || 'super_admin', 'ADD_INVESTMENT', req.params.id, { id });
  res.status(201).json({ id });
});

adminRouter.post('/research/checkpoints', requireAdmin, (req: AuthedRequest, res) => {
  const { entityId, category, sourceCursor, status, recordsAdded, notes } = req.body as {
    entityId?: string;
    category?: 'investments' | 'career' | 'relationships' | 'profile_image';
    sourceCursor?: string | null;
    status?: 'completed' | 'partial' | 'needs_review';
    recordsAdded?: number;
    notes?: string | null;
  };
  if (!entityId?.trim() || !category) {
    res.status(400).json({ error: 'شناسه موجودیت و دسته‌بندی پژوهش الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `chk-${entityId.trim()}-${category}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO research_checkpoints (
      id, entity_id, category, last_researched_at, source_cursor, status, records_added, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(entity_id, category) DO UPDATE SET
      last_researched_at = excluded.last_researched_at,
      source_cursor = excluded.source_cursor,
      status = excluded.status,
      records_added = excluded.records_added,
      notes = excluded.notes`
  ).run(
    id,
    entityId.trim(),
    category,
    now,
    sourceCursor ?? null,
    status || 'completed',
    Number(recordsAdded ?? 0),
    notes ?? null
  );
  logAdminAction(req.user?.userId || 'super_admin', 'UPSERT_RESEARCH_CHECKPOINT', entityId.trim(), {
    category,
    status: status || 'completed',
  });
  res.status(201).json({ id, entityId: entityId.trim(), category, lastResearchedAt: now });
});

adminRouter.post('/relationships', requireAdmin, (req: AuthedRequest, res) => {
  const { sourceId, targetId, sourceType, targetType, relationshipType, relationshipLabelFa, status, evidenceUrl, notes } = req.body as Record<string, unknown>;
  if (!sourceId || !targetId || !relationshipLabelFa) {
    res.status(400).json({ error: 'مبدا، مقصد و شرح رابطه الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `rel-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO relationships (id, source_id, target_id, source_type, target_type, relationship_type, relationship_label_fa, status, evidence_source, evidence_url, confidence, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ثبت مستقیم توسط سوپرادمین', ?, 1.0, ?, ?)`
  ).run(
    id,
    String(sourceId),
    String(targetId),
    String(sourceType || 'person'),
    String(targetType || 'person'),
    String(relationshipType || 'business_partner'),
    String(relationshipLabelFa),
    String(status || 'confirmed'),
    evidenceUrl && isSafePublicHttpUrl(String(evidenceUrl)) ? String(evidenceUrl) : null,
    notes ? String(notes) : null,
    new Date().toISOString()
  );
  logAdminAction(req.user?.userId || 'super_admin', 'CREATE_GLOBAL_RELATIONSHIP', id, { sourceId, targetId });
  res.status(201).json({ id });
});

adminRouter.delete('/relationships/:id', requireAdmin, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare('DELETE FROM relationships WHERE id = ?').run(req.params.id);
  logAdminAction(req.user?.userId || 'super_admin', 'DELETE_GLOBAL_RELATIONSHIP', req.params.id, {});
  res.json({ ok: true });
});

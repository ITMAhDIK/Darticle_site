import crypto from 'node:crypto';
import express from 'express';
import type { AiConfig, AttributionRole, ContentType, DomainSlug } from '../../src/types/darticle';
import { getDb } from '../db/schema';
import { getAiConfig, getTopicMap, mapContentRow, mapPersonRow } from '../db/queries';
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

function logAdminAction(action: string, targetId: string | null, details: Record<string, unknown>): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO admin_audit_logs (id, admin_user_id, action, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`aud-${crypto.randomBytes(6).toString('hex')}`, 'admin', action, targetId, JSON.stringify(details), new Date().toISOString());
}

// === ADMIN AUTHENTICATION (SECURECODER FIRST-RUN CLAIM / ENV PASSCODE) ===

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
    res.status(409).json({ error: 'رمز مدیریت قبلاً تنظیم شده است.' });
    return;
  }
  const { passcode } = req.body as { passcode?: string };
  if (!passcode || passcode.trim().length < 6) {
    res.status(400).json({ error: 'رمز مدیریت باید حداقل ۶ کاراکتر باشد.' });
    return;
  }
  const hashed = hashPassword(passcode.trim());
  db.prepare("INSERT INTO system_settings (key, value_json) VALUES ('admin_passcode_hash', ?)").run(
    JSON.stringify({ hash: hashed })
  );

  const token = signSessionToken({ userId: 'admin', email: 'admin@darticle.local', role: 'admin' }, 24);
  setSessionCookie(req, res, 'darticle_admin_session', token);
  logAdminAction('ADMIN_CLAIMED', null, {});
  res.status(201).json({ ok: true, token });
});

adminRouter.post('/auth/login', (req: AuthedRequest, res) => {
  const { passcode } = req.body as { passcode?: string };
  if (!passcode) {
    res.status(400).json({ error: 'رمز مدیریت الزامی است.' });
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
    res.status(401).json({ error: 'رمز مدیریت نامعتبر است.' });
    return;
  }
  const token = signSessionToken({ userId: 'admin', email: 'admin@darticle.local', role: 'admin' }, 24);
  setSessionCookie(req, res, 'darticle_admin_session', token);
  res.json({ ok: true, token });
});

adminRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res, 'darticle_admin_session');
  res.json({ ok: true });
});

// === PROTECTED ADMIN ROUTES ===

adminRouter.get('/dashboard', requireAdmin, (_req, res) => {
  const db = getDb();
  const totalKols = (db.prepare('SELECT COUNT(*) as c FROM persons').get() as { c: number }).c;
  const verifiedKols = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE verification_status = 'verified'").get() as { c: number }
  ).c;
  const unverifiedKols = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE verification_status = 'unverified'").get() as { c: number }
  ).c;
  const totalOrgs = (db.prepare('SELECT COUNT(*) as c FROM organizations').get() as { c: number }).c;
  const totalContent = (db.prepare('SELECT COUNT(*) as c FROM content_items').get() as { c: number }).c;
  const reviewContent = (
    db.prepare("SELECT COUNT(*) as c FROM content_items WHERE publication_status = 'review'").get() as { c: number }
  ).c;
  const pendingModeration = (
    db.prepare("SELECT COUNT(*) as c FROM moderation_items WHERE status = 'pending'").get() as { c: number }
  ).c;
  const activeSources = (db.prepare("SELECT COUNT(*) as c FROM sources WHERE status = 'active'").get() as { c: number }).c;
  const totalSources = (db.prepare('SELECT COUNT(*) as c FROM sources').get() as { c: number }).c;

  const sources = db.prepare('SELECT * FROM sources ORDER BY name ASC').all();
  const moderationQueue = db.prepare('SELECT * FROM moderation_items ORDER BY created_at DESC LIMIT 50').all();
  const rankingConfigs = db.prepare('SELECT * FROM ranking_configs').all();
  const aiConfig = getAiConfig(db);
  const auditLogs = db.prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 30').all();

  const topicMap = getTopicMap(db);
  const allContentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
       FROM content_items ci JOIN persons p ON p.id = ci.author_id ORDER BY ci.ingested_at DESC LIMIT 40`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    stats: {
      totalKols,
      verifiedKols,
      unverifiedKols,
      totalOrgs,
      totalContent,
      reviewContent,
      pendingModeration,
      activeSources,
      totalSources,
    },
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
      action: String(a.action),
      targetId: a.target_id ? String(a.target_id) : null,
      details: JSON.parse(String(a.details_json || '{}')),
      createdAt: String(a.created_at),
    })),
  });
});

adminRouter.patch('/people/:id', requireAdmin, (req, res) => {
  const { verificationStatus, editorialRanks, shortBioFa, domains } = req.body as {
    verificationStatus?: 'verified' | 'unverified' | 'rejected';
    editorialRanks?: Partial<Record<DomainSlug, number>>;
    shortBioFa?: string;
    domains?: DomainSlug[];
  };
  const db = getDb();
  const row = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'متفکر یافت نشد.' });
    return;
  }

  if (verificationStatus) {
    db.prepare('UPDATE persons SET verification_status = ? WHERE id = ?').run(verificationStatus, req.params.id);
  }
  if (editorialRanks) {
    const merged = { ...JSON.parse(String(row.editorial_ranks_json || '{}')), ...editorialRanks };
    db.prepare('UPDATE persons SET editorial_ranks_json = ? WHERE id = ?').run(JSON.stringify(merged), req.params.id);
  }
  if (shortBioFa?.trim()) {
    db.prepare('UPDATE persons SET short_bio_fa = ? WHERE id = ?').run(shortBioFa.trim(), req.params.id);
  }
  if (Array.isArray(domains) && domains.length > 0) {
    db.prepare('UPDATE persons SET domains_json = ? WHERE id = ?').run(JSON.stringify(domains), req.params.id);
  }

  logAdminAction('UPDATE_PERSON', req.params.id, { verificationStatus, editorialRanks });
  const updated = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id) as Record<string, unknown>;
  res.json({ person: mapPersonRow(updated) });
});

adminRouter.post('/moderation/:id/resolve', requireAdmin, (req, res) => {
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
        ) VALUES (?, ?, ?, 'person', 'person', ?, ?, 'confirmed', 'تایید شده پس از بررسی تحریریه', ?, 0.9, ?, ?)`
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

  logAdminAction('RESOLVE_MODERATION', req.params.id, { decision, itemType: item.item_type });
  res.json({ ok: true });
});

adminRouter.patch('/sources/:id', requireAdmin, (req, res) => {
  const { status, pollIntervalHours } = req.body as { status?: 'active' | 'paused'; pollIntervalHours?: number };
  const db = getDb();
  if (status === 'active' || status === 'paused') {
    db.prepare('UPDATE sources SET status = ? WHERE id = ?').run(status, req.params.id);
  }
  if (typeof pollIntervalHours === 'number' && pollIntervalHours >= 1) {
    db.prepare('UPDATE sources SET poll_interval_hours = ? WHERE id = ?').run(pollIntervalHours, req.params.id);
  }
  logAdminAction('UPDATE_SOURCE', req.params.id, { status, pollIntervalHours });
  res.json({ ok: true });
});

adminRouter.put('/ranking-configs/:domain', requireAdmin, (req, res) => {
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

  logAdminAction('UPDATE_RANKING_CONFIG', req.params.domain, req.body);
  res.json({ ok: true });
});

adminRouter.put('/ai-config', requireAdmin, (req, res) => {
  const next = req.body as Partial<AiConfig>;
  const db = getDb();
  const current = getAiConfig(db);
  const merged: AiConfig = { ...current, ...next };
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value_json) VALUES ('ai_config', ?)").run(
    JSON.stringify(merged)
  );
  logAdminAction('UPDATE_AI_CONFIG', null, { model: merged.model, promptVersion: merged.promptVersion });
  res.json({ aiConfig: merged });
});

// === REAL GEMINI AI CONTENT INGESTION & SUMMARIZATION PIPELINE ===

adminRouter.post('/content/ingest', requireAdmin, async (req, res) => {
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
    res.status(400).json({ error: 'نشانی منبع و شناسه متفکر الزامی است.' });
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
    res.status(404).json({ error: 'متفکر انتخاب‌شده یافت نشد.' });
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

  // Deduplication check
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

    logAdminAction('INGEST_CONTENT_AI', id, {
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

adminRouter.patch('/content/:id', requireAdmin, (req, res) => {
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
  logAdminAction('UPDATE_CONTENT', req.params.id, { publicationStatus });
  res.json({ ok: true });
});

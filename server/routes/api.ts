import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type {
  ContentItem,
  DomainSlug,
  EntitySourceLink,
  EntityType,
  GraphNode,
  RelationshipEdge,
  Topic,
  UnifiedEntityType,
} from '../../src/types/darticle';
import { getDb } from '../db/schema';
import {
  getRankingConfig,
  getTopicMap,
  mapCareerEventRow,
  mapContentRow,
  mapInvestmentRow,
  mapPersonRow,
  mapPersonalNetworkRow,
  mapRelationshipRow,
  mapResearchCheckpointRow,
} from '../db/queries';
import {
  computeDeterministicGraphLayout,
  isSafePublicHttpUrl,
  matchBilingualText,
  reorderPersonList,
} from '../lib/engine';
import { classifyOrgEntityType } from '../lib/graphEngine';
import {
  getCachedExplorePayload,
  invalidateExploreCacheForUser,
  rankExploreDiscovery,
  rankHomeFeed,
  setCachedExplorePayload,
  type ExploreUserSignals,
} from '../lib/recommendationEngine';
import { generateDiceUsername, validateUsername } from '../lib/transliteration';
import {
  clearSessionCookie,
  hashPassword,
  requireUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthedRequest,
} from '../middleware/auth';

export const apiRouter = express.Router();

const MAX_PERSONAL_NETWORKS = 10;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

function extractXHandle(xUrlOrHandle?: string | null): string | null {
  if (!xUrlOrHandle) return null;
  const trimmed = xUrlOrHandle.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('@')) return trimmed;
  const m = trimmed.match(/(?:x\.com|twitter\.com)\/@?([A-Za-z0-9_]+)/i);
  return m ? `@${m[1]}` : null;
}

function isUsernameTakenInDb(candidateLower: string, excludeUserId?: string): boolean {
  const db = getDb();
  const row = excludeUserId
    ? db.prepare('SELECT id FROM users WHERE username_lower = ? AND id != ?').get(candidateLower, excludeUserId)
    : db.prepare('SELECT id FROM users WHERE username_lower = ?').get(candidateLower);
  return Boolean(row);
}

function getFollowedEntityIds(userId?: string): Set<string> {
  if (!userId) return new Set();
  const db = getDb();
  const rows = db.prepare('SELECT entity_id FROM user_entity_follows WHERE user_id = ?').all(userId) as Array<{
    entity_id: string;
  }>;
  return new Set(rows.map((r) => r.entity_id));
}

function getFollowedTopicIds(userId?: string): Set<string> {
  if (!userId) return new Set();
  const db = getDb();
  const rows = db.prepare('SELECT topic_id FROM user_topic_follows WHERE user_id = ?').all(userId) as Array<{
    topic_id: string;
  }>;
  return new Set(rows.map((r) => r.topic_id));
}

function logInteractionEvent(
  userId: string | undefined,
  eventType: 'view' | 'open_source' | 'search' | 'follow' | 'like' | 'save',
  targetType: 'content' | 'entity' | 'topic' | 'query',
  targetId: string,
  metadata: Record<string, unknown> = {}
): void {
  if (!userId) return;
  const db = getDb();
  db.prepare(
    `INSERT INTO user_interaction_events (id, user_id, event_type, target_type, target_id, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `evt-${crypto.randomBytes(6).toString('hex')}`,
    userId,
    eventType,
    targetType,
    targetId,
    JSON.stringify(metadata),
    new Date().toISOString()
  );
  invalidateExploreCacheForUser(userId);
}

function detectSourceLinkType(rawUrl: string): EntitySourceLink['sourceType'] {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes('x.com') || host.includes('twitter.com')) return 'x';
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('linkedin.com')) return 'linkedin';
    if (host.includes('github.com')) return 'github';
    if (host.includes('substack.com')) return 'substack';
    if (host.includes('wikipedia.org')) return 'wikipedia';
    return 'website';
  } catch {
    return 'other';
  }
}

function extractNumericXIdFromLinks(links: EntitySourceLink[], explicitNumericId?: string): string | null {
  if (explicitNumericId && /^\d{4,25}$/.test(explicitNumericId.trim())) {
    return explicitNumericId.trim();
  }
  for (const link of links) {
    const match = link.url.match(/x\.com\/i\/user\/(\d+)/i);
    if (match?.[1]) return match[1];
  }
  return null;
}

function createDefaultUniversesAndFollows(userId: string, interests: string[], now: string): void {
  const db = getDb();
  const starterLists: Array<{ name: string; domain: DomainSlug; people: string[] }> = [
    { name: 'هوش مصنوعی من', domain: 'ai', people: ['sam-altman', 'elon-musk', 'jensen-huang', 'demis-hassabis', 'dario-amodei'] },
    { name: 'بازارهای مالی من', domain: 'finance', people: ['warren-buffett', 'howard-marks', 'ray-dalio', 'mohnish-pabrai', 'michael-burry'] },
    { name: 'استارتاپ‌های من', domain: 'startups', people: ['elon-musk', 'peter-thiel', 'paul-graham', 'marc-andreessen', 'patrick-collison'] },
  ];

  const insUni = db.prepare(
    'INSERT INTO user_universes (id, user_id, name, domain, is_public, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  );
  const insItem = db.prepare(
    'INSERT OR IGNORE INTO user_universe_items (universe_id, person_id, rank_order, personal_tags_json) VALUES (?, ?, ?, ?)'
  );
  const insFollow = db.prepare(
    'INSERT OR IGNORE INTO user_entity_follows (user_id, entity_id, created_at) VALUES (?, ?, ?)'
  );

  for (const list of starterLists) {
    if (interests.length === 0 || interests.includes(list.domain) || list.domain === 'ai') {
      const uid = `uni-${crypto.randomBytes(6).toString('hex')}`;
      insUni.run(uid, userId, list.name, list.domain, now);
      list.people.forEach((pid, idx) => {
        insItem.run(uid, pid, idx + 1, '[]');
        insFollow.run(userId, pid, now);
      });
    }
  }

  // Starter topic follows aligned with interests
  const topicDefaults: Record<string, string[]> = {
    ai: ['ai-root', 'ai-agents', 'llm-models'],
    finance: ['finance-root', 'value-investing', 'interest-rates'],
    startups: ['startups-root', 'venture-capital'],
    technology: ['ai-infrastructure', 'semiconductors'],
  };
  const insTopicFollow = db.prepare(
    'INSERT OR IGNORE INTO user_topic_follows (user_id, topic_id, created_at) VALUES (?, ?, ?)'
  );
  for (const dom of interests) {
    for (const tid of topicDefaults[dom] ?? []) {
      insTopicFollow.run(userId, tid, now);
    }
  }
}

function buildUserResponse(userRow: Record<string, unknown>, interests: string[]) {
  return {
    id: String(userRow.id),
    email: String(userRow.email),
    username: userRow.username ? String(userRow.username) : null,
    displayName: String(userRow.display_name),
    bioFa: userRow.bio_fa ? String(userRow.bio_fa) : null,
    avatarUrl: userRow.avatar_url ? String(userRow.avatar_url) : null,
    isPublicProfile: Boolean(userRow.is_public_profile ?? 1),
    role: String(userRow.role || 'user'),
    interests,
    onboardingCompleted: Boolean(userRow.onboarding_completed),
    languagePref: String(userRow.language_pref || 'fa'),
  };
}

// === AUTHENTICATION & USER PROFILE / IDENTITY ===

apiRouter.post('/auth/register', (req: AuthedRequest, res) => {
  const { email, password, displayName, username, interests } = req.body as {
    email?: string;
    password?: string;
    displayName?: string;
    username?: string;
    interests?: string[];
  };

  if (!email || !password || password.length < 6) {
    res.status(400).json({ error: 'ایمیل معتبر و رمز عبور حداقل ۶ کاراکتری الزامی است.' });
    return;
  }

  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (exists) {
    res.status(409).json({ error: 'این ایمیل قبلاً ثبت شده است.' });
    return;
  }

  const cleanDisplayName = (displayName || cleanEmail.split('@')[0]).trim();
  let finalUsername: string;
  if (username?.trim()) {
    const check = validateUsername(username);
    if (!check.valid) {
      res.status(400).json({ error: check.errorFa || 'نام کاربری نامعتبر است.' });
      return;
    }
    if (isUsernameTakenInDb(check.normalized.toLowerCase())) {
      res.status(409).json({ error: 'این نام کاربری قبلاً انتخاب شده است.' });
      return;
    }
    finalUsername = check.normalized;
  } else {
    finalUsername = generateDiceUsername(cleanDisplayName, (c) => isUsernameTakenInDb(c));
  }

  const userId = `usr-${crypto.randomBytes(8).toString('hex')}`;
  const now = new Date().toISOString();
  const chosenInterests = Array.isArray(interests) && interests.length > 0 ? interests : ['ai', 'finance', 'startups'];

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (
        id, email, username, username_lower, display_name, password_hash, role,
        language_pref, onboarding_completed, briefing_frequency, plan_tier, is_public_profile, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'user', 'fa', 1, 'daily', 'free', 1, ?)`
    ).run(
      userId,
      cleanEmail,
      finalUsername,
      finalUsername.toLowerCase(),
      cleanDisplayName,
      hashPassword(password),
      now
    );

    const insInt = db.prepare('INSERT OR IGNORE INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of chosenInterests) insInt.run(userId, i);
    createDefaultUniversesAndFollows(userId, chosenInterests, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const token = signSessionToken({ userId, email: cleanEmail, role: 'user' });
  setSessionCookie(req, res, 'darticle_session', token);
  const createdRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  res.status(201).json({
    token,
    user: buildUserResponse(createdRow, chosenInterests),
  });
});

apiRouter.post('/auth/login', (req: AuthedRequest, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'ایمیل و رمز عبور الزامی است.' });
    return;
  }
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as
    | Record<string, unknown>
    | undefined;

  if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
    res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است.' });
    return;
  }

  const userId = String(userRow.id);
  const role = String(userRow.role || 'user') as 'user' | 'admin' | 'super_admin' | 'system';
  const interests = (
    db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
      interest_slug: string;
    }>
  ).map((r) => r.interest_slug);

  const token = signSessionToken({ userId, email: cleanEmail, role });
  setSessionCookie(req, res, 'darticle_session', token);
  res.json({
    token,
    user: buildUserResponse(userRow, interests),
  });
});

apiRouter.post('/auth/guest', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = `usr-${crypto.randomBytes(6).toString('hex')}`;
  const email = `guest-${userId.slice(-6)}@darticle.local`;
  const now = new Date().toISOString();
  const interests = ['ai', 'finance', 'startups'];
  const username = generateDiceUsername('پژوهشگر', (c) => isUsernameTakenInDb(c));

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (
        id, email, username, username_lower, display_name, password_hash, role,
        language_pref, onboarding_completed, briefing_frequency, plan_tier, is_public_profile, created_at
      ) VALUES (?, ?, ?, ?, ?, '!GUEST_SESSION!', 'user', 'fa', 1, 'daily', 'free', 1, ?)`
    ).run(userId, email, username, username.toLowerCase(), 'پژوهشگر مهمان', now);

    const insInt = db.prepare('INSERT INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of interests) insInt.run(userId, i);
    createDefaultUniversesAndFollows(userId, interests, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const token = signSessionToken({ userId, email, role: 'user' });
  setSessionCookie(req, res, 'darticle_session', token);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  res.status(201).json({
    token,
    user: buildUserResponse(row, interests),
  });
});

apiRouter.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res, 'darticle_session');
  res.json({ ok: true });
});

apiRouter.get('/auth/me', (req: AuthedRequest, res) => {
  if (!req.user) {
    res.json({ user: null });
    return;
  }
  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId) as
    | Record<string, unknown>
    | undefined;
  if (!userRow) {
    res.json({ user: null });
    return;
  }
  const interests = (
    db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(req.user.userId) as Array<{
      interest_slug: string;
    }>
  ).map((r) => r.interest_slug);

  res.json({
    user: buildUserResponse(userRow, interests),
  });
});

apiRouter.get('/users/username/check', (req: AuthedRequest, res) => {
  const raw = String(req.query.username || '');
  const validation = validateUsername(raw);
  if (!validation.valid) {
    res.json({ available: false, valid: false, normalized: validation.normalized, error: validation.errorFa });
    return;
  }
  const taken = isUsernameTakenInDb(validation.normalized.toLowerCase(), req.user?.userId);
  res.json({
    available: !taken,
    valid: true,
    normalized: validation.normalized,
    error: taken ? 'این نام کاربری قبلاً توسط کاربر دیگری انتخاب شده است.' : null,
  });
});

apiRouter.post('/users/username/dice', (req: AuthedRequest, res) => {
  const { seedText } = req.body as { seedText?: string };
  let seed = seedText?.trim() || '';
  if (!seed && req.user) {
    const db = getDb();
    const row = db.prepare('SELECT display_name FROM users WHERE id = ?').get(req.user.userId) as
      | { display_name: string }
      | undefined;
    seed = row?.display_name || '';
  }
  const suggested = generateDiceUsername(seed || 'darticle', (cand) =>
    isUsernameTakenInDb(cand, req.user?.userId)
  );
  res.json({ username: suggested });
});

apiRouter.put('/users/profile', requireUser, (req: AuthedRequest, res) => {
  const { displayName, username, bioFa, isPublicProfile, languagePref, interests } = req.body as {
    displayName?: string;
    username?: string;
    bioFa?: string;
    isPublicProfile?: boolean;
    languagePref?: string;
    interests?: string[];
  };
  const db = getDb();
  const userId = req.user!.userId;

  if (username !== undefined) {
    const check = validateUsername(username);
    if (!check.valid) {
      res.status(400).json({ error: check.errorFa || 'نام کاربری نامعتبر است.' });
      return;
    }
    if (isUsernameTakenInDb(check.normalized.toLowerCase(), userId)) {
      res.status(409).json({ error: 'این نام کاربری قبلاً انتخاب شده است.' });
      return;
    }
    db.prepare('UPDATE users SET username = ?, username_lower = ? WHERE id = ?').run(
      check.normalized,
      check.normalized.toLowerCase(),
      userId
    );
  }
  if (displayName?.trim()) {
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName.trim().slice(0, 80), userId);
  }
  if (bioFa !== undefined) {
    db.prepare('UPDATE users SET bio_fa = ? WHERE id = ?').run(bioFa.trim().slice(0, 320), userId);
  }
  if (typeof isPublicProfile === 'boolean') {
    db.prepare('UPDATE users SET is_public_profile = ? WHERE id = ?').run(isPublicProfile ? 1 : 0, userId);
  }
  if (languagePref) {
    db.prepare('UPDATE users SET language_pref = ? WHERE id = ?').run(languagePref, userId);
  }
  if (Array.isArray(interests)) {
    db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(userId);
    const ins = db.prepare('INSERT OR IGNORE INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of interests) ins.run(userId, i);
  }
  invalidateExploreCacheForUser(userId);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
  const curInterests = (
    db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
      interest_slug: string;
    }>
  ).map((r) => r.interest_slug);

  res.json({ user: buildUserResponse(row, curInterests) });
});

apiRouter.post('/users/avatar', requireUser, (req: AuthedRequest, res) => {
  const { dataUrl } = req.body as { dataUrl?: string };
  if (!dataUrl || typeof dataUrl !== 'string') {
    res.status(400).json({ error: 'فایل تصویر پروفایل ارسال نشده است.' });
    return;
  }

  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    res.status(400).json({ error: 'فرمت تصویر باید PNG، JPEG یا WebP باشد.' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_AVATAR_BYTES) {
    res.status(400).json({ error: 'حجم تصویر پروفایل باید حداکثر ۲ مگابایت باشد.' });
    return;
  }

  // Magic-byte signature check
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isPng && !isJpeg && !isWebp) {
    res.status(400).json({ error: 'محتوای فایل تصویر معتبر نیست.' });
    return;
  }

  const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';
  const avatarDir = path.resolve(process.cwd(), 'data', 'uploads', 'avatars');
  if (!fs.existsSync(avatarDir)) {
    fs.mkdirSync(avatarDir, { recursive: true });
  }

  const userId = req.user!.userId;
  const db = getDb();
  const prevRow = db.prepare('SELECT avatar_url FROM users WHERE id = ?').get(userId) as
    | { avatar_url: string | null }
    | undefined;
  if (prevRow?.avatar_url && prevRow.avatar_url.startsWith('/api/v1/uploads/avatars/')) {
    const prevName = path.basename(prevRow.avatar_url);
    const prevFull = path.join(avatarDir, prevName);
    if (prevFull.startsWith(avatarDir) && fs.existsSync(prevFull)) {
      try {
        fs.unlinkSync(prevFull);
      } catch {
        // ignore cleanup error
      }
    }
  }

  const fileName = `${userId}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(avatarDir, fileName), buffer);
  const avatarUrl = `/api/v1/uploads/avatars/${fileName}`;
  db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(avatarUrl, userId);

  res.json({ avatarUrl });
});

apiRouter.get('/users/public/:username', (req: AuthedRequest, res) => {
  const clean = req.params.username.trim().replace(/^@+/, '').toLowerCase();
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE username_lower = ?').get(clean) as
    | Record<string, unknown>
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'کاربری با این نام کاربری یافت نشد.' });
    return;
  }

  const targetUserId = String(row.id);
  const isOwner = req.user?.userId === targetUserId;
  if (!row.is_public_profile && !isOwner) {
    res.status(403).json({ error: 'این پروفایل به‌صورت خصوصی تنظیم شده است.' });
    return;
  }

  const followedEntityRows = db
    .prepare(
      `SELECT p.* FROM user_entity_follows f
       JOIN persons p ON p.id = f.entity_id
       WHERE f.user_id = ? AND p.verification_status != 'rejected'
       ORDER BY f.created_at DESC`
    )
    .all(targetUserId) as Array<Record<string, unknown>>;

  const followedTopics = db
    .prepare(
      `SELECT t.* FROM user_topic_follows tf
       JOIN topics t ON t.id = tf.topic_id
       WHERE tf.user_id = ?`
    )
    .all(targetUserId) as Array<Record<string, unknown>>;

  const followedEntities = followedEntityRows.map((r) => mapPersonRow(r));
  res.json({
    profile: {
      username: String(row.username),
      displayName: String(row.display_name),
      bioFa: row.bio_fa ? String(row.bio_fa) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: String(row.created_at),
      counts: {
        people: followedEntities.filter((e) => e.entityType === 'person').length,
        organizations: followedEntities.filter((e) => e.entityType !== 'person').length,
        topics: followedTopics.length,
      },
      followedEntities,
      followedTopics: followedTopics.map((t) => ({
        id: String(t.id),
        slug: String(t.slug),
        nameEn: String(t.name_en),
        nameFa: String(t.name_fa),
        domain: String(t.domain),
      })),
    },
    // Strictly never expose private saves, private personal networks, or negative feedback!
  });
});

apiRouter.put('/users/onboarding', requireUser, (req: AuthedRequest, res) => {
  const { interests, customRanks } = req.body as {
    interests?: string[];
    customRanks?: Record<string, string[]>;
  };
  const db = getDb();
  const userId = req.user!.userId;
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    if (Array.isArray(interests) && interests.length > 0) {
      db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(userId);
      const ins = db.prepare('INSERT INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
      for (const i of interests) ins.run(userId, i);
    }

    if (customRanks && typeof customRanks === 'object') {
      const insFollow = db.prepare(
        'INSERT OR IGNORE INTO user_entity_follows (user_id, entity_id, created_at) VALUES (?, ?, ?)'
      );
      for (const [domain, personIds] of Object.entries(customRanks)) {
        if (!Array.isArray(personIds) || personIds.length === 0) continue;
        let uni = db
          .prepare('SELECT id FROM user_universes WHERE user_id = ? AND domain = ?')
          .get(userId, domain) as { id: string } | undefined;
        if (!uni) {
          const uid = `uni-${crypto.randomBytes(6).toString('hex')}`;
          const label = domain === 'ai' ? 'هوش مصنوعی من' : domain === 'finance' ? 'بازارهای مالی من' : 'استارتاپ‌های من';
          db.prepare(
            'INSERT INTO user_universes (id, user_id, name, domain, is_public, created_at) VALUES (?, ?, ?, ?, 0, ?)'
          ).run(uid, userId, label, domain, now);
          uni = { id: uid };
        }
        db.prepare('DELETE FROM user_universe_items WHERE universe_id = ?').run(uni.id);
        const insItem = db.prepare(
          'INSERT OR IGNORE INTO user_universe_items (universe_id, person_id, rank_order, personal_tags_json) VALUES (?, ?, ?, ?)'
        );
        personIds.forEach((pid, idx) => {
          insItem.run(uni!.id, pid, idx + 1, '[]');
          insFollow.run(userId, pid, now);
        });
      }
    }

    db.prepare('UPDATE users SET onboarding_completed = 1 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  invalidateExploreCacheForUser(userId);
  res.json({ ok: true });
});

apiRouter.put('/users/preferences', requireUser, (req: AuthedRequest, res) => {
  const { displayName, languagePref, interests } = req.body as {
    displayName?: string;
    languagePref?: string;
    interests?: string[];
  };
  const db = getDb();
  const userId = req.user!.userId;

  if (displayName?.trim()) {
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName.trim(), userId);
  }
  if (languagePref) {
    db.prepare('UPDATE users SET language_pref = ? WHERE id = ?').run(languagePref, userId);
  }
  if (Array.isArray(interests)) {
    db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(userId);
    const ins = db.prepare('INSERT OR IGNORE INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of interests) ins.run(userId, i);
  }
  invalidateExploreCacheForUser(userId);
  res.json({ ok: true });
});

apiRouter.get('/users/activity', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const topicMap = getTopicMap(db);
  const followedEntityIds = getFollowedEntityIds(userId);
  const { contentType, entityId, topicId, q } = req.query as Record<string, string | undefined>;

  const loadByJoin = (table: string, orderCol: string) => {
    const rows = db
      .prepare(
        `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
                p.entity_type as author_entity_type, p.image_url as author_image_url,
                p.verification_status as author_verification_status
         FROM ${table} t
         JOIN content_items ci ON ci.id = t.content_id
         JOIN persons p ON p.id = ci.author_id
         WHERE t.user_id = ?
         ORDER BY t.${orderCol} DESC`
      )
      .all(userId) as Array<Record<string, unknown>>;

    let items = rows.map((r) => mapContentRow(db, r, topicMap, userId, followedEntityIds));
    if (contentType && contentType !== 'all') {
      items = items.filter((i) =>
        contentType === 'tweet' ? i.contentType === 'tweet' || i.contentType === 'thread' : i.contentType === contentType
      );
    }
    if (entityId && entityId !== 'all') {
      items = items.filter((i) => i.authorId === entityId);
    }
    if (topicId && topicId !== 'all') {
      items = items.filter((i) => i.topicIds.includes(topicId));
    }
    if (q?.trim()) {
      items = items.filter((i) =>
        matchBilingualText(q, [i.persianTitle, i.originalTitle, i.persianSummary, i.authorNameFa, i.authorName])
      );
    }
    return items;
  };

  const liked = loadByJoin('content_likes', 'created_at');
  const saved = loadByJoin('content_saves', 'created_at');

  // Reversible Explore Not Interested preferences
  const negRows = db
    .prepare('SELECT id, scope_type, target_id, created_at FROM user_negative_preferences WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{ id: string; scope_type: string; target_id: string; created_at: string }>;

  // Interest Evolution computed strictly from real user follows/likes/saves
  const domainCounts: Record<string, number> = { ai: 0, finance: 0, startups: 0, technology: 0 };
  for (const item of [...liked, ...saved]) {
    for (const d of item.domains) {
      domainCounts[d] = (domainCounts[d] ?? 0) + 1;
    }
  }
  const followedRows = db
    .prepare('SELECT p.domains_json FROM user_entity_follows f JOIN persons p ON p.id = f.entity_id WHERE f.user_id = ?')
    .all(userId) as Array<{ domains_json: string }>;
  for (const r of followedRows) {
    for (const d of JSON.parse(r.domains_json || '[]') as string[]) {
      domainCounts[d] = (domainCounts[d] ?? 0) + 2;
    }
  }

  res.json({
    liked,
    saved, // strictly private to authenticated owner
    notInterested: negRows.map((n) => ({
      id: n.id,
      scopeType: n.scope_type,
      targetId: n.target_id,
      createdAt: n.created_at,
    })),
    interestEvolution: Object.entries(domainCounts)
      .map(([domain, weight]) => ({ domain, weight }))
      .filter((x) => x.weight > 0)
      .sort((a, b) => b.weight - a.weight),
  });
});

// === FOLLOWS (UNIFIED ENTITIES + TOPICS + CUSTOM TAXONOMIES) ===

apiRouter.get('/follows', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const followedEntityIds = getFollowedEntityIds(userId);
  const followedTopicIds = getFollowedTopicIds(userId);

  const entityRows = db
    .prepare(
      `SELECT p.* FROM user_entity_follows f
       JOIN persons p ON p.id = f.entity_id
       WHERE f.user_id = ? AND p.verification_status != 'rejected'
       ORDER BY f.created_at DESC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const topicRows = db
    .prepare(
      `SELECT t.* FROM user_topic_follows tf
       JOIN topics t ON t.id = tf.topic_id
       WHERE tf.user_id = ?`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const customTaxRows = db
    .prepare('SELECT * FROM user_custom_taxonomies WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<Record<string, unknown>>;

  res.json({
    entityIds: Array.from(followedEntityIds),
    topicIds: Array.from(followedTopicIds),
    followedEntities: entityRows.map((r) => mapPersonRow(r, followedEntityIds)),
    followedTopics: topicRows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      nameEn: String(r.name_en),
      nameFa: String(r.name_fa),
      parentId: (r.parent_id as string | null) ?? null,
      domain: String(r.domain) as DomainSlug,
      descriptionFa: String(r.description_fa),
      relatedTopicIds: JSON.parse(String(r.related_topic_ids_json || '[]')),
      isFollowed: true,
    })),
    customTaxonomies: customTaxRows.map((r) => ({
      id: String(r.id),
      kind: String(r.kind) as 'domain' | 'topic',
      nameFa: String(r.name_fa),
      nameEn: String(r.name_en),
      slug: String(r.slug),
      createdAt: String(r.created_at),
    })),
  });
});

apiRouter.post('/follows/entities/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const entityId = req.params.id;
  const exists = db.prepare("SELECT id FROM persons WHERE id = ? AND verification_status != 'rejected'").get(entityId);
  if (!exists) {
    res.status(404).json({ error: 'موجودیت یافت نشد.' });
    return;
  }

  const already = db
    .prepare('SELECT 1 FROM user_entity_follows WHERE user_id = ? AND entity_id = ?')
    .get(userId, entityId);
  if (already) {
    db.prepare('DELETE FROM user_entity_follows WHERE user_id = ? AND entity_id = ?').run(userId, entityId);
  } else {
    db.prepare('INSERT INTO user_entity_follows (user_id, entity_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      entityId,
      new Date().toISOString()
    );
    logInteractionEvent(userId, 'follow', 'entity', entityId);
  }
  invalidateExploreCacheForUser(userId);
  const followerCount = (
    db.prepare('SELECT COUNT(*) as c FROM user_entity_follows WHERE entity_id = ?').get(entityId) as { c: number }
  ).c;
  res.json({ followed: !already, followerCount });
});

apiRouter.post('/follows/topics/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const topicId = req.params.id;
  const exists = db.prepare('SELECT id FROM topics WHERE id = ?').get(topicId);
  if (!exists) {
    res.status(404).json({ error: 'موضوع یافت نشد.' });
    return;
  }
  const already = db
    .prepare('SELECT 1 FROM user_topic_follows WHERE user_id = ? AND topic_id = ?')
    .get(userId, topicId);
  if (already) {
    db.prepare('DELETE FROM user_topic_follows WHERE user_id = ? AND topic_id = ?').run(userId, topicId);
  } else {
    db.prepare('INSERT INTO user_topic_follows (user_id, topic_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      topicId,
      new Date().toISOString()
    );
    logInteractionEvent(userId, 'follow', 'topic', topicId);
  }
  invalidateExploreCacheForUser(userId);
  res.json({ followed: !already });
});

apiRouter.get('/taxonomies/custom', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM user_custom_taxonomies WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      kind: String(r.kind),
      nameFa: String(r.name_fa),
      nameEn: String(r.name_en),
      slug: String(r.slug),
      createdAt: String(r.created_at),
    })),
  });
});

apiRouter.post('/taxonomies/custom', requireUser, (req: AuthedRequest, res) => {
  const { kind, nameFa, nameEn } = req.body as { kind?: 'domain' | 'topic'; nameFa?: string; nameEn?: string };
  if ((kind !== 'domain' && kind !== 'topic') || (!nameFa?.trim() && !nameEn?.trim())) {
    res.status(400).json({ error: 'نوع و عنوان دامنه یا موضوع شخصی الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `ctax-${crypto.randomBytes(6).toString('hex')}`;
  const labelFa = (nameFa || nameEn || '').trim();
  const labelEn = (nameEn || nameFa || '').trim();
  const slug =
    labelEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || id;
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO user_custom_taxonomies (id, user_id, kind, name_fa, name_en, slug, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, req.user!.userId, kind, labelFa, labelEn, slug, now);

  res.status(201).json({
    item: { id, kind, nameFa: labelFa, nameEn: labelEn, slug, createdAt: now },
  });
});

apiRouter.delete('/taxonomies/custom/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare('DELETE FROM user_custom_taxonomies WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  res.json({ ok: true });
});

apiRouter.post('/taxonomies/propose', requireUser, (req: AuthedRequest, res) => {
  const { proposalType, nameFa, nameEn, parentId, domain, descriptionFa } = req.body as {
    proposalType?: 'domain' | 'topic' | 'subtopic';
    nameFa?: string;
    nameEn?: string;
    parentId?: string;
    domain?: string;
    descriptionFa?: string;
  };
  if (!nameFa?.trim() || !nameEn?.trim()) {
    res.status(400).json({ error: 'عنوان فارسی و انگلیسی برای پیشنهاد به تحریریه الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `txp-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO taxonomy_proposals (id, proposal_type, name_fa, name_en, parent_id, domain, description_fa, submitted_by, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
  ).run(
    id,
    proposalType || 'topic',
    nameFa.trim(),
    nameEn.trim(),
    parentId || null,
    domain || 'technology',
    (descriptionFa || '').trim(),
    req.user!.userId,
    new Date().toISOString()
  );
  res.status(201).json({ id, status: 'pending' });
});

// === DARTICLE 2.0 HOME FEED (PRIORITIZED FOLLOWING + TOPIC RECOMMENDATIONS) ===

apiRouter.get('/home', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user?.userId;
  const { domain, contentType, topicId, q } = req.query as Record<string, string | undefined>;
  const topicMap = getTopicMap(db);
  const followedEntityIds = getFollowedEntityIds(userId);
  const followedTopicIds = getFollowedTopicIds(userId);

  const userInterests = userId
    ? (
        db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
          interest_slug: string;
        }>
      ).map((r) => r.interest_slug)
    : [];

  // If anonymous or brand new with zero follows, return empty state signal alongside starter metadata
  if (!userId || (followedEntityIds.size === 0 && followedTopicIds.size === 0)) {
    res.json({
      items: [],
      followedCount: 0,
      recommendedCount: 0,
      followedEntityCount: followedEntityIds.size,
      followedTopicCount: followedTopicIds.size,
      isEmptyOnboarding: true,
    });
    return;
  }

  const rows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.entity_type as author_entity_type, p.image_url as author_image_url,
              p.verification_status as author_verification_status,
              p.editorial_ranks_json
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const editorialMap = new Map<string, Partial<Record<DomainSlug, number>>>();
  let items: ContentItem[] = rows.map((r) => {
    editorialMap.set(String(r.author_id), JSON.parse(String(r.editorial_ranks_json || '{}')));
    return mapContentRow(db, r, topicMap, userId, followedEntityIds);
  });

  if (domain && domain !== 'all') {
    items = items.filter((i) => i.domains.includes(domain as DomainSlug));
  }
  if (contentType && contentType !== 'all') {
    items = items.filter((i) =>
      contentType === 'tweet' ? i.contentType === 'tweet' || i.contentType === 'thread' : i.contentType === contentType
    );
  }
  if (topicId && topicId !== 'all') {
    items = items.filter((i) => i.topicIds.includes(topicId));
  }
  if (q?.trim()) {
    items = items.filter((i) =>
      matchBilingualText(q, [i.originalTitle, i.persianTitle, i.persianSummary, i.authorName, i.authorNameFa])
    );
  }

  const personalDomainRanks: Record<string, Record<string, number>> = {};
  const uniRows = db
    .prepare(
      `SELECT uu.domain, uui.person_id, uui.rank_order
       FROM user_universes uu
       JOIN user_universe_items uui ON uui.universe_id = uu.id
       WHERE uu.user_id = ?`
    )
    .all(userId) as Array<{ domain: string; person_id: string; rank_order: number }>;
  for (const r of uniRows) {
    if (!personalDomainRanks[r.domain]) personalDomainRanks[r.domain] = {};
    personalDomainRanks[r.domain][r.person_id] = r.rank_order;
  }

  const rankingConfig = getRankingConfig(db, domain && domain !== 'all' ? domain : 'all');
  const ranked = rankHomeFeed({
    items,
    editorialRanksByAuthor: editorialMap,
    followedEntityIds,
    followedTopicIds,
    userInterests,
    personalDomainRanks,
    config: rankingConfig,
  });

  res.json({
    items: ranked.items,
    followedCount: ranked.followedCount,
    recommendedCount: ranked.recommendedCount,
    followedEntityCount: followedEntityIds.size,
    followedTopicCount: followedTopicIds.size,
    isEmptyOnboarding: ranked.items.length === 0,
  });
});

// === DARTICLE 2.0 EXPLORE HYBRID ENGINE & GRANULAR NOT INTERESTED ===

function buildExploreSignalsForUser(userId?: string): ExploreUserSignals {
  const db = getDb();
  const followedEntityIds = getFollowedEntityIds(userId);
  const followedTopicIds = getFollowedTopicIds(userId);

  const userInterests = userId
    ? (
        db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
          interest_slug: string;
        }>
      ).map((r) => r.interest_slug)
    : ['ai', 'finance', 'startups'];

  const likedContentTopicIds = new Map<string, number>();
  const savedContentTopicIds = new Map<string, number>();
  const openedSourceEntityIds = new Set<string>();
  const viewedEntityIds = new Set<string>();
  const searchedKeywords: string[] = [];
  const notInterestedEntityIds = new Set<string>();
  const notInterestedTopicIds = new Set<string>();
  const notInterestedContentIds = new Set<string>();
  const collaborativeEntityScores = new Map<string, number>();

  if (userId) {
    const likedRows = db
      .prepare('SELECT ci.topic_ids_json FROM content_likes cl JOIN content_items ci ON ci.id = cl.content_id WHERE cl.user_id = ?')
      .all(userId) as Array<{ topic_ids_json: string }>;
    for (const r of likedRows) {
      for (const tid of JSON.parse(r.topic_ids_json || '[]') as string[]) {
        likedContentTopicIds.set(tid, (likedContentTopicIds.get(tid) ?? 0) + 1);
      }
    }

    const savedRows = db
      .prepare('SELECT ci.topic_ids_json FROM content_saves cs JOIN content_items ci ON ci.id = cs.content_id WHERE cs.user_id = ?')
      .all(userId) as Array<{ topic_ids_json: string }>;
    for (const r of savedRows) {
      for (const tid of JSON.parse(r.topic_ids_json || '[]') as string[]) {
        savedContentTopicIds.set(tid, (savedContentTopicIds.get(tid) ?? 0) + 1);
      }
    }

    const evtRows = db
      .prepare('SELECT event_type, target_type, target_id FROM user_interaction_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 120')
      .all(userId) as Array<{ event_type: string; target_type: string; target_id: string }>;
    for (const ev of evtRows) {
      if (ev.event_type === 'open_source' && ev.target_type === 'entity') openedSourceEntityIds.add(ev.target_id);
      if (ev.event_type === 'view' && ev.target_type === 'entity') viewedEntityIds.add(ev.target_id);
      if (ev.event_type === 'search' && ev.target_type === 'query') searchedKeywords.push(ev.target_id);
    }

    const negRows = db
      .prepare('SELECT scope_type, target_id FROM user_negative_preferences WHERE user_id = ?')
      .all(userId) as Array<{ scope_type: string; target_id: string }>;
    for (const neg of negRows) {
      if (neg.scope_type === 'entity') notInterestedEntityIds.add(neg.target_id);
      if (neg.scope_type === 'topic') notInterestedTopicIds.add(neg.target_id);
      if (neg.scope_type === 'content') notInterestedContentIds.add(neg.target_id);
    }

    // Collaborative overlap: find entities frequently co-followed by users who share at least one followed entity
    if (followedEntityIds.size > 0) {
      const myFollowedArr = Array.from(followedEntityIds);
      const placeholders = myFollowedArr.map(() => '?').join(',');
      const peerRows = db
        .prepare(
          `SELECT f2.entity_id, COUNT(DISTINCT f2.user_id) as overlap
           FROM user_entity_follows f1
           JOIN user_entity_follows f2 ON f1.user_id = f2.user_id
           WHERE f1.user_id != ? AND f1.entity_id IN (${placeholders})
             AND f2.entity_id NOT IN (${placeholders})
           GROUP BY f2.entity_id
           ORDER BY overlap DESC
           LIMIT 30`
        )
        .all(userId, ...myFollowedArr, ...myFollowedArr) as Array<{ entity_id: string; overlap: number }>;

      const maxOverlap = Math.max(1, ...peerRows.map((p) => p.overlap));
      for (const p of peerRows) {
        collaborativeEntityScores.set(p.entity_id, Number((p.overlap / maxOverlap).toFixed(3)));
      }
    }
  }

  return {
    userId,
    userInterests,
    followedEntityIds,
    followedTopicIds,
    likedContentTopicIds,
    savedContentTopicIds,
    openedSourceEntityIds,
    viewedEntityIds,
    searchedKeywords,
    notInterestedEntityIds,
    notInterestedTopicIds,
    notInterestedContentIds,
    collaborativeEntityScores,
  };
}

apiRouter.get('/explore', (req: AuthedRequest, res) => {
  const userId = req.user?.userId;
  const { domain, entityType, contentType, topicId, q } = req.query as Record<string, string | undefined>;
  const hasFilters = Boolean(
    (domain && domain !== 'all') ||
      (entityType && entityType !== 'all') ||
      (contentType && contentType !== 'all') ||
      (topicId && topicId !== 'all') ||
      q?.trim()
  );

  const cacheKey = `${userId || 'anon'}:${domain || 'all'}:${entityType || 'all'}:${contentType || 'all'}:${topicId || 'all'}:${q || ''}`;
  if (!hasFilters) {
    const cached = getCachedExplorePayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }
  }

  const db = getDb();
  const topicMap = getTopicMap(db);
  const followedEntityIds = getFollowedEntityIds(userId);

  const entityRows = db
    .prepare("SELECT * FROM persons WHERE verification_status != 'rejected'")
    .all() as Array<Record<string, unknown>>;
  const allEntities = entityRows.map((r) => mapPersonRow(r, followedEntityIds));

  const contentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.entity_type as author_entity_type, p.image_url as author_image_url,
              p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;
  const allContent = contentRows.map((r) => mapContentRow(db, r, topicMap, userId, followedEntityIds));

  const relRows = db.prepare('SELECT * FROM relationships').all() as Array<Record<string, unknown>>;
  const edges = relRows.map(mapRelationshipRow);
  const signals = buildExploreSignalsForUser(userId);

  const discovery = rankExploreDiscovery({
    entities: allEntities,
    contentItems: allContent,
    topics: topicMap,
    edges,
    signals,
  });

  // Apply explicit UI filters cleanly without breaking engine signals
  let filteredEntities = discovery.recommendedEntities;
  let filteredContent = discovery.recommendedContent;

  if (domain && domain !== 'all') {
    filteredEntities = filteredEntities.filter((e) => e.entity.domains.includes(domain));
    filteredContent = filteredContent.filter((c) => c.domains.includes(domain as DomainSlug));
  }
  if (entityType && entityType !== 'all') {
    if (entityType === 'orgs') {
      filteredEntities = filteredEntities.filter((e) => e.entity.entityType !== 'person');
    } else {
      filteredEntities = filteredEntities.filter((e) => e.entity.entityType === entityType);
    }
  }
  if (contentType && contentType !== 'all') {
    filteredContent = filteredContent.filter((c) =>
      contentType === 'tweet' ? c.contentType === 'tweet' || c.contentType === 'thread' : c.contentType === contentType
    );
  }
  if (topicId && topicId !== 'all') {
    filteredContent = filteredContent.filter((c) => c.topicIds.includes(topicId));
  }
  if (q?.trim()) {
    filteredEntities = filteredEntities.filter((e) =>
      matchBilingualText(q, [e.entity.name, e.entity.nameFa, e.entity.titleFa, ...e.entity.aliases])
    );
    filteredContent = filteredContent.filter((c) =>
      matchBilingualText(q, [c.persianTitle, c.originalTitle, c.persianSummary, c.authorNameFa, c.authorName])
    );
  }

  const pickSection = (pred: (e: (typeof filteredEntities)[number]) => boolean, max = 8) =>
    filteredEntities.filter(pred).slice(0, max);

  const payload = {
    recommendedForYou: filteredEntities.filter((e) => !e.alreadyFollowed).slice(0, 12),
    sections: {
      importantPeople: pickSection((e) => e.entity.entityType === 'person' && e.entity.verificationStatus === 'verified', 10),
      aiLeaders: pickSection((e) => e.entity.entityType === 'person' && e.entity.domains.includes('ai'), 8),
      investors: pickSection(
        (e) =>
          e.entity.entityType === 'person' &&
          (e.entity.roles.includes('Investor') || Boolean(e.entity.investmentProfile?.isInvestor)),
        8
      ),
      founders: pickSection(
        (e) => e.entity.entityType === 'person' && e.entity.roles.some((r) => r.toLowerCase().includes('founder')),
        8
      ),
      companiesAndLabs: pickSection(
        (e) => e.entity.entityType === 'company' || e.entity.entityType === 'research_lab' || e.entity.entityType === 'institution',
        10
      ),
      fundsAndVcs: pickSection((e) => e.entity.entityType === 'investment_firm' || e.entity.entityType === 'fund', 8),
    },
    recommendedContent: filteredContent,
    trendingTopics: discovery.trendingTopics.slice(0, 12),
  };

  if (!hasFilters) {
    setCachedExplorePayload(cacheKey, payload);
  }
  res.json(payload);
});

apiRouter.post('/explore/not-interested', requireUser, (req: AuthedRequest, res) => {
  const { scopeType, targetId, action, reason } = req.body as {
    scopeType?: 'entity' | 'topic' | 'content';
    targetId?: string;
    action?: 'add' | 'remove';
    reason?: string;
  };
  if (
    (scopeType !== 'entity' && scopeType !== 'topic' && scopeType !== 'content') ||
    !targetId?.trim()
  ) {
    res.status(400).json({ error: 'شناسه و محدوده بازخورد نامعتبر است.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.userId;
  if (action === 'remove') {
    db.prepare('DELETE FROM user_negative_preferences WHERE user_id = ? AND scope_type = ? AND target_id = ?').run(
      userId,
      scopeType,
      targetId.trim()
    );
  } else {
    db.prepare(
      `INSERT INTO user_negative_preferences (id, user_id, scope_type, target_id, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, scope_type, target_id) DO UPDATE SET created_at = excluded.created_at, reason = excluded.reason`
    ).run(
      `neg-${crypto.randomBytes(6).toString('hex')}`,
      userId,
      scopeType,
      targetId.trim(),
      reason?.trim() || 'Explore Not Interested',
      new Date().toISOString()
    );
  }
  invalidateExploreCacheForUser(userId);
  res.json({ ok: true, active: action !== 'remove' });
});

// === UNIFIED ENTITIES DIRECTORY, PROFILE, CAREER GRAPH, INVESTMENTS & USER SUBMISSIONS ===

function listUnifiedEntitiesHandler(req: AuthedRequest, res: express.Response) {
  const db = getDb();
  const followedIds = getFollowedEntityIds(req.user?.userId);
  const { q, entityType, domain, role, strategy, verification, sort, limit } = req.query as Record<
    string,
    string | undefined
  >;

  const rows = db.prepare("SELECT * FROM persons WHERE verification_status != 'rejected'").all() as Array<
    Record<string, unknown>
  >;
  let entities = rows.map((r) => mapPersonRow(r, followedIds));

  if (entityType && entityType !== 'all') {
    if (entityType === 'orgs') {
      entities = entities.filter((e) => e.entityType !== 'person');
    } else {
      entities = entities.filter((e) => e.entityType === entityType);
    }
  }
  if (domain && domain !== 'all') {
    entities = entities.filter((p) => p.domains.includes(domain));
  }
  if (role && role !== 'all') {
    entities = entities.filter((p) => p.roles.includes(role));
  }
  if (strategy && strategy !== 'all') {
    entities = entities.filter((p) => p.strategies.includes(strategy));
  }
  if (verification && verification !== 'all') {
    entities = entities.filter((p) => p.verificationStatus === verification);
  }
  if (q?.trim()) {
    entities = entities.filter((p) =>
      matchBilingualText(q, [p.name, p.nameFa, p.title, p.titleFa, ...p.aliases, ...p.communities])
    );
    logInteractionEvent(req.user?.userId, 'search', 'query', q.trim());
  }

  if (sort === 'wealth') {
    entities.sort((a, b) => (b.netWorthUsdBillions ?? -1) - (a.netWorthUsdBillions ?? -1));
  } else if (sort === 'experience') {
    entities.sort((a, b) => (b.investmentExperienceYears ?? -1) - (a.investmentExperienceYears ?? -1));
  } else if (sort === 'newest') {
    entities.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } else {
    const sortDomain = (domain && domain !== 'all' ? domain : 'finance') as DomainSlug;
    entities.sort((a, b) => {
      const minA = a.editorialRanks[sortDomain] ?? Math.min(...Object.values(a.editorialRanks).filter(Boolean), 999);
      const minB = b.editorialRanks[sortDomain] ?? Math.min(...Object.values(b.editorialRanks).filter(Boolean), 999);
      return minA - minB || a.name.localeCompare(b.name);
    });
  }

  const maxItems = limit ? Math.min(250, Math.max(1, Number(limit))) : 180;
  res.json({ total: entities.length, items: entities.slice(0, maxItems) });
}

function getUnifiedEntityDetailHandler(req: AuthedRequest, res: express.Response) {
  const db = getDb();
  const followedIds = getFollowedEntityIds(req.user?.userId);
  const row = db.prepare('SELECT * FROM persons WHERE id = ? OR slug = ?').get(req.params.id, req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'موجودیت مورد نظر یافت نشد.' });
    return;
  }
  const entity = mapPersonRow(row, followedIds);
  const topicMap = getTopicMap(db);

  if (req.user?.userId) {
    logInteractionEvent(req.user.userId, 'view', 'entity', entity.id);
  }

  // Content authored by OR mentioning/affiliated organizationId
  const contentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.entity_type as author_entity_type, p.image_url as author_image_url,
              p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
         AND (ci.author_id = ? OR ci.organization_ids_json LIKE ?)
       ORDER BY ci.published_at DESC`
    )
    .all(entity.id, `%"${entity.id}"%`) as Array<Record<string, unknown>>;

  const content = contentRows.map((r) => mapContentRow(db, r, topicMap, req.user?.userId, followedIds));

  const entityNameLookup = new Map<string, string>();
  for (const r of db.prepare('SELECT id, name_fa FROM persons').all() as Array<{ id: string; name_fa: string }>) {
    entityNameLookup.set(r.id, r.name_fa);
  }
  for (const r of db.prepare('SELECT id, name_fa FROM communities').all() as Array<{ id: string; name_fa: string }>) {
    if (!entityNameLookup.has(r.id)) entityNameLookup.set(r.id, r.name_fa);
  }

  const relRows = db
    .prepare('SELECT * FROM relationships WHERE source_id = ? OR target_id = ?')
    .all(entity.id, entity.id) as Array<Record<string, unknown>>;
  const relationships = relRows.map((row) => {
    const mapped = mapRelationshipRow(row);
    const otherId = mapped.sourceId === entity.id ? mapped.targetId : mapped.sourceId;
    return {
      ...mapped,
      otherNameFa: entityNameLookup.get(otherId) || otherId,
    };
  });

  const posRows = db
    .prepare('SELECT * FROM topic_positions WHERE person_id = ? ORDER BY published_at DESC')
    .all(entity.id) as Array<Record<string, unknown>>;

  const beliefs = posRows.map((tp) => ({
    id: String(tp.id),
    topicId: String(tp.topic_id),
    topicNameFa: topicMap.get(String(tp.topic_id))?.nameFa ?? String(tp.topic_id),
    date: String(tp.published_at),
    stance: String(tp.stance),
    summaryFa: String(tp.summary_fa),
    sourceTitle: String(tp.source_title),
    sourceUrl: String(tp.source_url),
    isDirectQuote: Boolean(tp.is_direct_statement),
  }));

  // Career Events & Company Outcomes
  const careerRows = db
    .prepare('SELECT * FROM career_events WHERE entity_id = ? OR organization_id = ? ORDER BY sort_order ASC, start_date ASC')
    .all(entity.id, entity.id) as Array<Record<string, unknown>>;
  const careerEvents = careerRows.map(mapCareerEventRow);

  // Build deterministic interactive Career & Company Journey SVG Graph from canonical career events & relationships
  const careerGraphNodes: Array<{
    id: string;
    label: string;
    roleLabelFa: string;
    nodeType: 'center' | 'company' | 'person';
    companyOutcome: string;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    x: number;
    y: number;
  }> = [];
  const careerGraphEdges: Array<{
    id: string;
    sourceId: string;
    targetId: string;
    labelFa: string;
    period: string;
  }> = [];

  careerGraphNodes.push({
    id: entity.id,
    label: entity.nameFa,
    roleLabelFa: entity.titleFa,
    nodeType: 'center',
    companyOutcome: entity.orgStatus || 'active',
    startDate: entity.foundedDate ?? (entity.careerStartYear ? String(entity.careerStartYear) : null),
    endDate: null,
    isCurrent: true,
    x: 340,
    y: 165,
  });

  const relatedItemsForGraph = careerEvents.length > 0
    ? careerEvents.map((ce, idx) => ({
        id: entity.entityType === 'person' ? ce.organizationId || `ce-${ce.id}` : ce.entityId,
        label:
          entity.entityType === 'person'
            ? ce.organizationNameFa
            : entityNameLookup.get(ce.entityId) || ce.entityId,
        roleLabelFa: ce.roleTitleFa,
        nodeType: (entity.entityType === 'person' ? 'company' : 'person') as 'company' | 'person',
        companyOutcome: ce.companyOutcome,
        startDate: ce.startDate,
        endDate: ce.endDate,
        isCurrent: ce.isCurrent,
        idx,
      }))
    : relationships.slice(0, 6).map((r, idx) => {
        const otherId = r.sourceId === entity.id ? r.targetId : r.sourceId;
        const otherRow = db.prepare('SELECT name_fa, entity_type FROM persons WHERE id = ?').get(otherId) as
          | { name_fa: string; entity_type: string }
          | undefined;
        return {
          id: otherId,
          label: otherRow?.name_fa || otherId,
          roleLabelFa: r.relationshipLabelFa,
          nodeType: (otherRow?.entity_type === 'person' ? 'person' : 'company') as 'company' | 'person',
          companyOutcome: 'unknown',
          startDate: r.startDate,
          endDate: r.endDate,
          isCurrent: !r.endDate,
          idx,
        };
      });

  relatedItemsForGraph.forEach((item, i) => {
    const total = Math.max(1, relatedItemsForGraph.length);
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const rx = 215;
    const ry = 105;
    const nodeId = `${item.id}-${i}`;
    careerGraphNodes.push({
      id: nodeId,
      label: item.label,
      roleLabelFa: item.roleLabelFa,
      nodeType: item.nodeType,
      companyOutcome: item.companyOutcome,
      startDate: item.startDate,
      endDate: item.endDate,
      isCurrent: item.isCurrent,
      x: Math.round(340 + Math.cos(angle) * rx),
      y: Math.round(165 + Math.sin(angle) * ry),
    });
    careerGraphEdges.push({
      id: `cge-${i}`,
      sourceId: entity.id,
      targetId: nodeId,
      labelFa: item.roleLabelFa,
      period: item.startDate ? `${item.startDate.slice(0, 4)}–${item.endDate ? item.endDate.slice(0, 4) : 'اکنون'}` : '',
    });
  });

  // Chronological Investments (oldest -> newest)
  const invRows = db
    .prepare('SELECT * FROM investments WHERE investor_entity_id = ? ORDER BY investment_date ASC')
    .all(entity.id) as Array<Record<string, unknown>>;
  const investments = invRows.map(mapInvestmentRow);

  const followerCount = (
    db.prepare('SELECT COUNT(*) as c FROM user_entity_follows WHERE entity_id = ?').get(entity.id) as { c: number }
  ).c;

  const totalLikesReceived = content.reduce((acc, c) => acc + c.likeCount, 0);

  res.json({
    entity: { ...entity, followerCount, beliefsTimeline: beliefs },
    person: { ...entity, followerCount, beliefsTimeline: beliefs }, // backward compatibility
    articles: content.filter((c) => c.contentType === 'article'),
    interviews: content.filter((c) => c.contentType === 'interview' || c.contentType === 'podcast'),
    tweets: content.filter((c) => c.contentType === 'tweet' || c.contentType === 'thread'),
    careerEvents,
    careerGraph: { nodes: careerGraphNodes, edges: careerGraphEdges },
    investments,
    relationships,
    scorecard: {
      editorialRanks: entity.editorialRanks,
      totalPublishedItems: content.length,
      totalPublicLikes: totalLikesReceived,
      relationshipCount: relationships.length,
      followerCount,
      topicCoverageCount: new Set(content.flatMap((c) => c.topicIds)).size,
    },
  });
}

apiRouter.get('/entities', listUnifiedEntitiesHandler);
apiRouter.get('/people', listUnifiedEntitiesHandler);
apiRouter.get('/entities/:id', getUnifiedEntityDetailHandler);
apiRouter.get('/people/compare', (_req, res) => {
  res.status(410).json({ error: 'بخش مقایسه در نسخه دارتیکل ۲.۰ بازنشسته شده است.' });
});
apiRouter.get('/people/:id', getUnifiedEntityDetailHandler);

function createEntityHandler(req: AuthedRequest, res: express.Response) {
  const {
    entityType,
    name,
    nameFa,
    shortBioFa,
    domains,
    customDomainName,
    topicIds,
    customTopicName,
    roles,
    sourceLinks,
    xNumericId,
  } = req.body as {
    entityType?: UnifiedEntityType;
    name?: string;
    nameFa?: string;
    shortBioFa?: string;
    domains?: string[];
    customDomainName?: string;
    topicIds?: string[];
    customTopicName?: string;
    roles?: string[];
    sourceLinks?: Array<{ url: string; sourceType?: string; label?: string }>;
    xNumericId?: string;
  };

  if (!name?.trim() && !nameFa?.trim()) {
    res.status(400).json({ error: 'حداقل یکی از نام فارسی یا انگلیسی الزامی است.' });
    return;
  }

  const normalizedLinks: EntitySourceLink[] = Array.isArray(sourceLinks)
    ? sourceLinks
        .filter((l) => l && typeof l.url === 'string' && l.url.trim())
        .map((l) => ({
          url: l.url.trim(),
          sourceType: (l.sourceType as EntitySourceLink['sourceType']) || detectSourceLinkType(l.url.trim()),
          label: l.label?.trim() || undefined,
        }))
    : [];

  if (normalizedLinks.length === 0) {
    res.status(400).json({ error: 'ثبت حداقل یک نشانی منبع یا شبکه اجتماعی معتبر الزامی است.' });
    return;
  }
  for (const link of normalizedLinks) {
    if (!isSafePublicHttpUrl(link.url)) {
      res.status(400).json({ error: `نشانی منبع نامعتبر یا غیرمجاز است: ${link.url}` });
      return;
    }
  }

  const chosenDomains = Array.isArray(domains) ? domains.filter(Boolean) : [];
  if (chosenDomains.length === 0 && !customDomainName?.trim()) {
    res.status(400).json({ error: 'انتخاب حداقل یک حوزه یا تعریف حوزه شخصی الزامی است.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.userId;
  const effectiveNameEn = (name || nameFa || '').trim();
  const effectiveNameFa = (nameFa || name || '').trim();
  const slugBase = effectiveNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entity';
  const id = `${slugBase}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();

  const validType: UnifiedEntityType = entityType || 'person';
  const resolvedDomains = chosenDomains.length > 0 ? chosenDomains : ['technology'];
  const validRoles = Array.isArray(roles) && roles.length > 0 ? roles : [validType === 'person' ? 'Researcher' : validType];
  const primaryWebsite = normalizedLinks.find((l) => l.sourceType === 'website')?.url ?? normalizedLinks[0].url;
  const xLink = normalizedLinks.find((l) => l.sourceType === 'x')?.url;
  const ytLink = normalizedLinks.find((l) => l.sourceType === 'youtube')?.url;
  const numericX = extractNumericXIdFromLinks(normalizedLinks, xNumericId);

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO persons (
        id, slug, entity_type, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        official_website, social_accounts_json, x_numeric_id, source_links_json,
        verification_status, created_by_user_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', '[]', ?, ?, ?, ?, 'unverified', ?, ?)`
    ).run(
      id,
      id,
      validType,
      effectiveNameEn,
      effectiveNameFa,
      JSON.stringify(Array.from(new Set([effectiveNameEn, effectiveNameFa]))),
      `Unverified ${validType}`,
      'پروفایل تاییدنشده (افزوده‌شده توسط کاربر)',
      (shortBioFa || 'پروفایل اضافه‌شده توسط کاربر؛ آماده مرور توسط سوپرادمین دارتیکل.').trim(),
      JSON.stringify(resolvedDomains),
      JSON.stringify(validRoles),
      primaryWebsite,
      JSON.stringify({ x: xLink, youtube: ytLink }),
      numericX,
      JSON.stringify(normalizedLinks),
      userId,
      now
    );

    db.prepare('INSERT OR IGNORE INTO user_entity_follows (user_id, entity_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      id,
      now
    );

    if (customDomainName?.trim()) {
      const slug = customDomainName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || `dom-${Date.now()}`;
      db.prepare(
        'INSERT INTO user_custom_taxonomies (id, user_id, kind, name_fa, name_en, slug, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(`ctax-${crypto.randomBytes(6).toString('hex')}`, userId, 'domain', customDomainName.trim(), customDomainName.trim(), slug, now);
    }
    if (customTopicName?.trim()) {
      const slug = customTopicName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || `top-${Date.now()}`;
      db.prepare(
        'INSERT INTO user_custom_taxonomies (id, user_id, kind, name_fa, name_en, slug, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(`ctax-${crypto.randomBytes(6).toString('hex')}`, userId, 'topic', customTopicName.trim(), customTopicName.trim(), slug, now);
    }

    db.prepare(
      `INSERT INTO moderation_items (id, item_type, title, payload_json, submitted_by, status, created_at)
       VALUES (?, 'new_kol', ?, ?, ?, 'pending', ?)`
    ).run(
      `mod-${crypto.randomBytes(6).toString('hex')}`,
      `موجودیت جدید (${validType}): ${effectiveNameFa}`,
      JSON.stringify({ personId: id, entityType: validType, name: effectiveNameEn, nameFa: effectiveNameFa, topicIds: topicIds ?? [] }),
      userId,
      now
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  invalidateExploreCacheForUser(userId);
  const created = db.prepare('SELECT * FROM persons WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ entity: mapPersonRow(created, new Set([id])), person: mapPersonRow(created, new Set([id])) });
}

apiRouter.post('/entities', requireUser, createEntityHandler);
apiRouter.post('/people', requireUser, createEntityHandler);

apiRouter.post('/entities/:id/propose-edit', requireUser, (req: AuthedRequest, res) => {
  const { proposedChanges, sourceUrls, rationaleFa } = req.body as {
    proposedChanges?: Record<string, unknown>;
    sourceUrls?: string[];
    rationaleFa?: string;
  };
  if (!proposedChanges || Object.keys(proposedChanges).length === 0) {
    res.status(400).json({ error: 'حداقل یک تغییر پیشنهادی باید وارد شود.' });
    return;
  }
  const cleanSources = Array.isArray(sourceUrls) ? sourceUrls.map((s) => s.trim()).filter(Boolean) : [];
  if (cleanSources.length === 0) {
    res.status(400).json({ error: 'ذکر حداقل یک لینک منبع معتبر برای تایید ویرایش الزامی است.' });
    return;
  }
  for (const url of cleanSources) {
    if (!isSafePublicHttpUrl(url)) {
      res.status(400).json({ error: `نشانی منبع نامعتبر است: ${url}` });
      return;
    }
  }

  const db = getDb();
  const row = db.prepare('SELECT * FROM persons WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'موجودیت یافت نشد.' });
    return;
  }

  const currentMapped = mapPersonRow(row);
  const currentSnapshot: Record<string, unknown> = {};
  for (const key of Object.keys(proposedChanges)) {
    currentSnapshot[key] = (currentMapped as unknown as Record<string, unknown>)[key] ?? null;
  }

  const id = `prop-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO entity_change_proposals (
      id, entity_id, proposed_by_user_id, status, current_snapshot_json,
      proposed_changes_json, source_urls_json, rationale_fa, created_at
    ) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.params.id,
    req.user!.userId,
    JSON.stringify(currentSnapshot),
    JSON.stringify(proposedChanges),
    JSON.stringify(cleanSources),
    (rationaleFa || '').trim(),
    new Date().toISOString()
  );

  // Never modifies official entity directly and never awards contributor scores
  res.status(201).json({ id, status: 'pending' });
});

// === CONTENT ACTIONS (LIKE, PRIVATE SAVE, VIEW, OPEN SOURCE) ===

apiRouter.post('/content/:id/like', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const contentId = req.params.id;
  const exists = db.prepare('SELECT id FROM content_items WHERE id = ?').get(contentId);
  if (!exists) {
    res.status(404).json({ error: 'محتوا یافت نشد.' });
    return;
  }

  const already = db.prepare('SELECT 1 FROM content_likes WHERE user_id = ? AND content_id = ?').get(userId, contentId);
  if (already) {
    db.prepare('DELETE FROM content_likes WHERE user_id = ? AND content_id = ?').run(userId, contentId);
  } else {
    db.prepare('INSERT INTO content_likes (user_id, content_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      contentId,
      new Date().toISOString()
    );
    logInteractionEvent(userId, 'like', 'content', contentId);
  }
  invalidateExploreCacheForUser(userId);
  const count = (db.prepare('SELECT COUNT(*) as c FROM content_likes WHERE content_id = ?').get(contentId) as { c: number }).c;
  res.json({ liked: !already, likeCount: count });
});

apiRouter.post('/content/:id/save', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const contentId = req.params.id;
  const exists = db.prepare('SELECT id FROM content_items WHERE id = ?').get(contentId);
  if (!exists) {
    res.status(404).json({ error: 'محتوا یافت نشد.' });
    return;
  }

  const already = db.prepare('SELECT 1 FROM content_saves WHERE user_id = ? AND content_id = ?').get(userId, contentId);
  if (already) {
    db.prepare('DELETE FROM content_saves WHERE user_id = ? AND content_id = ?').run(userId, contentId);
  } else {
    db.prepare('INSERT INTO content_saves (user_id, content_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      contentId,
      new Date().toISOString()
    );
    logInteractionEvent(userId, 'save', 'content', contentId);
  }
  invalidateExploreCacheForUser(userId);
  // Strictly private — never expose saveCount
  res.json({ saved: !already });
});

apiRouter.post('/content/:id/view', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const contentId = req.params.id;
  db.prepare(
    `INSERT INTO content_views (user_id, content_id, viewed_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id, content_id) DO UPDATE SET viewed_at = excluded.viewed_at`
  ).run(req.user!.userId, contentId, new Date().toISOString());
  const row = db.prepare('SELECT author_id FROM content_items WHERE id = ?').get(contentId) as
    | { author_id: string }
    | undefined;
  if (row) {
    logInteractionEvent(req.user!.userId, 'open_source', 'entity', row.author_id, { contentId });
  }
  res.json({ ok: true });
});

// === TOPICS & CONSENSUS VS DISAGREEMENT ===

apiRouter.get('/topics', (req: AuthedRequest, res) => {
  const db = getDb();
  const topicMap = getTopicMap(db);
  const followedTopicIds = getFollowedTopicIds(req.user?.userId);
  const contentRows = db
    .prepare("SELECT author_id, topic_ids_json FROM content_items WHERE publication_status = 'published'")
    .all() as Array<{ author_id: string; topic_ids_json: string }>;

  const counts: Record<string, { content: number; kols: Set<string> }> = {};
  for (const tid of topicMap.keys()) counts[tid] = { content: 0, kols: new Set() };
  for (const row of contentRows) {
    const tids = JSON.parse(row.topic_ids_json || '[]') as string[];
    for (const tid of tids) {
      if (counts[tid]) {
        counts[tid].content++;
        counts[tid].kols.add(row.author_id);
      }
    }
  }

  const items: Topic[] = Array.from(topicMap.values()).map((t) => ({
    ...t,
    contentCount: counts[t.id]?.content ?? 0,
    kolCount: counts[t.id]?.kols.size ?? 0,
    isFollowed: followedTopicIds.has(t.id),
  }));

  res.json({ items });
});

apiRouter.get('/topics/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const topicMap = getTopicMap(db);
  const followedTopicIds = getFollowedTopicIds(req.user?.userId);
  const followedEntityIds = getFollowedEntityIds(req.user?.userId);
  const topic = topicMap.get(req.params.id);
  if (!topic) {
    res.status(404).json({ error: 'موضوع یافت نشد.' });
    return;
  }

  const allContentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.entity_type as author_entity_type, p.image_url as author_image_url,
              p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const relatedContent = allContentRows
    .map((r) => mapContentRow(db, r, topicMap, req.user?.userId, followedEntityIds))
    .filter((c) => c.topicIds.includes(topic.id));

  const posRows = db
    .prepare(
      `SELECT tp.*, p.name as person_name, p.name_fa as person_name_fa
       FROM topic_positions tp
       JOIN persons p ON p.id = tp.person_id
       WHERE tp.topic_id = ?
       ORDER BY tp.published_at DESC`
    )
    .all(topic.id) as Array<Record<string, unknown>>;

  const positions = posRows.map((r) => ({
    id: String(r.id),
    topicId: String(r.topic_id),
    personId: String(r.person_id),
    personName: String(r.person_name),
    personNameFa: String(r.person_name_fa),
    stance: String(r.stance),
    summaryFa: String(r.summary_fa),
    evidenceQuote: String(r.evidence_quote),
    sourceTitle: String(r.source_title),
    sourceUrl: String(r.source_url),
    publishedAt: String(r.published_at),
    isDirectStatement: Boolean(r.is_direct_statement),
    confidence: Number(r.confidence),
  }));

  const orgIds = Array.from(new Set(relatedContent.flatMap((c) => c.organizationIds)));
  const organizations = orgIds
    .map((oid) => db.prepare('SELECT * FROM persons WHERE id = ?').get(oid) as Record<string, unknown> | undefined)
    .filter((r): r is Record<string, unknown> => Boolean(r))
    .map((r) => mapPersonRow(r, followedEntityIds));

  res.json({
    topic: { ...topic, isFollowed: followedTopicIds.has(topic.id) },
    relatedTopics: topic.relatedTopicIds
      .map((id) => topicMap.get(id))
      .filter((t): t is Topic => Boolean(t))
      .map((t) => ({ ...t, isFollowed: followedTopicIds.has(t.id) })),
    childrenTopics: Array.from(topicMap.values())
      .filter((t) => t.parentId === topic.id)
      .map((t) => ({ ...t, isFollowed: followedTopicIds.has(t.id) })),
    content: relatedContent,
    positions,
    organizations,
    analysisMeta: {
      sourceCount: new Set([...relatedContent.map((c) => c.canonicalUrl), ...positions.map((p) => p.sourceUrl)]).size,
      periodLabel: 'آذر ۱۴۰۵ (دسامبر ۲۰۲۶)',
    },
  });
});

// === MY WORLD DOMAIN LISTS ===

apiRouter.get('/universes', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const uniRows = db
    .prepare('SELECT * FROM user_universes WHERE user_id = ? ORDER BY created_at ASC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;

  const lists = uniRows.map((u) => {
    const items = db
      .prepare('SELECT person_id, rank_order, personal_tags_json FROM user_universe_items WHERE universe_id = ? ORDER BY rank_order ASC')
      .all(String(u.id)) as Array<{ person_id: string; rank_order: number; personal_tags_json: string }>;

    return {
      id: String(u.id),
      name: String(u.name),
      domain: String(u.domain),
      isPublic: false,
      items: items.map((i) => ({
        personId: i.person_id,
        rankOrder: i.rank_order,
        personalTags: JSON.parse(i.personal_tags_json || '[]') as string[],
      })),
    };
  });

  res.json({ lists });
});

apiRouter.post('/universes', requireUser, (req: AuthedRequest, res) => {
  const { name, domain } = req.body as { name?: string; domain?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'نام فهرست الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `uni-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    'INSERT INTO user_universes (id, user_id, name, domain, is_public, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(id, req.user!.userId, name.trim(), domain || 'general', new Date().toISOString());
  res.status(201).json({ id });
});

apiRouter.put('/universes/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const uni = db
    .prepare('SELECT * FROM user_universes WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user!.userId) as Record<string, unknown> | undefined;
  if (!uni) {
    res.status(404).json({ error: 'فهرست یافت نشد.' });
    return;
  }
  const { name, items } = req.body as {
    name?: string;
    items?: Array<{ personId: string; rankOrder: number; personalTags: string[] }>;
  };

  db.exec('BEGIN');
  try {
    if (name?.trim()) {
      db.prepare('UPDATE user_universes SET name = ? WHERE id = ?').run(name.trim(), req.params.id);
    }
    if (Array.isArray(items)) {
      db.prepare('DELETE FROM user_universe_items WHERE universe_id = ?').run(req.params.id);
      const ins = db.prepare(
        'INSERT INTO user_universe_items (universe_id, person_id, rank_order, personal_tags_json) VALUES (?, ?, ?, ?)'
      );
      items.forEach((item, idx) => {
        ins.run(req.params.id, item.personId, idx + 1, JSON.stringify(item.personalTags ?? []));
      });
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});

apiRouter.post('/universes/:id/reorder', requireUser, (req: AuthedRequest, res) => {
  const { personId, targetIndex } = req.body as { personId?: string; targetIndex?: number };
  if (!personId || typeof targetIndex !== 'number') {
    res.status(400).json({ error: 'شناسه موجودیت و جایگاه جدید الزامی است.' });
    return;
  }
  const db = getDb();
  const uni = db
    .prepare('SELECT id FROM user_universes WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user!.userId);
  if (!uni) {
    res.status(404).json({ error: 'فهرست یافت نشد.' });
    return;
  }

  const rows = db
    .prepare('SELECT person_id, rank_order, personal_tags_json FROM user_universe_items WHERE universe_id = ? ORDER BY rank_order ASC')
    .all(req.params.id) as Array<{ person_id: string; rank_order: number; personal_tags_json: string }>;

  const next = reorderPersonList(
    rows.map((r) => ({ personId: r.person_id, rankOrder: r.rank_order, personalTags: JSON.parse(r.personal_tags_json || '[]') })),
    personId,
    targetIndex
  );

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM user_universe_items WHERE universe_id = ?').run(req.params.id);
    const ins = db.prepare(
      'INSERT INTO user_universe_items (universe_id, person_id, rank_order, personal_tags_json) VALUES (?, ?, ?, ?)'
    );
    for (const item of next) {
      ins.run(req.params.id, item.personId, item.rankOrder, JSON.stringify(item.personalTags));
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ items: next });
});

apiRouter.delete('/universes/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare('DELETE FROM user_universes WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  res.json({ ok: true });
});

// === KNOWLEDGE GRAPH (GLOBAL READ-ONLY VS MULTI PRIVATE PERSONAL NETWORKS MAX 10) ===

apiRouter.get('/networks', (req: AuthedRequest, res) => {
  const db = getDb();
  const { domain, relationshipType, mode, networkId } = req.query as Record<string, string | undefined>;
  const relRows = db.prepare('SELECT * FROM relationships').all() as Array<Record<string, unknown>>;
  const entityRows = db
    .prepare("SELECT * FROM persons WHERE verification_status != 'rejected'")
    .all() as Array<Record<string, unknown>>;
  const commRows = db.prepare('SELECT * FROM communities').all() as Array<Record<string, unknown>>;

  const entitiesMap = new Map(entityRows.map((p) => [String(p.id), mapPersonRow(p)]));
  const communities = commRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    nameFa: String(c.name_fa),
    descriptionFa: String(c.description_fa),
    domain: String(c.domain),
    memberPersonIds: JSON.parse(String(c.member_person_ids_json || '[]')) as string[],
  }));

  const communityEdges: RelationshipEdge[] = [];
  for (const comm of communities) {
    for (const pid of comm.memberPersonIds) {
      if (entitiesMap.has(pid)) {
        communityEdges.push({
          id: `rel-comm-${comm.id}-${pid}`,
          sourceId: pid,
          targetId: comm.id,
          sourceType: 'person',
          targetType: 'community',
          relationshipType: 'community_member',
          relationshipLabelFa: `عضو ${comm.nameFa}`,
          status: 'confirmed',
          evidenceSource: 'فهرست جوامع و حلقه‌های مستند دارتیکل',
          evidenceUrl: null,
          startDate: null,
          endDate: null,
          confidence: 0.99,
          notes: comm.descriptionFa,
        });
      }
    }
  }

  let edges: RelationshipEdge[] = [...relRows.map(mapRelationshipRow), ...communityEdges];
  let personalAddedNodes: Array<{ id: string; label: string; nodeType: EntityType; unverified?: boolean }> = [];
  let savedPositions: Record<string, { x: number; y: number }> = {};
  let activePersonalNetwork: ReturnType<typeof mapPersonalNetworkRow> | null = null;

  if (mode === 'personal' && req.user) {
    const netRow = networkId
      ? (db
          .prepare('SELECT * FROM user_networks WHERE id = ? AND user_id = ?')
          .get(networkId, req.user.userId) as Record<string, unknown> | undefined)
      : (db
          .prepare('SELECT * FROM user_networks WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
          .get(req.user.userId) as Record<string, unknown> | undefined);

    if (netRow) {
      activePersonalNetwork = mapPersonalNetworkRow(netRow);
      personalAddedNodes = activePersonalNetwork.addedNodes;
      const removedIds = new Set(activePersonalNetwork.removedEdgeIds);
      savedPositions = activePersonalNetwork.nodePositions;
      edges = [
        ...edges.filter((e) => !removedIds.has(e.id)),
        ...activePersonalNetwork.addedEdges.map((e) => ({ ...e, isPersonalOverlay: true })),
      ];
    }
  }

  if (relationshipType && relationshipType !== 'all') {
    edges = edges.filter((e) => e.relationshipType === relationshipType);
  }

  const nodeIds = new Set<string>();
  for (const e of edges) {
    nodeIds.add(e.sourceId);
    nodeIds.add(e.targetId);
  }
  for (const ent of entitiesMap.values()) {
    if (ent.entityType !== 'person') nodeIds.add(ent.id);
  }
  for (const c of communities) nodeIds.add(c.id);
  for (const pn of personalAddedNodes) nodeIds.add(pn.id);

  const commMap = new Map(communities.map((c) => [c.id, c]));
  const nodes: Array<Omit<GraphNode, 'x' | 'y' | 'degree'>> = [];

  const focusEntityId = req.query.focusEntityId ? String(req.query.focusEntityId) : undefined;
  for (const id of nodeIds) {
    const ent = entitiesMap.get(id);
    if (ent) {
      if (domain && domain !== 'all' && !ent.domains.includes(domain) && id !== focusEntityId) continue;
      const graphNodeType: EntityType =
        ent.entityType === 'person'
          ? 'person'
          : classifyOrgEntityType(ent.title || ent.entityType);
      nodes.push({
        id: ent.id,
        label: ent.nameFa,
        labelEn: ent.name,
        nodeType: graphNodeType,
        entitySubtype: ent.titleFa || ent.title,
        domain: ent.domains[0] || 'technology',
        domains: ent.domains,
        verificationStatus: ent.verificationStatus,
        shortBioFa: ent.shortBioFa,
        website: ent.officialWebsite,
        imageUrl: ent.imageUrl,
        xHandle: extractXHandle(ent.socialAccounts?.x),
        organizations: ent.organizations,
        communities: ent.communities,
      });
      continue;
    }
    const c = commMap.get(id);
    if (c) {
      if (domain && domain !== 'all' && c.domain !== domain) continue;
      nodes.push({
        id: c.id,
        label: c.nameFa,
        labelEn: c.name,
        nodeType: 'community',
        entitySubtype: 'جامعه فکری',
        domain: c.domain,
        domains: [c.domain],
        verificationStatus: 'verified',
        shortBioFa: c.descriptionFa,
        memberCount: c.memberPersonIds.length,
      });
      continue;
    }
    const custom = personalAddedNodes.find((n) => n.id === id);
    if (custom) {
      nodes.push({
        id: custom.id,
        label: custom.label,
        labelEn: custom.label,
        nodeType: custom.nodeType || 'person',
        entitySubtype: 'گره شخصی کاربر',
        domain: 'startups',
        domains: ['startups'],
        verificationStatus: custom.unverified ? 'unverified' : 'verified',
        isPersonal: true,
        shortBioFa: 'گره افزوده‌شده در شبکه شخصی خصوصی.',
      });
    }
  }

  const validIdSet = new Set(nodes.map((n) => n.id));
  const filteredEdges = edges.filter((e) => validIdSet.has(e.sourceId) && validIdSet.has(e.targetId));

  const computedLayout = computeDeterministicGraphLayout(
    nodes.map((n) => n.id),
    filteredEdges.map((e) => ({ sourceId: e.sourceId, targetId: e.targetId }))
  );

  const positionedNodes: GraphNode[] = nodes.map((n) => ({
    ...n,
    x: savedPositions[n.id]?.x ?? computedLayout[n.id]?.x ?? 480,
    y: savedPositions[n.id]?.y ?? computedLayout[n.id]?.y ?? 300,
    degree: computedLayout[n.id]?.degree ?? 0,
  }));

  res.json({
    nodes: positionedNodes,
    edges: filteredEdges,
    communities,
    savedPositions: mode === 'personal' ? savedPositions : {},
    activePersonalNetwork,
  });
});

apiRouter.get('/networks/personal', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM user_networks WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({
    networks: rows.map(mapPersonalNetworkRow),
    maxAllowed: MAX_PERSONAL_NETWORKS,
  });
});

apiRouter.post('/networks/personal', requireUser, (req: AuthedRequest, res) => {
  const { name, descriptionFa } = req.body as { name?: string; descriptionFa?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'نام شبکه شخصی الزامی است.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.userId;
  const id = `net-${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    const countRow = db
      .prepare('SELECT COUNT(*) as c FROM user_networks WHERE user_id = ?')
      .get(userId) as { c: number };
    if (countRow.c >= MAX_PERSONAL_NETWORKS) {
      db.exec('ROLLBACK');
      res.status(409).json({
        error: `حداکثر ${MAX_PERSONAL_NETWORKS} شبکه شخصی خصوصی مجاز است. برای ساخت شبکه جدید، یکی از شبکه‌های قبلی را حذف کنید.`,
      });
      return;
    }

    // Strictly private (is_public = 0 ALWAYS)
    db.prepare(
      `INSERT INTO user_networks (
        id, user_id, name, description_fa, is_public,
        added_nodes_json, added_edges_json, removed_edge_ids_json, node_positions_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, 0, '[]', '[]', '[]', '{}', ?, ?)`
    ).run(id, userId, name.trim().slice(0, 80), (descriptionFa || '').trim().slice(0, 240), now, now);

    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore if already rolled back
    }
    throw err;
  }

  const created = db.prepare('SELECT * FROM user_networks WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ network: mapPersonalNetworkRow(created) });
});

function updatePersonalNetworkHandler(
  userId: string,
  targetNetworkId: string | undefined,
  body: {
    name?: string;
    descriptionFa?: string;
    addedNode?: { id: string; label: string; nodeType: EntityType; unverified?: boolean };
    addedEdge?: RelationshipEdge;
    removeEdgeId?: string;
    nodePositions?: Record<string, { x: number; y: number }>;
    resetPositions?: boolean;
  }
) {
  const db = getDb();
  const now = new Date().toISOString();

  let existing = targetNetworkId
    ? (db
        .prepare('SELECT * FROM user_networks WHERE id = ? AND user_id = ?')
        .get(targetNetworkId, userId) as Record<string, unknown> | undefined)
    : (db
        .prepare('SELECT * FROM user_networks WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
        .get(userId) as Record<string, unknown> | undefined);

  if (!existing && !targetNetworkId) {
    const id = `net-${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(
      `INSERT INTO user_networks (
        id, user_id, name, description_fa, is_public, created_at, updated_at
      ) VALUES (?, ?, 'شبکه دانش شخصی من', '', 0, ?, ?)`
    ).run(id, userId, now, now);
    existing = db.prepare('SELECT * FROM user_networks WHERE id = ?').get(id) as Record<string, unknown>;
  }

  if (!existing) return null;

  const nodes = JSON.parse(String(existing.added_nodes_json || '[]')) as Array<Record<string, unknown>>;
  const edges = JSON.parse(String(existing.added_edges_json || '[]')) as RelationshipEdge[];
  const removed = new Set(JSON.parse(String(existing.removed_edge_ids_json || '[]')) as string[]);
  let positions = JSON.parse(String(existing.node_positions_json || '{}')) as Record<string, { x: number; y: number }>;

  if (body.addedNode) nodes.push(body.addedNode);
  if (body.addedEdge) edges.push({ ...body.addedEdge, id: body.addedEdge.id || `pedge-${Date.now()}`, isPersonalOverlay: true });
  if (body.removeEdgeId) removed.add(body.removeEdgeId);
  if (body.resetPositions) positions = {};
  if (body.nodePositions) Object.assign(positions, body.nodePositions);

  db.prepare(
    `UPDATE user_networks
     SET name = ?, description_fa = ?, added_nodes_json = ?, added_edges_json = ?,
         removed_edge_ids_json = ?, node_positions_json = ?, is_public = 0, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    body.name?.trim() ? body.name.trim().slice(0, 80) : String(existing.name),
    body.descriptionFa !== undefined ? body.descriptionFa.trim().slice(0, 240) : String(existing.description_fa || ''),
    JSON.stringify(nodes),
    JSON.stringify(edges),
    JSON.stringify(Array.from(removed)),
    JSON.stringify(positions),
    now,
    String(existing.id),
    userId
  );

  const updated = db.prepare('SELECT * FROM user_networks WHERE id = ?').get(String(existing.id)) as Record<string, unknown>;
  return mapPersonalNetworkRow(updated);
}

apiRouter.put('/networks/personal', requireUser, (req: AuthedRequest, res) => {
  const network = updatePersonalNetworkHandler(req.user!.userId, req.body?.networkId, req.body || {});
  if (!network) {
    res.status(404).json({ error: 'شبکه شخصی یافت نشد.' });
    return;
  }
  res.json({ ok: true, network });
});

apiRouter.put('/networks/personal/:id', requireUser, (req: AuthedRequest, res) => {
  const network = updatePersonalNetworkHandler(req.user!.userId, req.params.id, req.body || {});
  if (!network) {
    res.status(404).json({ error: 'شبکه شخصی یافت نشد.' });
    return;
  }
  res.json({ ok: true, network });
});

apiRouter.delete('/networks/personal/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const result = db
    .prepare('DELETE FROM user_networks WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user!.userId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'شبکه شخصی یافت نشد.' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.post('/networks/propose-relationship', requireUser, (req: AuthedRequest, res) => {
  const { sourceId, targetId, relationshipType, relationshipLabelFa, evidenceUrl, notes } = req.body as {
    sourceId?: string;
    targetId?: string;
    relationshipType?: string;
    relationshipLabelFa?: string;
    evidenceUrl?: string;
    notes?: string;
  };
  if (!sourceId || !targetId || !relationshipLabelFa?.trim()) {
    res.status(400).json({ error: 'مبدا، مقصد و عنوان رابطه الزامی است.' });
    return;
  }
  if (evidenceUrl && !isSafePublicHttpUrl(evidenceUrl)) {
    res.status(400).json({ error: 'نشانی مدرک نامعتبر است.' });
    return;
  }

  const db = getDb();
  const id = `mod-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    `INSERT INTO moderation_items (id, item_type, title, payload_json, submitted_by, status, created_at)
     VALUES (?, 'relationship_proposal', ?, ?, ?, 'pending', ?)`
  ).run(
    id,
    `پیشنهاد رابطه جهانی: ${relationshipLabelFa.trim()}`,
    JSON.stringify({
      sourceId,
      targetId,
      relationshipType: relationshipType || 'public_collaboration',
      relationshipLabelFa: relationshipLabelFa.trim(),
      evidenceUrl: evidenceUrl?.trim() || null,
      notes: notes?.trim() || null,
    }),
    req.user!.userId,
    new Date().toISOString()
  );

  res.status(201).json({ id, status: 'pending' });
});

apiRouter.get('/networks/search', (req: AuthedRequest, res) => {
  const q = String(req.query.q || '').trim();
  const db = getDb();
  const relRows = db.prepare('SELECT source_id, target_id FROM relationships').all() as Array<{
    source_id: string;
    target_id: string;
  }>;
  const commRows = db.prepare('SELECT * FROM communities').all() as Array<Record<string, unknown>>;

  const degreeMap: Record<string, number> = {};
  for (const r of relRows) {
    degreeMap[r.source_id] = (degreeMap[r.source_id] ?? 0) + 1;
    degreeMap[r.target_id] = (degreeMap[r.target_id] ?? 0) + 1;
  }
  for (const c of commRows) {
    const cid = String(c.id);
    const members = JSON.parse(String(c.member_person_ids_json || '[]')) as string[];
    degreeMap[cid] = (degreeMap[cid] ?? 0) + members.length;
    for (const pid of members) {
      degreeMap[pid] = (degreeMap[pid] ?? 0) + 1;
    }
  }

  const entityRows = db
    .prepare("SELECT * FROM persons WHERE verification_status != 'rejected'")
    .all() as Array<Record<string, unknown>>;

  const candidates = entityRows.map((row) => {
    const p = mapPersonRow(row);
    const xHandle = extractXHandle(p.socialAccounts?.x);
    return {
      id: p.id,
      name: p.name,
      nameFa: p.nameFa,
      nodeType: (p.entityType === 'person' ? 'person' : classifyOrgEntityType(p.title || p.entityType)) as EntityType,
      entitySubtype: p.titleFa || p.title,
      domain: p.domains[0] || 'technology',
      domains: p.domains,
      verificationStatus: p.verificationStatus,
      imageUrl: p.imageUrl,
      xHandle,
      degree: degreeMap[p.id] ?? 0,
      searchHaystack: [
        p.name,
        p.nameFa,
        p.title,
        p.titleFa,
        ...p.aliases,
        p.socialAccounts?.x,
        xHandle,
        xHandle?.replace(/^@/, ''),
      ],
    };
  });

  for (const c of commRows) {
    const cid = String(c.id);
    const name = String(c.name);
    const nameFa = String(c.name_fa);
    candidates.push({
      id: cid,
      name,
      nameFa,
      nodeType: 'community',
      entitySubtype: 'جامعه فکری',
      domain: String(c.domain),
      domains: [String(c.domain)],
      verificationStatus: 'verified',
      imageUrl: null,
      xHandle: null,
      degree: degreeMap[cid] ?? 0,
      searchHaystack: [name, nameFa, String(c.description_fa || '')],
    });
  }

  const cleanQ = q.replace(/^@/, '');
  const matched = q
    ? candidates.filter((c) => matchBilingualText(q, c.searchHaystack) || matchBilingualText(cleanQ, c.searchHaystack))
    : candidates;

  matched.sort((a, b) => b.degree - a.degree || a.name.localeCompare(b.name));

  res.json({
    items: matched.slice(0, 20).map(({ searchHaystack: _ignore, ...rest }) => rest),
  });
});

// === INCREMENTAL RESEARCH CHECKPOINTS ===

apiRouter.get('/research/checkpoints', (req: AuthedRequest, res) => {
  const db = getDb();
  const { entityId, category } = req.query as Record<string, string | undefined>;
  const clauses: string[] = [];
  const params: string[] = [];
  if (entityId) {
    clauses.push('entity_id = ?');
    params.push(entityId);
  }
  if (category) {
    clauses.push('category = ?');
    params.push(category);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM research_checkpoints ${where} ORDER BY last_researched_at DESC`)
    .all(...params) as Array<Record<string, unknown>>;
  res.json({ items: rows.map(mapResearchCheckpointRow) });
});

// === GLOBAL SEARCH (UNIFIED ENTITIES, TOPICS, CONTENT — NO COLLECTIONS, NO HIDING) ===

apiRouter.get('/search', (req: AuthedRequest, res) => {
  const q = String(req.query.q || '').trim();
  const db = getDb();
  if (!q) {
    res.json({ entities: [], people: [], organizations: [], content: [], topics: [] });
    return;
  }

  const followedEntityIds = getFollowedEntityIds(req.user?.userId);
  const followedTopicIds = getFollowedTopicIds(req.user?.userId);
  const topicMap = getTopicMap(db);

  if (req.user?.userId) {
    logInteractionEvent(req.user.userId, 'search', 'query', q);
  }

  const cleanQ = q.replace(/^@/, '');
  const allEntities = (
    db.prepare("SELECT * FROM persons WHERE verification_status != 'rejected'").all() as Array<Record<string, unknown>>
  )
    .map((r) => mapPersonRow(r, followedEntityIds))
    .filter((p) => {
      const handle = extractXHandle(p.socialAccounts?.x);
      return matchBilingualText(q, [
        p.name,
        p.nameFa,
        p.title,
        p.titleFa,
        ...p.aliases,
        p.socialAccounts?.x,
        handle,
        handle?.replace(/^@/, ''),
      ]) || matchBilingualText(cleanQ, [handle, p.socialAccounts?.x]);
    })
    .slice(0, 16);

  const people = allEntities.filter((e) => e.entityType === 'person').slice(0, 10);
  const organizations = allEntities.filter((e) => e.entityType !== 'person').slice(0, 8);

  const content = (
    db
      .prepare(
        `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
                p.entity_type as author_entity_type, p.image_url as author_image_url,
                p.verification_status as author_verification_status
         FROM content_items ci JOIN persons p ON p.id = ci.author_id
         WHERE ci.publication_status = 'published'`
      )
      .all() as Array<Record<string, unknown>>
  )
    .map((r) => mapContentRow(db, r, topicMap, req.user?.userId, followedEntityIds))
    .filter((c) => matchBilingualText(q, [c.originalTitle, c.persianTitle, c.persianSummary, c.authorName, c.authorNameFa]))
    .slice(0, 12);

  const topics = Array.from(topicMap.values())
    .filter((t) => matchBilingualText(q, [t.nameEn, t.nameFa, t.descriptionFa]))
    .map((t) => ({ ...t, isFollowed: followedTopicIds.has(t.id) }))
    .slice(0, 10);

  res.json({ entities: allEntities, people, organizations, content, topics });
});

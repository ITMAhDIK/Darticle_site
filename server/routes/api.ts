import crypto from 'node:crypto';
import express from 'express';
import type { ContentItem, DomainSlug, EntityType, GraphNode, RelationshipEdge, Topic } from '../../src/types/darticle';
import { getDb } from '../db/schema';
import {
  getRankingConfig,
  getTopicMap,
  mapCollectionRow,
  mapContentRow,
  mapPersonRow,
  mapRelationshipRow,
} from '../db/queries';
import {
  computeDeterministicGraphLayout,
  computePersonalFeedScore,
  isSafePublicHttpUrl,
  matchBilingualText,
  reorderPersonList,
} from '../lib/engine';
import { classifyOrgEntityType } from '../lib/graphEngine';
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

function createDefaultUniversesForUser(userId: string, interests: string[], now: string): void {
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
    'INSERT INTO user_universe_items (universe_id, person_id, rank_order, personal_tags_json) VALUES (?, ?, ?, ?)'
  );

  for (const list of starterLists) {
    if (interests.length === 0 || interests.includes(list.domain) || list.domain === 'ai') {
      const uid = `uni-${crypto.randomBytes(6).toString('hex')}`;
      insUni.run(uid, userId, list.name, list.domain, now);
      list.people.forEach((pid, idx) => {
        insItem.run(uid, pid, idx + 1, '[]');
      });
    }
  }
}

// === AUTHENTICATION & USER ACCOUNT ===

apiRouter.post('/auth/register', (req: AuthedRequest, res) => {
  const { email, password, displayName, interests } = req.body as {
    email?: string;
    password?: string;
    displayName?: string;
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

  const userId = `usr-${crypto.randomBytes(8).toString('hex')}`;
  const now = new Date().toISOString();
  const chosenInterests = Array.isArray(interests) && interests.length > 0 ? interests : ['ai', 'finance', 'startups'];

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, role, language_pref, onboarding_completed, briefing_frequency, plan_tier, created_at)
       VALUES (?, ?, ?, ?, 'user', 'fa', 1, 'daily', 'free', ?)`
    ).run(userId, cleanEmail, (displayName || cleanEmail.split('@')[0]).trim(), hashPassword(password), now);

    const insInt = db.prepare('INSERT OR IGNORE INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of chosenInterests) insInt.run(userId, i);
    createDefaultUniversesForUser(userId, chosenInterests, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const token = signSessionToken({ userId, email: cleanEmail, role: 'user' });
  setSessionCookie(req, res, 'darticle_session', token);
  res.status(201).json({
    token,
    user: {
      id: userId,
      email: cleanEmail,
      displayName: (displayName || cleanEmail.split('@')[0]).trim(),
      interests: chosenInterests,
      onboardingCompleted: true,
      briefingFrequency: 'daily',
      planTier: 'free',
    },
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
  const interests = (
    db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
      interest_slug: string;
    }>
  ).map((r) => r.interest_slug);

  const token = signSessionToken({ userId, email: cleanEmail, role: 'user' });
  setSessionCookie(req, res, 'darticle_session', token);
  res.json({
    token,
    user: {
      id: userId,
      email: cleanEmail,
      displayName: String(userRow.display_name),
      interests,
      onboardingCompleted: Boolean(userRow.onboarding_completed),
      briefingFrequency: String(userRow.briefing_frequency),
      planTier: String(userRow.plan_tier),
    },
  });
});

apiRouter.post('/auth/guest', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = `usr-${crypto.randomBytes(6).toString('hex')}`;
  const email = `guest-${userId.slice(-6)}@darticle.local`;
  const now = new Date().toISOString();
  const interests = ['ai', 'finance', 'startups'];

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (id, email, display_name, password_hash, role, language_pref, onboarding_completed, briefing_frequency, plan_tier, created_at)
       VALUES (?, ?, ?, '!GUEST_SESSION!', 'user', 'fa', 1, 'daily', 'free', ?)`
    ).run(userId, email, 'پژوهشگر مهمان', now);

    const insInt = db.prepare('INSERT INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of interests) insInt.run(userId, i);
    createDefaultUniversesForUser(userId, interests, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const token = signSessionToken({ userId, email, role: 'user' });
  setSessionCookie(req, res, 'darticle_session', token);
  res.status(201).json({
    token,
    user: {
      id: userId,
      email,
      displayName: 'پژوهشگر مهمان',
      interests,
      onboardingCompleted: true,
      briefingFrequency: 'daily',
      planTier: 'free',
    },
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
    user: {
      id: String(userRow.id),
      email: String(userRow.email),
      displayName: String(userRow.display_name),
      interests,
      onboardingCompleted: Boolean(userRow.onboarding_completed),
      briefingFrequency: String(userRow.briefing_frequency),
      languagePref: String(userRow.language_pref),
      planTier: String(userRow.plan_tier),
    },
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
        personIds.forEach((pid, idx) => insItem.run(uni!.id, pid, idx + 1, '[]'));
      }
    }

    db.prepare('UPDATE users SET onboarding_completed = 1 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ ok: true });
});

apiRouter.put('/users/preferences', requireUser, (req: AuthedRequest, res) => {
  const { displayName, briefingFrequency, languagePref, interests } = req.body as {
    displayName?: string;
    briefingFrequency?: 'daily' | 'weekly';
    languagePref?: string;
    interests?: string[];
  };
  const db = getDb();
  const userId = req.user!.userId;

  if (displayName) {
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName.trim(), userId);
  }
  if (briefingFrequency === 'daily' || briefingFrequency === 'weekly') {
    db.prepare('UPDATE users SET briefing_frequency = ? WHERE id = ?').run(briefingFrequency, userId);
  }
  if (languagePref) {
    db.prepare('UPDATE users SET language_pref = ? WHERE id = ?').run(languagePref, userId);
  }
  if (Array.isArray(interests)) {
    db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(userId);
    const ins = db.prepare('INSERT OR IGNORE INTO user_interests (user_id, interest_slug) VALUES (?, ?)');
    for (const i of interests) ins.run(userId, i);
  }

  res.json({ ok: true });
});

apiRouter.get('/users/activity', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.userId;
  const topicMap = getTopicMap(db);

  const loadByJoin = (table: string, orderCol: string) => {
    const rows = db
      .prepare(
        `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
         FROM ${table} t
         JOIN content_items ci ON ci.id = t.content_id
         JOIN persons p ON p.id = ci.author_id
         WHERE t.user_id = ?
         ORDER BY t.${orderCol} DESC`
      )
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => mapContentRow(db, r, topicMap, userId));
  };

  const hiddenContentRows = db
    .prepare(
      `SELECT cf.content_id, cf.feedback_type, ci.persian_title, ci.original_title
       FROM content_feedback cf
       JOIN content_items ci ON ci.id = cf.content_id
       WHERE cf.user_id = ?`
    )
    .all(userId);

  const hiddenPeopleRows = db
    .prepare(
      `SELECT hp.person_id, p.name, p.name_fa
       FROM hidden_people hp
       JOIN persons p ON p.id = hp.person_id
       WHERE hp.user_id = ?`
    )
    .all(userId);

  res.json({
    liked: loadByJoin('content_likes', 'created_at'),
    saved: loadByJoin('content_saves', 'created_at'),
    recentlyViewed: loadByJoin('content_views', 'viewed_at'),
    hiddenContent: hiddenContentRows,
    hiddenPeople: hiddenPeopleRows,
  });
});

// === PEOPLE (KOLS & UNVERIFIED PEOPLE) ===

apiRouter.get('/people', (req: AuthedRequest, res) => {
  const db = getDb();
  const { q, domain, role, strategy, verification, sort, limit } = req.query as Record<string, string | undefined>;
  const rows = db.prepare('SELECT * FROM persons').all() as Array<Record<string, unknown>>;
  let people = rows.map(mapPersonRow);

  if (!req.user) {
    // Public view shows verified + public unverified? Show verified and unverified clearly labeled
    people = people.filter((p) => p.verificationStatus !== 'rejected');
  } else {
    people = people.filter((p) => p.verificationStatus !== 'rejected');
  }

  if (domain && domain !== 'all') {
    people = people.filter((p) => p.domains.includes(domain as DomainSlug));
  }
  if (role && role !== 'all') {
    people = people.filter((p) => p.roles.includes(role));
  }
  if (strategy && strategy !== 'all') {
    people = people.filter((p) => p.strategies.includes(strategy));
  }
  if (verification && verification !== 'all') {
    people = people.filter((p) => p.verificationStatus === verification);
  }
  if (q && q.trim()) {
    people = people.filter((p) =>
      matchBilingualText(q, [p.name, p.nameFa, p.title, p.titleFa, ...p.aliases, ...p.communities])
    );
  }

  if (sort === 'wealth') {
    people.sort((a, b) => (b.netWorthUsdBillions ?? -1) - (a.netWorthUsdBillions ?? -1));
  } else if (sort === 'experience') {
    people.sort((a, b) => (b.investmentExperienceYears ?? -1) - (a.investmentExperienceYears ?? -1));
  } else if (sort === 'newest') {
    people.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } else {
    const sortDomain = (domain && domain !== 'all' ? domain : 'finance') as DomainSlug;
    people.sort((a, b) => {
      const minA = a.editorialRanks[sortDomain] ?? Math.min(...Object.values(a.editorialRanks).filter(Boolean), 999);
      const minB = b.editorialRanks[sortDomain] ?? Math.min(...Object.values(b.editorialRanks).filter(Boolean), 999);
      return minA - minB || a.name.localeCompare(b.name);
    });
  }

  const maxItems = limit ? Math.min(200, Math.max(1, Number(limit))) : 120;
  res.json({ total: people.length, items: people.slice(0, maxItems) });
});

apiRouter.post('/people', requireUser, (req: AuthedRequest, res) => {
  const { name, nameFa, shortBioFa, domains, roles, officialWebsite } = req.body as {
    name?: string;
    nameFa?: string;
    shortBioFa?: string;
    domains?: DomainSlug[];
    roles?: string[];
    officialWebsite?: string;
  };
  if (!name?.trim() || !nameFa?.trim()) {
    res.status(400).json({ error: 'نام انگلیسی و نام فارسی متفکر الزامی است.' });
    return;
  }
  if (officialWebsite && !isSafePublicHttpUrl(officialWebsite)) {
    res.status(400).json({ error: 'نشانی وب‌سایت باید http یا https معتبر باشد.' });
    return;
  }

  const db = getDb();
  const slugBase = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'person';
  const id = `${slugBase}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();
  const validDomains = Array.isArray(domains) && domains.length > 0 ? domains : ['technology'];
  const validRoles = Array.isArray(roles) && roles.length > 0 ? roles : ['Researcher'];

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO persons (
        id, slug, name, name_fa, aliases_json, title, title_fa, short_bio_fa,
        domains_json, roles_json, strategies_json, communities_json, organizations_json,
        official_website, verification_status, created_by_user_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', '[]', ?, 'unverified', ?, ?)`
    ).run(
      id,
      id,
      name.trim(),
      nameFa.trim(),
      JSON.stringify([name.trim(), nameFa.trim()]),
      'Unverified KOL Profile',
      'پروفایل تاییدنشده (افزوده‌شده توسط کاربر)',
      (shortBioFa || 'پروفایل پیشنهادی کاربر در انتظار بررسی تحریریه دارتیکل.').trim(),
      JSON.stringify(validDomains),
      JSON.stringify(validRoles),
      officialWebsite?.trim() || null,
      req.user!.userId,
      now
    );

    db.prepare(
      `INSERT INTO moderation_items (id, item_type, title, payload_json, submitted_by, status, created_at)
       VALUES (?, 'new_kol', ?, ?, ?, 'pending', ?)`
    ).run(
      `mod-${crypto.randomBytes(6).toString('hex')}`,
      `پیشنهاد متفکر جدید: ${nameFa.trim()} (${name.trim()})`,
      JSON.stringify({ personId: id, name: name.trim(), nameFa: nameFa.trim() }),
      req.user!.userId,
      now
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const created = db.prepare('SELECT * FROM persons WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ person: mapPersonRow(created) });
});

apiRouter.get('/people/compare', (req, res) => {
  const idsParam = String(req.query.ids || '');
  const ids = idsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const db = getDb();
  const topicMap = getTopicMap(db);
  const items = ids
    .map((id) => db.prepare('SELECT * FROM persons WHERE id = ?').get(id) as Record<string, unknown> | undefined)
    .filter((r): r is Record<string, unknown> => Boolean(r))
    .map((row) => {
      const person = mapPersonRow(row);
      const positions = db
        .prepare('SELECT * FROM topic_positions WHERE person_id = ?')
        .all(person.id) as Array<Record<string, unknown>>;
      const contentCount = (
        db.prepare("SELECT COUNT(*) as c FROM content_items WHERE author_id = ? AND publication_status = 'published'").get(
          person.id
        ) as { c: number }
      ).c;
      const relCount = (
        db
          .prepare('SELECT COUNT(*) as c FROM relationships WHERE source_id = ? OR target_id = ?')
          .get(person.id, person.id) as { c: number }
      ).c;
      return {
        person,
        contentCount,
        relationshipCount: relCount,
        positions: positions.map((tp) => ({
          id: String(tp.id),
          topicId: String(tp.topic_id),
          topicNameFa: topicMap.get(String(tp.topic_id))?.nameFa ?? String(tp.topic_id),
          stance: String(tp.stance),
          summaryFa: String(tp.summary_fa),
          sourceTitle: String(tp.source_title),
          sourceUrl: String(tp.source_url),
          publishedAt: String(tp.published_at),
        })),
      };
    });

  res.json({ items });
});

apiRouter.get('/people/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM persons WHERE id = ? OR slug = ?').get(req.params.id, req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'متفکر مورد نظر یافت نشد.' });
    return;
  }
  const person = mapPersonRow(row);
  const topicMap = getTopicMap(db);

  const contentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.author_id = ? AND ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all(person.id) as Array<Record<string, unknown>>;

  const content = contentRows.map((r) => mapContentRow(db, r, topicMap, req.user?.userId));

  const relRows = db
    .prepare('SELECT * FROM relationships WHERE source_id = ? OR target_id = ?')
    .all(person.id, person.id) as Array<Record<string, unknown>>;

  const posRows = db
    .prepare('SELECT * FROM topic_positions WHERE person_id = ? ORDER BY published_at DESC')
    .all(person.id) as Array<Record<string, unknown>>;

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

  const totalLikesReceived = content.reduce((acc, c) => acc + c.likeCount, 0);

  res.json({
    person: { ...person, beliefsTimeline: beliefs },
    articles: content.filter((c) => c.contentType === 'article'),
    interviews: content.filter((c) => c.contentType === 'interview' || c.contentType === 'podcast'),
    tweets: content.filter((c) => c.contentType === 'tweet' || c.contentType === 'thread'),
    relationships: relRows.map(mapRelationshipRow),
    scorecard: {
      editorialRanks: person.editorialRanks,
      totalPublishedItems: content.length,
      totalPublicLikes: totalLikesReceived,
      relationshipCount: relRows.length,
      topicCoverageCount: new Set(content.flatMap((c) => c.topicIds)).size,
    },
  });
});

// === CONTENT EXPLORE FEED & INTERACTIONS ===

apiRouter.get('/content', (req: AuthedRequest, res) => {
  const db = getDb();
  const { tab, domain, contentType, topicId, personId, q, dateRange } = req.query as Record<
    string,
    string | undefined
  >;
  const topicMap = getTopicMap(db);
  const userId = req.user?.userId;

  const rows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa,
              p.verification_status as author_verification_status, p.editorial_ranks_json
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  let items: Array<ContentItem & { _editorialRanks: Partial<Record<DomainSlug, number>> }> = rows.map((r) => ({
    ...mapContentRow(db, r, topicMap, userId),
    _editorialRanks: JSON.parse(String(r.editorial_ranks_json || '{}')),
  }));

  // Apply filters
  if (domain && domain !== 'all') {
    items = items.filter((i) => i.domains.includes(domain as DomainSlug));
  }
  if (contentType && contentType !== 'all') {
    if (contentType === 'tweet') {
      items = items.filter((i) => i.contentType === 'tweet' || i.contentType === 'thread');
    } else {
      items = items.filter((i) => i.contentType === contentType);
    }
  }
  if (topicId && topicId !== 'all') {
    items = items.filter((i) => i.topicIds.includes(topicId));
  }
  if (personId && personId !== 'all') {
    items = items.filter((i) => i.authorId === personId);
  }
  if (dateRange === '24h' || dateRange === '7d') {
    const cutoff = Date.now() - (dateRange === '24h' ? 1 : 7) * 24 * 3600 * 1000;
    items = items.filter((i) => new Date(i.publishedAt).getTime() >= cutoff);
  }
  if (q && q.trim()) {
    items = items.filter((i) =>
      matchBilingualText(q, [i.originalTitle, i.persianTitle, i.persianSummary, i.authorName, i.authorNameFa, ...i.topicNamesFa])
    );
  }

  // Personalization context
  const userInterests: string[] = userId
    ? (
        db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
          interest_slug: string;
        }>
      ).map((r) => r.interest_slug)
    : ['ai', 'finance', 'startups'];

  const personalDomainRanks: Record<string, Record<string, number>> = {};
  const likedTopics = new Set<string>();
  const notInterestedIds = new Set<string>();
  const hiddenContentIds = new Set<string>();
  const hiddenPersonIds = new Set<string>();

  if (userId) {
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
      if (!personalDomainRanks[r.domain][r.person_id] || r.rank_order < personalDomainRanks[r.domain][r.person_id]) {
        personalDomainRanks[r.domain][r.person_id] = r.rank_order;
      }
    }

    const likedRows = db
      .prepare(
        `SELECT ci.topic_ids_json FROM content_likes cl
         JOIN content_items ci ON ci.id = cl.content_id
         WHERE cl.user_id = ?`
      )
      .all(userId) as Array<{ topic_ids_json: string }>;
    for (const lr of likedRows) {
      for (const tid of JSON.parse(lr.topic_ids_json || '[]') as string[]) likedTopics.add(tid);
    }

    const fbRows = db
      .prepare('SELECT content_id, feedback_type FROM content_feedback WHERE user_id = ?')
      .all(userId) as Array<{ content_id: string; feedback_type: string }>;
    for (const fb of fbRows) {
      if (fb.feedback_type === 'hidden') hiddenContentIds.add(fb.content_id);
      if (fb.feedback_type === 'not_interested') notInterestedIds.add(fb.content_id);
    }

    const hpRows = db.prepare('SELECT person_id FROM hidden_people WHERE user_id = ?').all(userId) as Array<{
      person_id: string;
    }>;
    for (const hp of hpRows) hiddenPersonIds.add(hp.person_id);
  }

  const rankingConfig = getRankingConfig(db, domain && domain !== 'all' ? domain : 'all');

  if (tab === 'most_liked') {
    items = items
      .filter((i) => !hiddenContentIds.has(i.id) && !hiddenPersonIds.has(i.authorId))
      .sort((a, b) => b.likeCount - a.likeCount || b.publishedAt.localeCompare(a.publishedAt));
  } else if (tab === 'latest') {
    items = items
      .filter((i) => !hiddenContentIds.has(i.id) && !hiddenPersonIds.has(i.authorId))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } else {
    // For You personalized ranking
    const scored: ContentItem[] = [];
    for (const item of items) {
      const resScore = computePersonalFeedScore({
        item,
        userInterests,
        personalDomainRanks,
        editorialDomainRanks: item._editorialRanks,
        likedTopics,
        notInterestedIds,
        hiddenContentIds,
        hiddenPersonIds,
        config: rankingConfig,
      });
      if (!resScore.excluded) {
        const { _editorialRanks, ...clean } = item;
        scored.push({
          ...clean,
          relevanceScore: resScore.score,
          relevanceReasons: resScore.reasons,
        });
      }
    }
    scored.sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0));
    res.json({ items: scored });
    return;
  }

  res.json({
    items: items.map(({ _editorialRanks, ...clean }) => clean),
  });
});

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
  }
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
  }
  // Never expose global save counts
  res.json({ saved: !already });
});

apiRouter.post('/content/:id/view', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare(
    `INSERT INTO content_views (user_id, content_id, viewed_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id, content_id) DO UPDATE SET viewed_at = excluded.viewed_at`
  ).run(req.user!.userId, req.params.id, new Date().toISOString());
  res.json({ ok: true });
});

apiRouter.post('/content/:id/feedback', requireUser, (req: AuthedRequest, res) => {
  const { feedbackType } = req.body as { feedbackType?: 'not_interested' | 'hidden' | 'clear' };
  const db = getDb();
  const userId = req.user!.userId;
  const contentId = req.params.id;
  if (feedbackType === 'clear') {
    db.prepare('DELETE FROM content_feedback WHERE user_id = ? AND content_id = ?').run(userId, contentId);
    res.json({ ok: true });
    return;
  }
  if (feedbackType !== 'not_interested' && feedbackType !== 'hidden') {
    res.status(400).json({ error: 'نوع بازخورد نامعتبر است.' });
    return;
  }
  db.prepare(
    `INSERT INTO content_feedback (user_id, content_id, feedback_type, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, content_id) DO UPDATE SET feedback_type = excluded.feedback_type, created_at = excluded.created_at`
  ).run(userId, contentId, feedbackType, new Date().toISOString());
  res.json({ ok: true });
});

apiRouter.post('/content/hidden/person/:personId', requireUser, (req: AuthedRequest, res) => {
  const { hidden } = req.body as { hidden?: boolean };
  const db = getDb();
  const userId = req.user!.userId;
  const personId = req.params.personId;
  if (hidden === false) {
    db.prepare('DELETE FROM hidden_people WHERE user_id = ? AND person_id = ?').run(userId, personId);
  } else {
    db.prepare('INSERT OR IGNORE INTO hidden_people (user_id, person_id, created_at) VALUES (?, ?, ?)').run(
      userId,
      personId,
      new Date().toISOString()
    );
  }
  res.json({ ok: true });
});

// === TOPICS & CONSENSUS VS DISAGREEMENT ===

apiRouter.get('/topics', (_req, res) => {
  const db = getDb();
  const topicMap = getTopicMap(db);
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
  }));

  res.json({ items });
});

apiRouter.get('/topics/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const topicMap = getTopicMap(db);
  const topic = topicMap.get(req.params.id);
  if (!topic) {
    res.status(404).json({ error: 'موضوع یافت نشد.' });
    return;
  }

  const allContentRows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const relatedContent = allContentRows
    .map((r) => mapContentRow(db, r, topicMap, req.user?.userId))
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
    .map((oid) => db.prepare('SELECT * FROM organizations WHERE id = ?').get(oid))
    .filter(Boolean);

  res.json({
    topic,
    relatedTopics: topic.relatedTopicIds.map((id) => topicMap.get(id)).filter(Boolean),
    childrenTopics: Array.from(topicMap.values()).filter((t) => t.parentId === topic.id),
    content: relatedContent,
    positions,
    organizations,
    analysisMeta: {
      sourceCount: new Set([...relatedContent.map((c) => c.canonicalUrl), ...positions.map((p) => p.sourceUrl)]).size,
      periodLabel: 'آذر ۱۴۰۵ (دسامبر ۲۰۲۶)',
    },
  });
});

// === MY UNIVERSE (DOMAIN-INDEPENDENT LISTS & RANKINGS) ===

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
      isPublic: Boolean(u.is_public),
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
  const { name, domain, isPublic } = req.body as { name?: string; domain?: string; isPublic?: boolean };
  if (!name?.trim()) {
    res.status(400).json({ error: 'نام فهرست الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `uni-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    'INSERT INTO user_universes (id, user_id, name, domain, is_public, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, req.user!.userId, name.trim(), domain || 'general', isPublic ? 1 : 0, new Date().toISOString());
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
  const { name, isPublic, items } = req.body as {
    name?: string;
    isPublic?: boolean;
    items?: Array<{ personId: string; rankOrder: number; personalTags: string[] }>;
  };

  db.exec('BEGIN');
  try {
    if (name?.trim()) {
      db.prepare('UPDATE user_universes SET name = ? WHERE id = ?').run(name.trim(), req.params.id);
    }
    if (typeof isPublic === 'boolean') {
      db.prepare('UPDATE user_universes SET is_public = ? WHERE id = ?').run(isPublic ? 1 : 0, req.params.id);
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
    res.status(400).json({ error: 'شناسه متفکر و جایگاه جدید الزامی است.' });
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

// === COLLECTIONS (PUBLIC, PRIVATE, FOLLOW VS CLONE) ===

apiRouter.get('/collections', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user?.userId;
  const rows = db
    .prepare(
      `SELECT c.*, u.display_name as owner_name
       FROM collections c
       JOIN users u ON u.id = c.owner_id
       WHERE c.is_public = 1 OR c.owner_id = ?
       ORDER BY c.updated_at DESC`
    )
    .all(userId || '') as Array<Record<string, unknown>>;

  res.json({ items: rows.map((r) => mapCollectionRow(db, r, userId)) });
});

apiRouter.post('/collections', requireUser, (req: AuthedRequest, res) => {
  const { name, description, isPublic, personIds, topicIds, tags } = req.body as {
    name?: string;
    description?: string;
    isPublic?: boolean;
    personIds?: string[];
    topicIds?: string[];
    tags?: string[];
  };
  if (!name?.trim()) {
    res.status(400).json({ error: 'نام مجموعه الزامی است.' });
    return;
  }
  const db = getDb();
  const id = `col-${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  const coverImages = [
    '/src/assets/images/collection_ai_frontier_1796917312180.jpg',
    '/src/assets/images/collection_macro_markets_1796917313748.jpg',
    '/src/assets/images/collection_founders_network_1796917312971.jpg',
  ];
  const cover = coverImages[Math.floor(Math.random() * coverImages.length)];

  db.prepare(
    `INSERT INTO collections (
      id, owner_id, name, description, cover_image, is_public,
      tags_json, person_ids_json, topic_ids_json, cloned_from_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  ).run(
    id,
    req.user!.userId,
    name.trim(),
    (description || '').trim(),
    cover,
    isPublic === false ? 0 : 1,
    JSON.stringify(tags ?? []),
    JSON.stringify(personIds ?? []),
    JSON.stringify(topicIds ?? []),
    now,
    now
  );

  const row = db
    .prepare('SELECT c.*, u.display_name as owner_name FROM collections c JOIN users u ON u.id = c.owner_id WHERE c.id = ?')
    .get(id) as Record<string, unknown>;
  res.status(201).json({ collection: mapCollectionRow(db, row, req.user!.userId) });
});

apiRouter.post('/collections/:id/follow', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const col = db.prepare('SELECT id, is_public, owner_id FROM collections WHERE id = ?').get(req.params.id) as
    | { id: string; is_public: number; owner_id: string }
    | undefined;
  if (!col || (!col.is_public && col.owner_id !== req.user!.userId)) {
    res.status(404).json({ error: 'مجموعه در دسترس نیست.' });
    return;
  }
  const exists = db
    .prepare('SELECT 1 FROM collection_followers WHERE user_id = ? AND collection_id = ?')
    .get(req.user!.userId, col.id);
  if (exists) {
    db.prepare('DELETE FROM collection_followers WHERE user_id = ? AND collection_id = ?').run(req.user!.userId, col.id);
  } else {
    db.prepare('INSERT INTO collection_followers (user_id, collection_id, followed_at) VALUES (?, ?, ?)').run(
      req.user!.userId,
      col.id,
      new Date().toISOString()
    );
  }
  res.json({ followed: !exists });
});

apiRouter.post('/collections/:id/clone', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const orig = db.prepare('SELECT * FROM collections WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!orig || (!orig.is_public && String(orig.owner_id) !== req.user!.userId)) {
    res.status(404).json({ error: 'مجموعه برای کلون کردن یافت نشد.' });
    return;
  }
  const newId = `col-${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO collections (
      id, owner_id, name, description, cover_image, is_public,
      tags_json, person_ids_json, topic_ids_json, cloned_from_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId,
    req.user!.userId,
    `${String(orig.name)} (کپی شخصی)`,
    String(orig.description),
    String(orig.cover_image),
    String(orig.tags_json),
    String(orig.person_ids_json),
    String(orig.topic_ids_json),
    String(orig.id),
    now,
    now
  );

  const row = db
    .prepare('SELECT c.*, u.display_name as owner_name FROM collections c JOIN users u ON u.id = c.owner_id WHERE c.id = ?')
    .get(newId) as Record<string, unknown>;
  res.status(201).json({ collection: mapCollectionRow(db, row, req.user!.userId) });
});

// === KNOWLEDGE GRAPH & PERSONAL NETWORK OVERLAY ===

apiRouter.get('/networks', (req: AuthedRequest, res) => {
  const db = getDb();
  const { domain, relationshipType, mode } = req.query as Record<string, string | undefined>;
  const relRows = db.prepare('SELECT * FROM relationships').all() as Array<Record<string, unknown>>;
  const personRows = db.prepare("SELECT * FROM persons WHERE verification_status != 'rejected'").all() as Array<
    Record<string, unknown>
  >;
  const orgRows = db.prepare('SELECT * FROM organizations').all() as Array<Record<string, unknown>>;
  const commRows = db.prepare('SELECT * FROM communities').all() as Array<Record<string, unknown>>;

  const peopleMap = new Map(personRows.map((p) => [String(p.id), mapPersonRow(p)]));
  const orgMap = new Map(orgRows.map((o) => [String(o.id), o]));
  const communities = commRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    nameFa: String(c.name_fa),
    descriptionFa: String(c.description_fa),
    domain: String(c.domain),
    memberPersonIds: JSON.parse(String(c.member_person_ids_json || '[]')) as string[],
  }));

  // Curated community memberships as explicit verified edges
  const communityEdges: RelationshipEdge[] = [];
  for (const comm of communities) {
    for (const pid of comm.memberPersonIds) {
      if (peopleMap.has(pid)) {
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

  if (mode === 'personal' && req.user) {
    const overlay = db
      .prepare('SELECT * FROM user_network_overlays WHERE user_id = ?')
      .get(req.user.userId) as Record<string, unknown> | undefined;
    if (overlay) {
      personalAddedNodes = JSON.parse(String(overlay.added_nodes_json || '[]'));
      const addedEdges = JSON.parse(String(overlay.added_edges_json || '[]')) as RelationshipEdge[];
      const removedIds = new Set(JSON.parse(String(overlay.removed_edge_ids_json || '[]')) as string[]);
      savedPositions = JSON.parse(String(overlay.node_positions_json || '{}'));
      edges = [
        ...edges.filter((e) => !removedIds.has(e.id)),
        ...addedEdges.map((e) => ({ ...e, isPersonalOverlay: true })),
      ];
    }
  }

  if (relationshipType && relationshipType !== 'all') {
    edges = edges.filter((e) => e.relationshipType === relationshipType);
  }

  // Collect active nodes from relationships, curated communities, orgs, and personal additions
  const nodeIds = new Set<string>();
  for (const e of edges) {
    nodeIds.add(e.sourceId);
    nodeIds.add(e.targetId);
  }
  for (const o of orgRows) nodeIds.add(String(o.id));
  for (const c of communities) nodeIds.add(c.id);
  for (const pn of personalAddedNodes) nodeIds.add(pn.id);

  const commMap = new Map(communities.map((c) => [c.id, c]));
  const nodes: Array<Omit<GraphNode, 'x' | 'y' | 'degree'>> = [];

  for (const id of nodeIds) {
    const p = peopleMap.get(id);
    if (p) {
      if (domain && domain !== 'all' && !p.domains.includes(domain as DomainSlug)) continue;
      nodes.push({
        id: p.id,
        label: p.nameFa,
        labelEn: p.name,
        nodeType: 'person',
        entitySubtype: p.titleFa || p.title,
        domain: p.domains[0] || 'technology',
        domains: p.domains,
        verificationStatus: p.verificationStatus,
        shortBioFa: p.shortBioFa,
        website: p.officialWebsite,
        organizations: p.organizations,
        communities: p.communities,
      });
      continue;
    }
    const o = orgMap.get(id);
    if (o) {
      if (domain && domain !== 'all' && String(o.domain) !== domain) continue;
      const orgTypeStr = String(o.org_type || 'Institution');
      nodes.push({
        id: String(o.id),
        label: String(o.name_fa || o.name),
        labelEn: String(o.name),
        nodeType: classifyOrgEntityType(orgTypeStr),
        entitySubtype: orgTypeStr,
        domain: String(o.domain),
        domains: [String(o.domain)],
        verificationStatus: 'verified',
        shortBioFa: String(o.description_fa || ''),
        website: o.website ? String(o.website) : null,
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
        shortBioFa: 'گره افزوده‌شده در لایه شبکه شخصی کاربر.',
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
  });
});

apiRouter.put('/networks/personal', requireUser, (req: AuthedRequest, res) => {
  const { addedNode, addedEdge, removeEdgeId, nodePositions, resetPositions, isPublic } = req.body as {
    addedNode?: { id: string; label: string; nodeType: EntityType; unverified?: boolean };
    addedEdge?: RelationshipEdge;
    removeEdgeId?: string;
    nodePositions?: Record<string, { x: number; y: number }>;
    resetPositions?: boolean;
    isPublic?: boolean;
  };
  const db = getDb();
  const userId = req.user!.userId;
  const now = new Date().toISOString();

  let existing = db
    .prepare('SELECT * FROM user_network_overlays WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;

  if (!existing) {
    const id = `net-${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(
      `INSERT INTO user_network_overlays (id, user_id, name, is_public, updated_at)
       VALUES (?, ?, 'شبکه دانش شخصی من', 0, ?)`
    ).run(id, userId, now);
    existing = db.prepare('SELECT * FROM user_network_overlays WHERE id = ?').get(id) as Record<string, unknown>;
  }

  const nodes = JSON.parse(String(existing.added_nodes_json || '[]')) as Array<Record<string, unknown>>;
  const edges = JSON.parse(String(existing.added_edges_json || '[]')) as RelationshipEdge[];
  const removed = new Set(JSON.parse(String(existing.removed_edge_ids_json || '[]')) as string[]);
  let positions = JSON.parse(String(existing.node_positions_json || '{}')) as Record<string, { x: number; y: number }>;

  if (addedNode) nodes.push(addedNode);
  if (addedEdge) edges.push({ ...addedEdge, id: addedEdge.id || `pedge-${Date.now()}`, isPersonalOverlay: true });
  if (removeEdgeId) removed.add(removeEdgeId);
  if (resetPositions) positions = {};
  if (nodePositions) Object.assign(positions, nodePositions);

  db.prepare(
    `UPDATE user_network_overlays
     SET added_nodes_json = ?, added_edges_json = ?, removed_edge_ids_json = ?, node_positions_json = ?, is_public = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    JSON.stringify(nodes),
    JSON.stringify(edges),
    JSON.stringify(Array.from(removed)),
    JSON.stringify(positions),
    typeof isPublic === 'boolean' ? (isPublic ? 1 : 0) : Number(existing.is_public),
    now,
    userId
  );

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

  // Never award contributor points or scores
  res.status(201).json({ id, status: 'pending' });
});

// === ORGANIZATIONS, SEARCH, BRIEFINGS, ALERTS ===

apiRouter.get('/organizations', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM organizations').all() as Array<Record<string, unknown>>;
  res.json({
    items: rows.map((o) => ({
      id: String(o.id),
      name: String(o.name),
      nameFa: String(o.name_fa),
      orgType: String(o.org_type),
      domain: String(o.domain),
      descriptionFa: String(o.description_fa),
      website: o.website ? String(o.website) : null,
    })),
  });
});

apiRouter.get('/search', (req: AuthedRequest, res) => {
  const q = String(req.query.q || '').trim();
  const db = getDb();
  if (!q) {
    res.json({ people: [], organizations: [], content: [], topics: [], collections: [] });
    return;
  }

  const topicMap = getTopicMap(db);
  const people = (db.prepare("SELECT * FROM persons WHERE verification_status != 'rejected'").all() as Array<Record<string, unknown>>)
    .map(mapPersonRow)
    .filter((p) => matchBilingualText(q, [p.name, p.nameFa, p.title, p.titleFa, ...p.aliases]))
    .slice(0, 12);

  const orgs = (db.prepare('SELECT * FROM organizations').all() as Array<Record<string, unknown>>)
    .filter((o) => matchBilingualText(q, [String(o.name), String(o.name_fa), String(o.description_fa)]))
    .slice(0, 8)
    .map((o) => ({ id: String(o.id), name: String(o.name), nameFa: String(o.name_fa), orgType: String(o.org_type) }));

  const content = (
    db
      .prepare(
        `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
         FROM content_items ci JOIN persons p ON p.id = ci.author_id
         WHERE ci.publication_status = 'published'`
      )
      .all() as Array<Record<string, unknown>>
  )
    .map((r) => mapContentRow(db, r, topicMap, req.user?.userId))
    .filter((c) => matchBilingualText(q, [c.originalTitle, c.persianTitle, c.persianSummary, c.authorName, c.authorNameFa]))
    .slice(0, 10);

  const topics = Array.from(topicMap.values())
    .filter((t) => matchBilingualText(q, [t.nameEn, t.nameFa, t.descriptionFa]))
    .slice(0, 8);

  const collections = (
    db
      .prepare(
        `SELECT c.*, u.display_name as owner_name FROM collections c JOIN users u ON u.id = c.owner_id
         WHERE c.is_public = 1 OR c.owner_id = ?`
      )
      .all(req.user?.userId || '') as Array<Record<string, unknown>>
  )
    .map((r) => mapCollectionRow(db, r, req.user?.userId))
    .filter((col) => matchBilingualText(q, [col.name, col.description, ...col.tags]))
    .slice(0, 6);

  res.json({ people, organizations: orgs, content, topics, collections });
});

apiRouter.get('/briefings', (req: AuthedRequest, res) => {
  const db = getDb();
  const freq = req.query.frequency === 'weekly' ? 'weekly' : 'daily';
  const topicMap = getTopicMap(db);
  const userId = req.user?.userId;

  const userInterests = userId
    ? (
        db.prepare('SELECT interest_slug FROM user_interests WHERE user_id = ?').all(userId) as Array<{
          interest_slug: string;
        }>
      ).map((r) => r.interest_slug)
    : ['ai', 'finance', 'startups'];

  const rows = db
    .prepare(
      `SELECT ci.*, p.name as author_name, p.name_fa as author_name_fa, p.verification_status as author_verification_status
       FROM content_items ci
       JOIN persons p ON p.id = ci.author_id
       WHERE ci.publication_status = 'published'
       ORDER BY ci.published_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const all = rows
    .map((r) => mapContentRow(db, r, topicMap, userId))
    .filter((c) => userInterests.length === 0 || c.domains.some((d) => userInterests.includes(d)));

  res.json({
    id: `br-${freq}-${new Date().toISOString().slice(0, 10)}`,
    frequency: freq,
    generatedAt: new Date().toISOString(),
    headlineFa:
      freq === 'daily'
        ? 'خلاصه هوشمند روزانه بر اساس حوزه‌ها و متفکران منتخب شما'
        : 'مرور جامع هفتگی ایده‌ها، مصاحبه‌ها و تحولات موضوعی',
    importantArticles: all.filter((c) => c.contentType === 'article').slice(0, 4),
    importantInterviews: all.filter((c) => c.contentType === 'interview').slice(0, 3),
    importantTweets: all.filter((c) => c.contentType === 'tweet' || c.contentType === 'thread').slice(0, 3),
    topicDevelopments: Array.from(topicMap.values())
      .slice(0, 4)
      .map((t) => ({
        topicNameFa: t.nameFa,
        summaryFa: t.descriptionFa,
      })),
  });
});

apiRouter.get('/alerts', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM user_alerts WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.userId) as Array<Record<string, unknown>>;
  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      label: String(r.label),
      targetType: String(r.target_type),
      targetId: String(r.target_id),
      keyword: r.keyword ? String(r.keyword) : undefined,
      isPaused: Boolean(r.is_paused),
      createdAt: String(r.created_at),
    })),
  });
});

apiRouter.post('/alerts', requireUser, (req: AuthedRequest, res) => {
  const { label, targetType, targetId, keyword } = req.body as {
    label?: string;
    targetType?: 'topic' | 'person' | 'organization';
    targetId?: string;
    keyword?: string;
  };
  if (!label?.trim() || !targetType || !targetId) {
    res.status(400).json({ error: 'اطلاعات هشدار کامل نیست.' });
    return;
  }
  const db = getDb();
  const id = `alr-${crypto.randomBytes(6).toString('hex')}`;
  db.prepare(
    'INSERT INTO user_alerts (id, user_id, label, target_type, target_id, keyword, is_paused, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  ).run(id, req.user!.userId, label.trim(), targetType, targetId, keyword?.trim() || null, new Date().toISOString());
  res.status(201).json({ id });
});

apiRouter.patch('/alerts/:id', requireUser, (req: AuthedRequest, res) => {
  const { isPaused, label } = req.body as { isPaused?: boolean; label?: string };
  const db = getDb();
  if (typeof isPaused === 'boolean') {
    db.prepare('UPDATE user_alerts SET is_paused = ? WHERE id = ? AND user_id = ?').run(
      isPaused ? 1 : 0,
      req.params.id,
      req.user!.userId
    );
  }
  if (label?.trim()) {
    db.prepare('UPDATE user_alerts SET label = ? WHERE id = ? AND user_id = ?').run(
      label.trim(),
      req.params.id,
      req.user!.userId
    );
  }
  res.json({ ok: true });
});

apiRouter.delete('/alerts/:id', requireUser, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare('DELETE FROM user_alerts WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  res.json({ ok: true });
});

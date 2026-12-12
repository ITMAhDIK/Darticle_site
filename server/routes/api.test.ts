import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { ensureSeeded } from '../db/init';
import { getDb, closeDbForTests } from '../db/schema';
import { attachAuthContext, requireCsrfOnMutation } from '../middleware/auth';
import { buildNewsroomPrompt } from '../services/aiService';
import { adminRouter } from './adminApi';
import { apiRouter } from './api';

let server: http.Server;
let baseUrl = '';
let tempDir = '';

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'darticle-v2-test-'));
  process.env.DARTICLE_DB_PATH = path.join(tempDir, 'test.db');
  delete process.env.ADMIN_PASSCODE;

  ensureSeeded();

  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use(attachAuthContext);
  app.use('/api/v1', requireCsrfOnMutation, apiRouter);
  app.use('/api/v1/admin', requireCsrfOnMutation, adminRouter);

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  closeDbForTests();
  if (tempDir && fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  delete process.env.DARTICLE_DB_PATH;
});

async function apiJson<T = Record<string, unknown>>(
  route: string,
  opts: {
    method?: string;
    body?: unknown;
    token?: string;
    adminToken?: string;
    skipCsrfHeader?: boolean;
  } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {};
  if (!opts.skipCsrfHeader) {
    headers['X-Requested-With'] = 'DarticleApp';
  }
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (opts.token) {
    headers['Authorization'] = `Bearer ${opts.token}`;
  }
  if (opts.adminToken) {
    headers['x-admin-token'] = opts.adminToken;
  }
  const res = await fetch(`${baseUrl}${route}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

test('Security: private endpoints, Super Admin RBAC, and CSRF reject unauthorized callers', async () => {
  const uniRes = await apiJson('/api/v1/universes');
  assert.equal(uniRes.status, 401);

  const adminRes = await apiJson('/api/v1/admin/dashboard');
  assert.equal(adminRes.status, 403);

  const csrfRes = await apiJson('/api/v1/auth/guest', { method: 'POST', skipCsrfHeader: true });
  assert.equal(csrfRes.status, 403);
});

test('User Identity: Persian username transliteration, Dice uniqueness, and public @username privacy', async () => {
  const reg = await apiJson<{
    token: string;
    user: { id: string; username: string; displayName: string };
  }>('/api/v1/auth/register', {
    method: 'POST',
    body: {
      email: 'mahdi@darticle.test',
      password: 'strong-password-123',
      displayName: 'مهدی',
      interests: ['ai', 'finance'],
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.username, 'mahdi');
  const token = reg.data.token;

  const dice = await apiJson<{ username: string }>('/api/v1/users/username/dice', {
    method: 'POST',
    token,
    body: { seedText: 'خسرو' },
  });
  assert.equal(dice.status, 200);
  assert.equal(dice.data.username, 'khosro');

  // Invalid username rejected
  const badUsername = await apiJson('/api/v1/users/profile', {
    method: 'PUT',
    token,
    body: { username: 'bad name!' },
  });
  assert.equal(badUsername.status, 400);

  // Public @username endpoint works and NEVER leaks private saves/networks
  const pub = await apiJson<{ profile: Record<string, unknown> }>('/api/v1/users/public/mahdi');
  assert.equal(pub.status, 200);
  assert.equal('saved' in pub.data.profile, false);
  assert.equal('email' in pub.data.profile, false);
  assert.equal('personalNetworks' in pub.data.profile, false);
});

test('Home vs Explore separation, Entity/Topic follows, and Explore-only Not Interested', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  assert.equal(guest.status, 201);
  const token = guest.data.token;

  // Unified entities include companies/labs/funds
  const orgRes = await apiJson<{ entity: { id: string; entityType: string }; investments: unknown[] }>(
    '/api/v1/entities/openai',
    { token }
  );
  assert.equal(orgRes.status, 200);
  assert.equal(orgRes.data.entity.entityType, 'research_lab');

  // Follow OpenAI entity
  const followOrg = await apiJson<{ followed: boolean }>('/api/v1/follows/entities/openai', {
    method: 'POST',
    token,
  });
  assert.equal(followOrg.status, 200);
  assert.equal(followOrg.data.followed, true);

  const home = await apiJson<{ items: Array<{ id: string; feedSource: string }> }>('/api/v1/home', { token });
  assert.equal(home.status, 200);
  assert.ok(home.data.items.length > 0);
  assert.equal(home.data.items[0].feedSource, 'following');

  // Explore Not Interested suppresses in Explore but NEVER hides from Search
  const exploreBefore = await apiJson<{
    recommendedForYou: Array<{ entity: { id: string } }>;
    recommendedContent: Array<{ id: string }>;
  }>('/api/v1/explore', { token });
  assert.equal(exploreBefore.status, 200);

  const ni = await apiJson('/api/v1/explore/not-interested', {
    method: 'POST',
    token,
    body: { scopeType: 'entity', targetId: 'howard-marks' },
  });
  assert.equal(ni.status, 200);

  const exploreAfter = await apiJson<{
    recommendedForYou: Array<{ entity: { id: string } }>;
  }>('/api/v1/explore', { token });
  assert.equal(
    exploreAfter.data.recommendedForYou.some((e) => e.entity.id === 'howard-marks'),
    false
  );

  const searchRes = await apiJson<{ entities: Array<{ id: string }> }>('/api/v1/search?q=Howard%20Marks', { token });
  assert.equal(searchRes.status, 200);
  assert.ok(searchRes.data.entities.some((e) => e.id === 'howard-marks'));
});

test('Personal Networks: private-only enforcement and strict max 10 limit per user', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  const token = guest.data.token;

  const createdIds: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const res = await apiJson<{ network: { id: string; isPublic: boolean } }>('/api/v1/networks/personal', {
      method: 'POST',
      token,
      body: { name: `شبکه خصوصی ${i}` },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.network.isPublic, false);
    createdIds.push(res.data.network.id);
  }

  // 11th network rejected cleanly with 409 Conflict
  const eleventh = await apiJson('/api/v1/networks/personal', {
    method: 'POST',
    token,
    body: { name: 'شبکه یازدهم غیرمجاز' },
  });
  assert.equal(eleventh.status, 409);

  // Deleting one frees a slot
  const del = await apiJson(`/api/v1/networks/personal/${createdIds[0]}`, {
    method: 'DELETE',
    token,
  });
  assert.equal(del.status, 200);

  const replacement = await apiJson('/api/v1/networks/personal', {
    method: 'POST',
    token,
    body: { name: 'شبکه جایگزین' },
  });
  assert.equal(replacement.status, 201);
});

test('Entity creation, Edit Proposals, Super Admin Inbox Approval, and Ingestion safeguards', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  const token = guest.data.token;

  // Create unverified entity with external link + custom domain
  const newEnt = await apiJson<{ entity: { id: string; verificationStatus: string } }>('/api/v1/entities', {
    method: 'POST',
    token,
    body: {
      entityType: 'research_lab',
      nameFa: 'آزمایشگاه آزمایشی',
      domains: ['ai'],
      customDomainName: 'حوزه شخصی کاربر',
      sourceLinks: [{ url: 'https://example.org/lab', sourceType: 'website' }],
    },
  });
  assert.equal(newEnt.status, 201);
  assert.equal(newEnt.data.entity.verificationStatus, 'unverified');

  // Propose edit to Warren Buffett (does not modify official record yet)
  const propEdit = await apiJson<{ id: string; status: string }>('/api/v1/entities/warren-buffett/propose-edit', {
    method: 'POST',
    token,
    body: {
      proposedChanges: { titleFa: 'رئیس هیئت‌مدیره برکشایر هاتاوی (به‌روزرسانی مستند)' },
      sourceUrls: ['https://www.berkshirehathaway.com'],
      rationaleFa: 'تطبیق با گزارش سالانه رسمی',
    },
  });
  assert.equal(propEdit.status, 201);
  assert.equal(propEdit.data.status, 'pending');

  // Super Admin claim & resolve proposal
  const claim = await apiJson<{ ok: boolean; token: string }>('/api/v1/admin/auth/claim', {
    method: 'POST',
    body: { passcode: 'SuperAdmin#2026' },
  });
  assert.equal(claim.status, 201);
  const adminToken = claim.data.token;

  const approveEdit = await apiJson(`/api/v1/admin/proposals/${propEdit.data.id}/resolve`, {
    method: 'POST',
    adminToken,
    body: { decision: 'approved', adminNoteFa: 'منبع رسمی تایید شد.' },
  });
  assert.equal(approveEdit.status, 200);

  const buffettAfter = await apiJson<{ entity: { titleFa: string } }>('/api/v1/entities/warren-buffett');
  assert.equal(buffettAfter.data.entity.titleFa, 'رئیس هیئت‌مدیره برکشایر هاتاوی (به‌روزرسانی مستند)');

  // Ingestion SSRF & attribution checks
  const ssrf = await apiJson('/api/v1/admin/content/ingest', {
    method: 'POST',
    adminToken,
    body: { sourceUrl: 'http://127.0.0.1:3000/secret', authorId: 'sam-altman' },
  });
  assert.equal(ssrf.status, 400);

  const mentioned = await apiJson('/api/v1/admin/content/ingest', {
    method: 'POST',
    adminToken,
    body: { sourceUrl: 'https://example.com/p1', authorId: 'sam-altman', attributionRole: 'mentioned' },
  });
  assert.equal(mentioned.status, 400);
});

test('Darticle 2.1: Verified research counts, avatars, checkpoints, network search, and newsroom AI prompt', async () => {
  const db = getDb();
  const invCount = (db.prepare('SELECT COUNT(*) as c FROM investments').get() as { c: number }).c;
  const ceCount = (db.prepare('SELECT COUNT(*) as c FROM career_events').get() as { c: number }).c;
  const relCount = (db.prepare('SELECT COUNT(*) as c FROM relationships').get() as { c: number }).c;
  const chkCount = (db.prepare('SELECT COUNT(*) as c FROM research_checkpoints').get() as { c: number }).c;
  const imgCount = (
    db.prepare("SELECT COUNT(*) as c FROM persons WHERE image_url IS NOT NULL AND image_url != ''").get() as { c: number }
  ).c;

  assert.ok(invCount >= 40, `Expected >= 40 investments, got ${invCount}`);
  assert.ok(ceCount >= 35, `Expected >= 35 career events, got ${ceCount}`);
  assert.ok(relCount >= 50, `Expected >= 50 relationships, got ${relCount}`);
  assert.ok(chkCount >= 15, `Expected >= 15 research checkpoints, got ${chkCount}`);
  assert.ok(imgCount >= 55, `Expected >= 55 entity avatars, got ${imgCount}`);

  // Network full-DB search supports Persian names, English names, and X handles
  const netByFa = await apiJson<{ items: Array<{ id: string; imageUrl?: string | null }> }>(
    '/api/v1/networks/search?q=' + encodeURIComponent('کتی وود')
  );
  assert.equal(netByFa.status, 200);
  assert.ok(netByFa.data.items.some((i) => i.id === 'cathie-wood'));

  const netByHandle = await apiJson<{ items: Array<{ id: string; xHandle?: string | null }> }>(
    '/api/v1/networks/search?q=' + encodeURIComponent('@CathieDWood')
  );
  assert.equal(netByHandle.status, 200);
  assert.ok(netByHandle.data.items.some((i) => i.id === 'cathie-wood' && i.xHandle === '@CathieDWood'));

  // Research checkpoints API
  const chkRes = await apiJson<{ items: Array<{ entityId: string; category: string; status: string }> }>(
    '/api/v1/research/checkpoints'
  );
  assert.equal(chkRes.status, 200);
  assert.ok(chkRes.data.items.length >= 15);

  // Entity profile includes verified investments, verificationStatus, avatar, and Persian relationship labels
  const mungerRes = await apiJson<{
    entity: { id: string; imageUrl: string | null };
    investments: Array<{ investmentType: string; verificationStatus?: string }>;
    relationships: Array<{ otherNameFa?: string }>;
  }>('/api/v1/entities/charlie-munger');
  assert.equal(mungerRes.status, 200);
  assert.ok(mungerRes.data.entity.imageUrl?.includes('/assets/avatars/charlie-munger'));
  assert.ok(mungerRes.data.investments.length >= 2);
  assert.ok(mungerRes.data.investments.every((inv) => inv.verificationStatus === 'verified'));
  assert.ok(mungerRes.data.relationships.some((r) => Boolean(r.otherNameFa && /[\u0600-\u06FF]/.test(r.otherNameFa))));

  const marksRes = await apiJson<{
    investments: Array<{ investmentType: string }>;
  }>('/api/v1/entities/howard-marks');
  assert.equal(marksRes.status, 200);
  assert.ok(marksRes.data.investments.length >= 2);

  // Newsroom AI prompt contains Persian TV presenter editorial framing
  const prompt = buildNewsroomPrompt({
    originalTitle: '2025 Berkshire Letter',
    rawText: 'Long term compounding remains essential.',
    sourceUrl: 'https://berkshirehathaway.com',
    authorName: 'Warren Buffett',
    contentType: 'article',
    aiConfig: {
      provider: 'gemini',
      model: 'gemini-4-hydrogen',
      promptVersion: 'darticle-fa-v2.1-newsroom',
      outputLanguage: 'fa',
      maxSummarySentences: 5,
      autoPublishConfidenceThreshold: 0.78,
      reviewConfidenceThreshold: 0.55,
      systemPromptTemplate: 'گوینده خبر شبکه مالی و اقتصادی با لحن دقیق، تحلیلی و بی‌طرف',
    },
    availableTopicIds: ['value-investing'],
    limitedMetadataOnly: false,
  });
  assert.ok(prompt.includes('مجری'));
  assert.ok(prompt.includes('خبر اصلی'));
});

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { ensureSeeded } from '../db/init';
import { closeDbForTests } from '../db/schema';
import { attachAuthContext, requireCsrfOnMutation } from '../middleware/auth';
import { adminRouter } from './adminApi';
import { apiRouter } from './api';

let server: http.Server;
let baseUrl = '';
let tempDir = '';

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'darticle-test-'));
  process.env.DARTICLE_DB_PATH = path.join(tempDir, 'test.db');
  delete process.env.ADMIN_PASSCODE;

  ensureSeeded();

  const app = express();
  app.use(express.json({ limit: '1mb' }));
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

test('Security: private endpoints and CSRF protection reject unauthenticated/unverified callers', async () => {
  const uniRes = await apiJson('/api/v1/universes');
  assert.equal(uniRes.status, 401);

  const adminRes = await apiJson('/api/v1/admin/dashboard');
  assert.equal(adminRes.status, 403);

  const csrfRes = await apiJson('/api/v1/auth/guest', { method: 'POST', skipCsrfHeader: true });
  assert.equal(csrfRes.status, 403);
});

test('Auth + My Universe: register, login, and persist domain-independent reordering', async () => {
  const reg = await apiJson<{ token: string; user: { id: string; email: string } }>('/api/v1/auth/register', {
    method: 'POST',
    body: {
      email: 'analyst@darticle.test',
      password: 'strong-password-123',
      displayName: 'تحلیلگر تست',
      interests: ['ai', 'finance', 'startups'],
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);

  const login = await apiJson<{ token: string }>('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'analyst@darticle.test', password: 'strong-password-123' },
  });
  assert.equal(login.status, 200);
  const token = login.data.token;

  const uniBefore = await apiJson<{
    lists: Array<{ id: string; domain: string; items: Array<{ personId: string; rankOrder: number }> }>;
  }>('/api/v1/universes', { token });
  assert.equal(uniBefore.status, 200);
  const aiList = uniBefore.data.lists.find((l) => l.domain === 'ai');
  assert.ok(aiList && aiList.items.length >= 3);

  const movedPersonId = aiList.items[2].personId;
  const reorderRes = await apiJson(`/api/v1/universes/${aiList.id}/reorder`, {
    method: 'POST',
    token,
    body: { personId: movedPersonId, targetIndex: 0 },
  });
  assert.equal(reorderRes.status, 200);

  const uniAfter = await apiJson<{
    lists: Array<{ id: string; domain: string; items: Array<{ personId: string; rankOrder: number }> }>;
  }>('/api/v1/universes', { token });
  const updatedAi = uniAfter.data.lists.find((l) => l.id === aiList.id)!;
  assert.equal(updatedAi.items[0].personId, movedPersonId);
  assert.equal(updatedAi.items[0].rankOrder, 1);
});

test('Likes vs private saves remain separated and likes never alter global KOL editorial rank', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  assert.equal(guest.status, 201);
  const token = guest.data.token;

  const feedBefore = await apiJson<{ items: Array<{ id: string; authorId: string; likeCount: number }> }>(
    '/api/v1/content?tab=latest',
    { token }
  );
  assert.ok(feedBefore.data.items.length > 0);
  const targetItem = feedBefore.data.items[0];
  const initialLikes = targetItem.likeCount;

  const personBefore = await apiJson<{ person: { editorialRanks: Record<string, number> } }>(
    `/api/v1/people/${targetItem.authorId}`
  );

  const likeRes = await apiJson<{ liked: boolean; likeCount: number }>(`/api/v1/content/${targetItem.id}/like`, {
    method: 'POST',
    token,
  });
  assert.equal(likeRes.status, 200);
  assert.equal(likeRes.data.liked, true);
  assert.equal(likeRes.data.likeCount, initialLikes + 1);

  const saveRes = await apiJson<Record<string, unknown>>(`/api/v1/content/${targetItem.id}/save`, {
    method: 'POST',
    token,
  });
  assert.equal(saveRes.status, 200);
  assert.equal(saveRes.data.saved, true);
  assert.equal('saveCount' in saveRes.data, false, 'Private save count must never be exposed');

  const activity = await apiJson<{ liked: Array<{ id: string }>; saved: Array<{ id: string }> }>(
    '/api/v1/users/activity',
    { token }
  );
  assert.ok(activity.data.liked.some((x) => x.id === targetItem.id));
  assert.ok(activity.data.saved.some((x) => x.id === targetItem.id));

  const personAfter = await apiJson<{ person: { editorialRanks: Record<string, number> } }>(
    `/api/v1/people/${targetItem.authorId}`
  );
  assert.deepEqual(personAfter.data.person.editorialRanks, personBefore.data.person.editorialRanks);
});

test('Collections Follow vs Clone creates an independent private copy', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  const token = guest.data.token;

  const cols = await apiJson<{ items: Array<{ id: string; name: string }> }>('/api/v1/collections', { token });
  assert.ok(cols.data.items.length > 0);
  const sourceCol = cols.data.items[0];

  const followRes = await apiJson<{ followed: boolean }>(`/api/v1/collections/${sourceCol.id}/follow`, {
    method: 'POST',
    token,
  });
  assert.equal(followRes.status, 200);
  assert.equal(followRes.data.followed, true);

  const cloneRes = await apiJson<{
    collection: { id: string; isPublic: boolean; clonedFromId: string | null };
  }>(`/api/v1/collections/${sourceCol.id}/clone`, {
    method: 'POST',
    token,
  });
  assert.equal(cloneRes.status, 201);
  assert.equal(cloneRes.data.collection.isPublic, false);
  assert.equal(cloneRes.data.collection.clonedFromId, sourceCol.id);
});

test('Network isolation, unverified KOL workflow, and Admin first-run claim + approval', async () => {
  const guest = await apiJson<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
  const token = guest.data.token;

  // 1. Personal overlay (edges + custom nodePositions) stays isolated from global graph
  await apiJson('/api/v1/networks/personal', {
    method: 'PUT',
    token,
    body: {
      nodePositions: { 'warren-buffett': { x: 222, y: 333 } },
      addedEdge: {
        id: 'pedge-test-1',
        sourceId: 'warren-buffett',
        targetId: 'sam-altman',
        sourceType: 'person',
        targetType: 'person',
        relationshipType: 'research_overlap',
        relationshipLabelFa: 'یادداشت شخصی تست',
        status: 'inferred',
        confidence: 0.7,
        isPersonalOverlay: true,
      },
    },
  });

  const globalGraph = await apiJson<{
    nodes: Array<{ id: string; nodeType: string; x: number; y: number }>;
    edges: Array<{ id: string }>;
    communities: Array<{ id: string }>;
  }>('/api/v1/networks?mode=global', { token });
  assert.equal(globalGraph.data.edges.some((e) => e.id === 'pedge-test-1'), false);
  assert.ok(globalGraph.data.nodes.some((n) => n.nodeType === 'person'));
  assert.ok(globalGraph.data.nodes.some((n) => n.nodeType === 'organization'));
  assert.ok(globalGraph.data.nodes.some((n) => n.nodeType === 'fund'));
  assert.ok(globalGraph.data.nodes.some((n) => n.nodeType === 'community'));
  assert.ok(globalGraph.data.communities.length >= 6);
  const globalBuffett = globalGraph.data.nodes.find((n) => n.id === 'warren-buffett')!;
  assert.notEqual(globalBuffett.x, 222);

  const personalGraph = await apiJson<{
    nodes: Array<{ id: string; x: number; y: number }>;
    edges: Array<{ id: string }>;
  }>('/api/v1/networks?mode=personal', { token });
  assert.equal(personalGraph.data.edges.some((e) => e.id === 'pedge-test-1'), true);
  const personalBuffett = personalGraph.data.nodes.find((n) => n.id === 'warren-buffett')!;
  assert.equal(personalBuffett.x, 222);
  assert.equal(personalBuffett.y, 333);

  // 2. Unverified KOL + Global relationship proposal
  const newKolRes = await apiJson<{ person: { id: string; verificationStatus: string } }>('/api/v1/people', {
    method: 'POST',
    token,
    body: {
      name: 'Test Researcher',
      nameFa: 'پژوهشگر آزمایشی',
      domains: ['ai'],
      roles: ['Researcher'],
    },
  });
  assert.equal(newKolRes.status, 201);
  assert.equal(newKolRes.data.person.verificationStatus, 'unverified');

  const propRes = await apiJson<{ id: string; status: string }>('/api/v1/networks/propose-relationship', {
    method: 'POST',
    token,
    body: {
      sourceId: 'warren-buffett',
      targetId: 'howard-marks',
      relationshipType: 'public_collaboration',
      relationshipLabelFa: 'هم‌افزایی فکری تاییدشده',
      evidenceUrl: 'https://oaktreecapital.com/insights',
    },
  });
  assert.equal(propRes.status, 201);
  assert.equal(propRes.data.status, 'pending');

  // 3. Admin first-run claim (atomic once)
  const claimRes = await apiJson<{ ok: boolean; token: string }>('/api/v1/admin/auth/claim', {
    method: 'POST',
    body: { passcode: 'AdminSecure#2026' },
  });
  assert.equal(claimRes.status, 201);
  const adminToken = claimRes.data.token;

  const secondClaim = await apiJson('/api/v1/admin/auth/claim', {
    method: 'POST',
    body: { passcode: 'AnotherPass#2026' },
  });
  assert.equal(secondClaim.status, 409);

  // 4. Admin approves moderation items
  const dash = await apiJson<{ moderationQueue: Array<{ id: string; status: string }> }>('/api/v1/admin/dashboard', {
    adminToken,
  });
  assert.equal(dash.status, 200);
  const pendingProp = dash.data.moderationQueue.find((m) => m.id === propRes.data.id);
  assert.ok(pendingProp);

  const approveProp = await apiJson(`/api/v1/admin/moderation/${propRes.data.id}/resolve`, {
    method: 'POST',
    adminToken,
    body: { decision: 'approved' },
  });
  assert.equal(approveProp.status, 200);

  const globalAfterApprove = await apiJson<{ edges: Array<{ relationshipLabelFa: string }> }>(
    '/api/v1/networks?mode=global'
  );
  assert.ok(globalAfterApprove.data.edges.some((e) => e.relationshipLabelFa === 'هم‌افزایی فکری تاییدشده'));

  // 5. Ingestion safeguards: SSRF, attribution, and post-watermark check
  const ssrfAttempt = await apiJson('/api/v1/admin/content/ingest', {
    method: 'POST',
    adminToken,
    body: { sourceUrl: 'http://127.0.0.1:3000/secret', authorId: 'sam-altman' },
  });
  assert.equal(ssrfAttempt.status, 400);

  const mentionedAttempt = await apiJson('/api/v1/admin/content/ingest', {
    method: 'POST',
    adminToken,
    body: { sourceUrl: 'https://example.com/post-1', authorId: 'sam-altman', attributionRole: 'mentioned' },
  });
  assert.equal(mentionedAttempt.status, 400);

  const backfillAttempt = await apiJson('/api/v1/admin/content/ingest', {
    method: 'POST',
    adminToken,
    body: {
      sourceUrl: 'https://example.com/old-post',
      authorId: 'sam-altman',
      publishedAt: '2025-01-01T00:00:00Z',
    },
  });
  assert.equal(backfillAttempt.status, 400);
});

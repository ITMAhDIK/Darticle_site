import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAgeFromBirthDate,
  computeDeterministicGraphLayout,
  computePersonalFeedScore,
  decidePublicationStatus,
  isDuplicateContent,
  isPostWatermarkEligible,
  isSafePublicHttpUrl,
  isValidPersonAttribution,
  matchBilingualText,
  normalizeSourceUrl,
  reorderPersonList,
  validateSummaryFormat,
} from './engine';
import type { ContentItem, RankingConfig } from '../../src/types/darticle';

const defaultConfig: RankingConfig = {
  id: 'default',
  domain: 'all',
  topicRelevanceWeight: 0.25,
  personalPriorityWeight: 0.3,
  editorialPriorityWeight: 0.2,
  contentQualityWeight: 0.1,
  recencyWeight: 0.1,
  interestMatchWeight: 0.05,
};

const sampleContent = (overrides: Partial<ContentItem> = {}): ContentItem => ({
  id: 'c1',
  canonicalUrl: 'https://example.com/essay',
  sourceSpecificId: 'rss-1',
  contentType: 'article',
  originalTitle: 'AI Agents and Reasoning',
  persianTitle: 'ایجنت‌های هوشمند و استدلال',
  originalLanguage: 'en',
  persianSummary: 'این مقاله به بررسی معماری ایجنت‌های هوشمند می‌پردازد. نویسنده تاکید می‌کند که استدلال چندمرحله‌ای کلید قابلیت اطمینان است.',
  keyTakeaways: ['استدلال چندمرحله‌ای اهمیت دارد', 'حافظه بلندمدت حیاتی است'],
  terminology: [],
  publishedAt: '2026-12-09T10:00:00Z',
  ingestedAt: '2026-12-09T12:00:00Z',
  authorId: 'elon-musk',
  authorName: 'Elon Musk',
  authorNameFa: 'ایلان ماسک',
  authorVerificationStatus: 'verified',
  attributionRole: 'author',
  domains: ['ai'],
  topicIds: ['ai-agents'],
  topicNamesFa: ['ایجنت‌های هوشمند'],
  organizationIds: ['xai'],
  likeCount: 5,
  confidenceScore: 0.92,
  confidenceDimensions: {
    sourceReliability: 0.95,
    authorIdentity: 0.95,
    attributionAccuracy: 0.95,
    extractionQuality: 0.9,
    summaryFidelity: 0.9,
    topicClassification: 0.9,
  },
  limitedMetadataOnly: false,
  publicationStatus: 'published',
  modelVersion: 'gemini-4-hydrogen',
  promptVersion: 'v1.0',
  ...overrides,
});

test('Personal priority is strictly isolated per domain', () => {
  const aiEssay = sampleContent({ id: 'c-ai', domains: ['ai'], authorId: 'elon-musk' });
  const startupEssay = sampleContent({ id: 'c-st', domains: ['startups'], authorId: 'elon-musk' });

  const personalRanks = {
    ai: { 'elon-musk': 5 },
    startups: { 'elon-musk': 1 },
  };

  const aiScore = computePersonalFeedScore({
    item: aiEssay,
    userInterests: ['ai', 'startups'],
    personalDomainRanks: personalRanks,
    editorialDomainRanks: { ai: 2, startups: 2 },
    likedTopics: new Set(),
    notInterestedIds: new Set(),
    hiddenContentIds: new Set(),
    hiddenPersonIds: new Set(),
    config: defaultConfig,
    nowMs: new Date('2026-12-10T10:00:00Z').getTime(),
  });

  const startupScore = computePersonalFeedScore({
    item: startupEssay,
    userInterests: ['ai', 'startups'],
    personalDomainRanks: personalRanks,
    editorialDomainRanks: { ai: 2, startups: 2 },
    likedTopics: new Set(),
    notInterestedIds: new Set(),
    hiddenContentIds: new Set(),
    hiddenPersonIds: new Set(),
    config: defaultConfig,
    nowMs: new Date('2026-12-10T10:00:00Z').getTime(),
  });

  assert.ok(startupScore.score > aiScore.score, 'Rank #1 in Startups must score higher than Rank #5 in AI');
});

test('Likes never inflate personal feed score or global KOL rank', () => {
  const lowLikes = sampleContent({ likeCount: 1 });
  const highLikes = sampleContent({ likeCount: 99999 });

  const s1 = computePersonalFeedScore({
    item: lowLikes,
    userInterests: ['ai'],
    personalDomainRanks: {},
    editorialDomainRanks: { ai: 3 },
    likedTopics: new Set(),
    notInterestedIds: new Set(),
    hiddenContentIds: new Set(),
    hiddenPersonIds: new Set(),
    config: defaultConfig,
    nowMs: new Date('2026-12-10T10:00:00Z').getTime(),
  });

  const s2 = computePersonalFeedScore({
    item: highLikes,
    userInterests: ['ai'],
    personalDomainRanks: {},
    editorialDomainRanks: { ai: 3 },
    likedTopics: new Set(),
    notInterestedIds: new Set(),
    hiddenContentIds: new Set(),
    hiddenPersonIds: new Set(),
    config: defaultConfig,
    nowMs: new Date('2026-12-10T10:00:00Z').getTime(),
  });

  assert.equal(s1.score, s2.score);
});

test('Hidden KOL or content is excluded cleanly', () => {
  const item = sampleContent({ authorId: 'sam-altman' });
  const res = computePersonalFeedScore({
    item,
    userInterests: ['ai'],
    personalDomainRanks: {},
    editorialDomainRanks: { ai: 1 },
    likedTopics: new Set(),
    notInterestedIds: new Set(),
    hiddenContentIds: new Set(),
    hiddenPersonIds: new Set(['sam-altman']),
    config: defaultConfig,
  });
  assert.equal(res.excluded, true);
});

test('URL normalization and defensive deduplication work across tracking params', () => {
  const normA = normalizeSourceUrl('https://www.OakTreeCapital.com/insights/memo/?utm_source=x&ref=home#top');
  const normB = normalizeSourceUrl('https://oaktreecapital.com/insights/memo');
  assert.equal(normA, normB);

  const dup = isDuplicateContent(
    {
      sourceSpecificId: 'new-id',
      canonicalUrl: 'https://www.oaktreecapital.com/insights/memo?utm_medium=social',
      title: 'Sea Change',
      authorId: 'howard-marks',
    },
    [
      {
        sourceSpecificId: 'rss-99',
        canonicalUrl: 'https://oaktreecapital.com/insights/memo',
        originalTitle: 'Sea Change',
        authorId: 'howard-marks',
      },
    ]
  );
  assert.equal(dup, true);
});

test('Attribution rejects mere third-party mentions', () => {
  assert.equal(isValidPersonAttribution('author'), true);
  assert.equal(isValidPersonAttribution('interview_guest'), true);
  assert.equal(isValidPersonAttribution('mentioned'), false);
});

test('Post-watermark rule prevents historical backfill prior to launch date', () => {
  assert.equal(isPostWatermarkEligible('2026-12-01T00:00:00Z', '2026-12-05T00:00:00Z'), false);
  assert.equal(isPostWatermarkEligible('2026-12-06T00:00:00Z', '2026-12-05T00:00:00Z'), true);
});

test('Summary validation enforces 2-4 concise sentences and max 3 takeaways', () => {
  const ok = validateSummaryFormat(
    'نرخ بهره واقعی در حال تغییر ساختار تخصیص سرمایه است. سرمایه‌گذاران باید حاشیه امنیت را در نظر بگیرند.',
    ['نکته اول', 'نکته دوم']
  );
  assert.equal(ok.valid, true);

  const tooManyTakeaways = validateSummaryFormat('جمله اول معتبر است. جمله دوم معتبر است.', ['1', '2', '3', '4']);
  assert.equal(tooManyTakeaways.valid, false);
});

test('Confidence-based publication gates auto-publish vs review vs reject', () => {
  const high = decidePublicationStatus(
    {
      sourceReliability: 0.95,
      authorIdentity: 0.95,
      attributionAccuracy: 0.92,
      extractionQuality: 0.9,
      summaryFidelity: 0.9,
      topicClassification: 0.88,
    },
    0.8,
    0.55
  );
  assert.equal(high.status, 'published');

  const weakAttribution = decidePublicationStatus(
    {
      sourceReliability: 0.95,
      authorIdentity: 0.95,
      attributionAccuracy: 0.6,
      extractionQuality: 0.9,
      summaryFidelity: 0.9,
      topicClassification: 0.9,
    },
    0.8,
    0.55
  );
  assert.equal(weakAttribution.status, 'review');
});

test('Missing birth date yields null (never fabricated)', () => {
  assert.equal(computeAgeFromBirthDate(null), null);
  assert.equal(computeAgeFromBirthDate('1930-08-30', new Date('2026-12-10T00:00:00Z')), 96);
});

test('Bilingual search matches Persian, Arabic variants, and English aliases', () => {
  assert.equal(matchBilingualText('بافت', ['Warren Buffett', 'وارن بافت', 'اوراکل اوماها']), true);
  assert.equal(matchBilingualText('كارد', ['کارد اعتباری']), true);
  assert.equal(matchBilingualText('altman', ['Sam Altman', 'سم آلتمن']), true);
});

test('SSRF protection blocks localhost and private IP ranges', () => {
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1:3000/api'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafePublicHttpUrl('https://oaktreecapital.com/feed'), true);
});

test('Reorder person list and deterministic graph layout preserve integrity', () => {
  const reordered = reorderPersonList(
    [
      { personId: 'a', rankOrder: 1, personalTags: [] },
      { personId: 'b', rankOrder: 2, personalTags: [] },
      { personId: 'c', rankOrder: 3, personalTags: [] },
    ],
    'c',
    0
  );
  assert.deepEqual(
    reordered.map((x) => [x.personId, x.rankOrder]),
    [
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ]
  );

  const layout = computeDeterministicGraphLayout(['n1', 'n2', 'n3'], [{ sourceId: 'n1', targetId: 'n2' }]);
  assert.equal(layout.n1.degree, 1);
  assert.equal(layout.n3.degree, 0);
});

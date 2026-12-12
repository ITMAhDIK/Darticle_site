import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAgeFromBirthDate,
  computePersonalFeedScore,
  decidePublicationStatus,
  filterVerifiedGlobalRelationships,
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

const SAMPLE_CONFIG: RankingConfig = {
  id: 'rk-all',
  domain: 'all',
  topicRelevanceWeight: 0.25,
  personalPriorityWeight: 0.25,
  editorialPriorityWeight: 0.2,
  contentQualityWeight: 0.15,
  recencyWeight: 0.1,
  interestMatchWeight: 0.05,
};

function makeItem(overrides: Partial<ContentItem> = {}): ContentItem {
  return {
    id: 'cnt-1',
    canonicalUrl: 'https://example.com/post-1',
    sourceSpecificId: 'post-1',
    contentType: 'article',
    originalTitle: 'Sample Essay',
    persianTitle: 'مقاله نمونه',
    originalLanguage: 'en',
    persianSummary: 'این یک خلاصه فارسی موجز در دو جمله است. نکته اصلی آن بر کیفیت سرمایه تاکید دارد.',
    keyTakeaways: ['کیفیت سرمایه'],
    terminology: [],
    publishedAt: '2026-12-10T06:00:00Z',
    ingestedAt: '2026-12-10T07:00:00Z',
    authorId: 'warren-buffett',
    authorName: 'Warren Buffett',
    authorNameFa: 'وارن بافت',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['finance'],
    topicIds: ['value-investing'],
    topicNamesFa: ['سرمایه‌گذاری ارزشی'],
    organizationIds: ['berkshire'],
    likeCount: 0,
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
    promptVersion: 'v2.0',
    ...overrides,
  };
}

describe('Darticle Pure Logic Engines', () => {
  it('computes domain-isolated personal feed score and excludes hidden records', () => {
    const item = makeItem();
    const scoreA = computePersonalFeedScore({
      item,
      userInterests: ['finance'],
      personalDomainRanks: { finance: { 'warren-buffett': 1 }, ai: { 'warren-buffett': 50 } },
      editorialDomainRanks: { finance: 1 },
      likedTopics: new Set(['value-investing']),
      notInterestedIds: new Set(),
      hiddenContentIds: new Set(),
      hiddenPersonIds: new Set(),
      config: SAMPLE_CONFIG,
      nowMs: new Date('2026-12-10T12:00:00Z').getTime(),
    });
    assert.equal(scoreA.excluded, false);
    assert.ok(scoreA.score > 0.7);

    const hiddenRes = computePersonalFeedScore({
      item,
      userInterests: ['finance'],
      personalDomainRanks: {},
      editorialDomainRanks: {},
      likedTopics: new Set(),
      notInterestedIds: new Set(),
      hiddenContentIds: new Set(['cnt-1']),
      hiddenPersonIds: new Set(),
      config: SAMPLE_CONFIG,
    });
    assert.equal(hiddenRes.excluded, true);
  });

  it('normalizes URLs, checks SSRF safety, and detects duplicates', () => {
    assert.equal(
      normalizeSourceUrl('https://www.example.com/post/?utm_source=x&ref=y#top'),
      'https://example.com/post'
    );
    assert.equal(isSafePublicHttpUrl('https://openai.com/index'), true);
    assert.equal(isSafePublicHttpUrl('http://127.0.0.1:3000/admin'), false);
    assert.equal(
      isDuplicateContent(
        { canonicalUrl: 'https://example.com/post?utm_source=rss', title: 'X', authorId: 'a' },
        [{ sourceSpecificId: '1', canonicalUrl: 'https://www.example.com/post/', originalTitle: 'X', authorId: 'a' }]
      ),
      true
    );
  });

  it('enforces attribution, watermark, summary format, bilingual search, age calculation, and reorder helpers', () => {
    assert.equal(isValidPersonAttribution('author'), true);
    assert.equal(isValidPersonAttribution('mentioned'), false);
    assert.equal(isPostWatermarkEligible('2026-12-05T00:00:00Z', '2026-12-01T00:00:00Z'), true);
    assert.equal(isPostWatermarkEligible('2026-11-20T00:00:00Z', '2026-12-01T00:00:00Z'), false);
    assert.equal(validateSummaryFormat('جمله اول بسیار مهم است. جمله دوم نکات تکمیلی دارد.', ['نکته اول']).valid, true);
    assert.equal(matchBilingualText('بافت', ['Warren Buffett', 'وارن بافت']), true);
    assert.equal(computeAgeFromBirthDate(null), null);
    assert.equal(
      decidePublicationStatus(
        {
          sourceReliability: 0.95,
          authorIdentity: 0.95,
          attributionAccuracy: 0.95,
          extractionQuality: 0.95,
          summaryFidelity: 0.95,
          topicClassification: 0.95,
        },
        0.8,
        0.55
      ).status,
      'published'
    );
    const reordered = reorderPersonList(
      [
        { personId: 'a', rankOrder: 1, personalTags: [] },
        { personId: 'b', rankOrder: 2, personalTags: [] },
      ],
      'b',
      0
    );
    assert.equal(reordered[0].personId, 'b');
    assert.equal(reordered[0].rankOrder, 1);
    assert.equal(
      filterVerifiedGlobalRelationships([
        {
          id: '1',
          sourceId: 'a',
          targetId: 'b',
          sourceType: 'person',
          targetType: 'person',
          relationshipType: 'founder',
          relationshipLabelFa: 'موسس',
          status: 'confirmed',
          evidenceSource: null,
          evidenceUrl: null,
          startDate: null,
          endDate: null,
          confidence: 1,
          notes: null,
          isPersonalOverlay: true,
        },
      ]).length,
      0
    );
  });
});

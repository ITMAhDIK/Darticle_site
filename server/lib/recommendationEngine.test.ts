import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ContentItem, Person, RankingConfig, RelationshipEdge, Topic } from '../../src/types/darticle';
import { rankExploreDiscovery, rankHomeFeed } from './recommendationEngine';

const TEST_CONFIG: RankingConfig = {
  id: 'rk-all',
  domain: 'all',
  topicRelevanceWeight: 0.25,
  personalPriorityWeight: 0.25,
  editorialPriorityWeight: 0.2,
  contentQualityWeight: 0.15,
  recencyWeight: 0.1,
  interestMatchWeight: 0.05,
};

function makePerson(id: string, nameFa: string, domains: Person['domains'], edRank: number): Person {
  return {
    id,
    slug: id,
    entityType: 'person',
    name: id,
    nameFa,
    aliases: [],
    title: 'Thinker',
    titleFa: 'متفکر',
    shortBioFa: 'توضیح کوتاه',
    domains,
    roles: ['Investor'],
    strategies: [],
    communities: [],
    organizations: [],
    birthDate: null,
    age: null,
    nationality: null,
    netWorthUsdBillions: null,
    careerStartYear: null,
    investmentExperienceYears: null,
    officialWebsite: null,
    socialAccounts: {},
    verificationStatus: 'verified',
    editorialRanks: { [domains[0]]: edRank },
    netWorthProvenance: null,
    imageUrl: null,
    imageProvenance: null,
    sourceLinks: [],
    investmentProfile: null,
    beliefsTimeline: [],
    createdAt: '2026-12-01T00:00:00Z',
  };
}

function makeContent(
  id: string,
  authorId: string,
  topicIds: string[],
  domains: ContentItem['domains'],
  likeCount = 0
): ContentItem {
  return {
    id,
    canonicalUrl: `https://example.com/${id}`,
    sourceSpecificId: id,
    contentType: 'article',
    originalTitle: id,
    persianTitle: `عنوان ${id}`,
    originalLanguage: 'en',
    persianSummary: 'خلاصه تستی دو جمله‌ای. نکته دوم.',
    keyTakeaways: ['نکته ۱'],
    terminology: [],
    publishedAt: '2026-12-10T10:00:00Z',
    ingestedAt: '2026-12-10T10:00:00Z',
    authorId,
    authorName: authorId,
    authorNameFa: authorId,
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains,
    topicIds,
    topicNamesFa: topicIds,
    organizationIds: [],
    likeCount,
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
  };
}

describe('Darticle 2.0 Home vs Explore Recommendation Separation', () => {
  const entities: Person[] = [
    makePerson('warren-buffett', 'وارن بافت', ['finance'], 1),
    makePerson('howard-marks', 'هاوارد مارکس', ['finance'], 2),
    makePerson('sam-altman', 'سم آلتمن', ['ai'], 1),
    makePerson('dario-amodei', 'داریو آمودی', ['ai'], 2),
    makePerson('jensen-huang', 'جنسن هوانگ', ['ai'], 3),
  ];

  const topics = new Map<string, Topic>([
    ['ai-agents', { id: 'ai-agents', slug: 'ai-agents', nameEn: 'AI Agents', nameFa: 'ایجنت‌های هوشمند', parentId: null, domain: 'ai', descriptionFa: '', relatedTopicIds: [] }],
    ['value-investing', { id: 'value-investing', slug: 'value-investing', nameEn: 'Value Investing', nameFa: 'سرمایه‌گذاری ارزشی', parentId: null, domain: 'finance', descriptionFa: '', relatedTopicIds: [] }],
  ]);

  const edges: RelationshipEdge[] = [
    {
      id: 'rel-1',
      sourceId: 'sam-altman',
      targetId: 'dario-amodei',
      sourceType: 'person',
      targetType: 'person',
      relationshipType: 'business_partner',
      relationshipLabelFa: 'همکار پیشین در اوپن‌ای‌آی',
      status: 'confirmed',
      evidenceSource: 'OpenAI',
      evidenceUrl: null,
      startDate: null,
      endDate: null,
      confidence: 1,
      notes: null,
    },
  ];

  const items = [
    makeContent('c-buffett', 'warren-buffett', ['value-investing'], ['finance'], 5),
    makeContent('c-marks', 'howard-marks', ['value-investing'], ['finance'], 500),
    makeContent('c-altman', 'sam-altman', ['ai-agents'], ['ai'], 10),
    makeContent('c-dario', 'dario-amodei', ['ai-agents'], ['ai'], 2),
  ];

  it('keeps Home feed strictly prioritized on followed entities plus clearly badged topic recommendations', () => {
    const res = rankHomeFeed({
      items,
      editorialRanksByAuthor: new Map(entities.map((e) => [e.id, e.editorialRanks])),
      followedEntityIds: new Set(['warren-buffett']),
      followedTopicIds: new Set(['ai-agents']),
      userInterests: ['finance'],
      personalDomainRanks: {},
      config: TEST_CONFIG,
      nowMs: new Date('2026-12-10T12:00:00Z').getTime(),
    });

    assert.equal(res.followedCount, 1);
    assert.equal(res.items[0].id, 'c-buffett');
    assert.equal(res.items[0].feedSource, 'following');
    const rec = res.items.find((x) => x.feedSource === 'recommended');
    assert.ok(rec);
    assert.equal(rec.authorFollowed, false);
  });

  it('produces distinct Explore recommendations for two users and enforces granular Not Interested without overgeneralizing', () => {
    const exploreUserA = rankExploreDiscovery({
      entities,
      contentItems: items,
      topics,
      edges,
      signals: {
        userInterests: ['ai'],
        followedEntityIds: new Set(['sam-altman']),
        followedTopicIds: new Set(['ai-agents']),
        likedContentTopicIds: new Map([['ai-agents', 2]]),
        savedContentTopicIds: new Map(),
        openedSourceEntityIds: new Set(),
        viewedEntityIds: new Set(),
        searchedKeywords: [],
        notInterestedEntityIds: new Set(),
        notInterestedTopicIds: new Set(),
        notInterestedContentIds: new Set(),
        collaborativeEntityScores: new Map([['dario-amodei', 0.25]]),
      },
      nowMs: new Date('2026-12-10T12:00:00Z').getTime(),
    });

    const exploreUserB = rankExploreDiscovery({
      entities,
      contentItems: items,
      topics,
      edges,
      signals: {
        userInterests: ['finance'],
        followedEntityIds: new Set(['warren-buffett']),
        followedTopicIds: new Set(['value-investing']),
        likedContentTopicIds: new Map(),
        savedContentTopicIds: new Map([['value-investing', 3]]),
        openedSourceEntityIds: new Set(['howard-marks']),
        viewedEntityIds: new Set(),
        searchedKeywords: [],
        notInterestedEntityIds: new Set(),
        notInterestedTopicIds: new Set(),
        notInterestedContentIds: new Set(),
        collaborativeEntityScores: new Map(),
      },
      nowMs: new Date('2026-12-10T12:00:00Z').getTime(),
    });

    // User A sees Dario (graph-linked + AI) above finance voices; User B sees Howard Marks / Buffett top
    assert.notEqual(exploreUserA.recommendedContent[0].id, exploreUserB.recommendedContent[0].id);
    const darioRec = exploreUserA.recommendedEntities.find((r) => r.entity.id === 'dario-amodei');
    assert.ok(darioRec);
    assert.ok(darioRec.reasons.some((r) => r.includes('سم آلتمن')));

    // Not interested on dario-amodei suppresses ONLY Dario, NOT Sam Altman or Jensen Huang in AI!
    const afterNotInterested = rankExploreDiscovery({
      entities,
      contentItems: items,
      topics,
      edges,
      signals: {
        userInterests: ['ai'],
        followedEntityIds: new Set(['sam-altman']),
        followedTopicIds: new Set(['ai-agents']),
        likedContentTopicIds: new Map(),
        savedContentTopicIds: new Map(),
        openedSourceEntityIds: new Set(),
        viewedEntityIds: new Set(),
        searchedKeywords: [],
        notInterestedEntityIds: new Set(['dario-amodei']),
        notInterestedTopicIds: new Set(),
        notInterestedContentIds: new Set(),
        collaborativeEntityScores: new Map(),
      },
    });
    assert.equal(afterNotInterested.recommendedEntities.some((r) => r.entity.id === 'dario-amodei'), false);
    assert.equal(afterNotInterested.recommendedEntities.some((r) => r.entity.id === 'jensen-huang'), true);
  });
});

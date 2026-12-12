import type {
  ContentItem,
  DomainSlug,
  Person,
  RankingConfig,
  RelationshipEdge,
  Topic,
} from '../../src/types/darticle';

export interface HomeFeedInput {
  items: ContentItem[];
  editorialRanksByAuthor: Map<string, Partial<Record<DomainSlug, number>>>;
  followedEntityIds: Set<string>;
  followedTopicIds: Set<string>;
  userInterests: string[];
  personalDomainRanks: Record<string, Record<string, number>>;
  config: RankingConfig;
  recommendedMixRatio?: number; // 0..0.5, default 0.3
  nowMs?: number;
}

/**
 * Darticle 2.0 Home Feed Engine:
 * Priority 1: Content from explicitly followed entities (ranked by editorial importance,
 *             personal priority, quality, recency, and topic match).
 * Priority 2: Content from unfollowed important entities matching user's followed topics/interests,
 *             explicitly badged as `feedSource: 'recommended'`.
 */
export function rankHomeFeed(input: HomeFeedInput): {
  items: ContentItem[];
  followedCount: number;
  recommendedCount: number;
} {
  const {
    items,
    editorialRanksByAuthor,
    followedEntityIds,
    followedTopicIds,
    userInterests,
    personalDomainRanks,
    config,
    recommendedMixRatio = 0.3,
    nowMs = Date.now(),
  } = input;

  const interestSet = new Set(userInterests.map((s) => s.toLowerCase()));
  const followedItems: ContentItem[] = [];
  const recommendedItems: ContentItem[] = [];

  for (const item of items) {
    const isFollowedAuthor = followedEntityIds.has(item.authorId);
    const matchedTopics = item.topicIds.filter((tid) => followedTopicIds.has(tid));
    const matchedDomains = item.domains.filter((d) => interestSet.has(d.toLowerCase()));
    const edRanks = editorialRanksByAuthor.get(item.authorId) ?? {};

    let bestEditorial = 0.25;
    for (const d of item.domains) {
      const rank = edRanks[d];
      if (typeof rank === 'number' && rank > 0) {
        bestEditorial = Math.max(bestEditorial, 1 / (1 + (rank - 1) * 0.14));
      }
    }

    let bestPersonal = 0;
    for (const d of item.domains) {
      const rank = personalDomainRanks[d]?.[item.authorId];
      if (typeof rank === 'number' && rank > 0) {
        bestPersonal = Math.max(bestPersonal, 1 / (1 + (rank - 1) * 0.3));
      }
    }

    const pubMs = new Date(item.publishedAt).getTime();
    const ageHours = Number.isFinite(pubMs) ? Math.max(0, (nowMs - pubMs) / (1000 * 60 * 60)) : 96;
    const recency = Math.exp(-ageHours / 96);
    const quality = Math.max(0, Math.min(1, item.confidenceScore));
    const topicMatch = Math.min(1, matchedTopics.length * 0.55 + matchedDomains.length * 0.25);

    if (isFollowedAuthor) {
      const score =
        bestEditorial * config.editorialPriorityWeight +
        bestPersonal * config.personalPriorityWeight +
        quality * config.contentQualityWeight +
        recency * config.recencyWeight +
        topicMatch * (config.topicRelevanceWeight + config.interestMatchWeight);

      const reasons = ['از فهرست دنبال‌شده‌های شما'];
      if (matchedTopics.length > 0) reasons.push('هم‌راستا با موضوعات دنبال‌شده');
      followedItems.push({
        ...item,
        authorFollowed: true,
        feedSource: 'following',
        relevanceScore: Number(score.toFixed(4)),
        relevanceReasons: reasons,
      });
    } else if (matchedTopics.length > 0 || (followedEntityIds.size === 0 && matchedDomains.length > 0)) {
      // Only surface important editorial or high-confidence voices in Home recommendations
      if (bestEditorial >= 0.35 || quality >= 0.85) {
        const recScore =
          topicMatch * 0.45 +
          bestEditorial * 0.3 +
          quality * 0.15 +
          recency * 0.1;
        const reasons =
          matchedTopics.length > 0
            ? [`پیشنهادی بر اساس موضوع ${item.topicNamesFa[0] || ''}`.trim()]
            : ['پیشنهادی از چهره‌های مرجع حوزه منتخب شما'];
        recommendedItems.push({
          ...item,
          authorFollowed: false,
          feedSource: 'recommended',
          relevanceScore: Number(recScore.toFixed(4)),
          relevanceReasons: reasons,
        });
      }
    }
  }

  followedItems.sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) || b.publishedAt.localeCompare(a.publishedAt));
  recommendedItems.sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) || b.publishedAt.localeCompare(a.publishedAt));

  if (followedItems.length === 0) {
    return {
      items: recommendedItems,
      followedCount: 0,
      recommendedCount: recommendedItems.length,
    };
  }

  // Blend followed items first, interleaving topic-based recommendations cleanly at configurable ratio
  const maxRecommended = Math.max(
    1,
    Math.min(recommendedItems.length, Math.ceil(followedItems.length * recommendedMixRatio))
  );
  const selectedRecs = recommendedItems.slice(0, maxRecommended);
  const merged: ContentItem[] = [];
  let recIdx = 0;
  for (let i = 0; i < followedItems.length; i++) {
    merged.push(followedItems[i]);
    if ((i + 1) % 3 === 0 && recIdx < selectedRecs.length) {
      merged.push(selectedRecs[recIdx++]);
    }
  }
  while (recIdx < selectedRecs.length) {
    merged.push(selectedRecs[recIdx++]);
  }

  return {
    items: merged,
    followedCount: followedItems.length,
    recommendedCount: selectedRecs.length,
  };
}

export interface ExploreUserSignals {
  userId?: string;
  userInterests: string[];
  followedEntityIds: Set<string>;
  followedTopicIds: Set<string>;
  likedContentTopicIds: Map<string, number>; // topicId -> weight
  savedContentTopicIds: Map<string, number>;
  openedSourceEntityIds: Set<string>;
  viewedEntityIds: Set<string>;
  searchedKeywords: string[];
  notInterestedEntityIds: Set<string>;
  notInterestedTopicIds: Set<string>;
  notInterestedContentIds: Set<string>;
  collaborativeEntityScores: Map<string, number>; // entityId -> 0..1 co-follow overlap
}

export interface ScoredExploreEntity {
  entity: Person;
  exploreScore: number;
  reasons: string[];
  alreadyFollowed: boolean;
  isSuppressed: boolean;
}

export interface ExploreEngineInput {
  entities: Person[];
  contentItems: ContentItem[];
  topics: Map<string, Topic>;
  edges: RelationshipEdge[];
  signals: ExploreUserSignals;
  nowMs?: number;
}

/**
 * Independent Darticle 2.0 Explore Hybrid Recommendation Engine:
 * ExploreScore(user, candidate) combines:
 * 1. Explicit positive signals (follow > save >= like > open_source > view > search)
 * 2. Granular negative signals (Explore-only Not Interested without overgeneralizing)
 * 3. Collaborative co-follow affinity
 * 4. Knowledge Graph proximity (1st/2nd degree connections to followed entities)
 * 5. Verified career/editorial importance (strictly decoupled from like counts)
 * 6. Domain/role diversity penalty
 * 7. Cold-start discovery support
 */
export function rankExploreDiscovery(input: ExploreEngineInput): {
  recommendedEntities: ScoredExploreEntity[];
  recommendedContent: ContentItem[];
  trendingTopics: Topic[];
} {
  const { entities, contentItems, topics, edges, signals, nowMs = Date.now() } = input;

  // Compute graph neighbors of followed entities (1st-degree & 2nd-degree)
  const directGraphNeighbors = new Map<string, string[]>(); // candidateId -> [followedNeighborName]
  const entityMap = new Map(entities.map((e) => [e.id, e]));

  for (const edge of edges) {
    if (signals.followedEntityIds.has(edge.sourceId) && !signals.followedEntityIds.has(edge.targetId)) {
      const srcName = entityMap.get(edge.sourceId)?.nameFa;
      if (srcName) {
        const list = directGraphNeighbors.get(edge.targetId) ?? [];
        list.push(srcName);
        directGraphNeighbors.set(edge.targetId, list);
      }
    }
    if (signals.followedEntityIds.has(edge.targetId) && !signals.followedEntityIds.has(edge.sourceId)) {
      const tgtName = entityMap.get(edge.targetId)?.nameFa;
      if (tgtName) {
        const list = directGraphNeighbors.get(edge.sourceId) ?? [];
        list.push(tgtName);
        directGraphNeighbors.set(edge.sourceId, list);
      }
    }
  }

  // Build entity -> topics map from contentItems
  const entityTopicMap = new Map<string, Set<string>>();
  for (const item of contentItems) {
    const s = entityTopicMap.get(item.authorId) ?? new Set<string>();
    for (const tid of item.topicIds) s.add(tid);
    entityTopicMap.set(item.authorId, s);
  }

  const interestSet = new Set(signals.userInterests.map((s) => s.toLowerCase()));
  const searchLower = signals.searchedKeywords.map((k) => k.toLowerCase().trim()).filter(Boolean);

  // Score candidate entities
  const rawScoredEntities: ScoredExploreEntity[] = [];
  for (const ent of entities) {
    if (ent.verificationStatus === 'rejected') continue;
    const isSuppressed = signals.notInterestedEntityIds.has(ent.id);

    // Editorial career importance (independent of user likes!)
    const rankValues = Object.values(ent.editorialRanks || {}).filter((v): v is number => typeof v === 'number' && v > 0);
    const bestEdRank = rankValues.length > 0 ? Math.min(...rankValues) : 45;
    const editorialImportance = ent.verificationStatus === 'verified' ? 1 / (1 + (bestEdRank - 1) * 0.08) : 0.22;

    // Positive signals
    const domainMatchCount = ent.domains.filter((d) => interestSet.has(d.toLowerCase())).length;
    const entTopics = entityTopicMap.get(ent.id) ?? new Set<string>();
    const followedTopicMatches = Array.from(entTopics).filter((tid) => signals.followedTopicIds.has(tid));
    const likedOrSavedAffinity = Array.from(entTopics).reduce(
      (sum, tid) => sum + (signals.savedContentTopicIds.get(tid) ?? 0) * 1.1 + (signals.likedContentTopicIds.get(tid) ?? 0),
      0
    );
    const openedSourceBoost = signals.openedSourceEntityIds.has(ent.id) ? 0.14 : 0;
    const viewedBoost = signals.viewedEntityIds.has(ent.id) ? 0.07 : 0;
    const searchMatch = searchLower.some(
      (kw) => ent.name.toLowerCase().includes(kw) || ent.nameFa.includes(kw)
    )
      ? 0.12
      : 0;

    // Graph proximity
    const graphLinks = directGraphNeighbors.get(ent.id) ?? [];
    const graphBoost = Math.min(0.28, graphLinks.length * 0.14);

    // Collaborative co-follow overlap
    const collabScore = Math.min(0.25, signals.collaborativeEntityScores.get(ent.id) ?? 0);

    // Granular negative preference (only affects specific entity or narrow topic overlap—never wipes entire domain)
    const suppressedTopicsCount = Array.from(entTopics).filter((tid) => signals.notInterestedTopicIds.has(tid)).length;
    let penalty = isSuppressed ? 0.85 : 0;
    if (!isSuppressed && entTopics.size > 0 && suppressedTopicsCount > 0) {
      penalty += Math.min(0.35, (suppressedTopicsCount / entTopics.size) * 0.35);
    }

    const totalScore = Math.max(
      0,
      editorialImportance * 0.36 +
        Math.min(0.24, domainMatchCount * 0.12 + followedTopicMatches.length * 0.1) +
        Math.min(0.18, likedOrSavedAffinity * 0.06) +
        openedSourceBoost +
        viewedBoost +
        searchMatch +
        graphBoost +
        collabScore -
        penalty
    );

    // Strictly build signal-backed reasons from real non-zero contributors
    const reasons: string[] = [];
    if (graphLinks.length > 0) {
      reasons.push(`ارتباط مستند شبکه‌ای با ${graphLinks[0]}`);
    }
    if (collabScore >= 0.08) {
      reasons.push('مورد توجه پژوهشگران هم‌مسیر شما');
    }
    if (followedTopicMatches.length > 0) {
      const tName = topics.get(followedTopicMatches[0])?.nameFa;
      if (tName) reasons.push(`هم‌راستا با موضوع ${tName}`);
    }
    if (openedSourceBoost > 0 || likedOrSavedAffinity >= 1) {
      reasons.push('مطابق با ذخیره‌ها و مطالعات اخیر شما');
    }
    if (reasons.length === 0 && editorialImportance >= 0.65) {
      reasons.push('جایگاه مرجع و سابقه تخصصی در این حوزه');
    }
    if (reasons.length === 0) {
      reasons.push('تنوع دیدگاه در حوزه‌های علمی و بازار');
    }

    rawScoredEntities.push({
      entity: ent,
      exploreScore: Number(totalScore.toFixed(4)),
      reasons: reasons.slice(0, 2),
      alreadyFollowed: signals.followedEntityIds.has(ent.id),
      isSuppressed,
    });
  }

  // Domain + entityType diversity re-ranking for top recommended unfollowed entities
  rawScoredEntities.sort((a, b) => b.exploreScore - a.exploreScore);
  const diversifiedEntities: ScoredExploreEntity[] = [];
  const domainAppearances = new Map<string, number>();

  for (const cand of rawScoredEntities) {
    if (cand.isSuppressed) continue;
    const primaryDomain = cand.entity.domains[0] || 'technology';
    const seen = domainAppearances.get(primaryDomain) ?? 0;
    const diversityPenalty = seen * 0.045;
    diversifiedEntities.push({
      ...cand,
      exploreScore: Number(Math.max(0, cand.exploreScore - diversityPenalty).toFixed(4)),
    });
    domainAppearances.set(primaryDomain, seen + 1);
  }
  diversifiedEntities.sort((a, b) => b.exploreScore - a.exploreScore);

  // Score Explore Content Items independently (supports cold-start + user signals + diversity)
  const entityScoreMap = new Map(rawScoredEntities.map((s) => [s.entity.id, s]));
  const scoredContent: ContentItem[] = [];

  for (const item of contentItems) {
    if (signals.notInterestedContentIds.has(item.id)) continue;
    if (signals.notInterestedEntityIds.has(item.authorId)) continue;

    const suppressedTopicOverlap = item.topicIds.some((tid) => signals.notInterestedTopicIds.has(tid));
    const authorEntry = entityScoreMap.get(item.authorId);
    const authorExplore = authorEntry?.exploreScore ?? 0.35;

    const topicAffinity = item.topicIds.reduce((acc, tid) => {
      let val = acc;
      if (signals.followedTopicIds.has(tid)) val += 0.22;
      val += (signals.savedContentTopicIds.get(tid) ?? 0) * 0.14;
      val += (signals.likedContentTopicIds.get(tid) ?? 0) * 0.1;
      return val;
    }, 0);

    const pubMs = new Date(item.publishedAt).getTime();
    const ageHours = Number.isFinite(pubMs) ? Math.max(0, (nowMs - pubMs) / (1000 * 60 * 60)) : 96;
    const recency = Math.exp(-ageHours / 120);
    const quality = Math.max(0, Math.min(1, item.confidenceScore));

    // Notice: popularity/likeCount NEVER enters editorialImportance or dominates ranking!
    let score =
      authorExplore * 0.45 +
      Math.min(0.32, topicAffinity) +
      quality * 0.14 +
      recency * 0.09 -
      (suppressedTopicOverlap ? 0.28 : 0);

    // Slightly favor unfollowed discovery in Explore while keeping followed fresh items accessible
    if (!signals.followedEntityIds.has(item.authorId)) {
      score += 0.05;
    }

    const reasons = [...(authorEntry?.reasons ?? [])];
    if (item.topicIds.some((tid) => signals.followedTopicIds.has(tid)) && reasons.length < 2) {
      reasons.push(`مرتبط با موضوع ${item.topicNamesFa[0] || ''}`.trim());
    }

    scoredContent.push({
      ...item,
      authorFollowed: signals.followedEntityIds.has(item.authorId),
      feedSource: signals.followedEntityIds.has(item.authorId) ? 'following' : 'recommended',
      relevanceScore: Number(Math.max(0, score).toFixed(4)),
      relevanceReasons: reasons.slice(0, 2),
    });
  }

  scoredContent.sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0));

  // Trending topics ranked by content coverage + non-suppressed topic affinity
  const topicContentCounts = new Map<string, number>();
  for (const item of contentItems) {
    for (const tid of item.topicIds) {
      topicContentCounts.set(tid, (topicContentCounts.get(tid) ?? 0) + 1);
    }
  }
  const trendingTopics = Array.from(topics.values())
    .map((t) => ({
      ...t,
      contentCount: topicContentCounts.get(t.id) ?? 0,
      isFollowed: signals.followedTopicIds.has(t.id),
    }))
    .sort((a, b) => (b.contentCount ?? 0) - (a.contentCount ?? 0));

  return {
    recommendedEntities: diversifiedEntities,
    recommendedContent: scoredContent,
    trendingTopics,
  };
}

// Short-TTL per-user Explore cache invalidated immediately upon user feedback/follow/like/save/view
const EXPLORE_CACHE_TTL_MS = 60_000;
const exploreCache = new Map<string, { expiresAt: number; payload: unknown }>();

export function getCachedExplorePayload<T>(cacheKey: string): T | null {
  const entry = exploreCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    exploreCache.delete(cacheKey);
    return null;
  }
  return entry.payload as T;
}

export function setCachedExplorePayload(cacheKey: string, payload: unknown): void {
  if (exploreCache.size > 200) {
    const oldestKey = exploreCache.keys().next().value;
    if (oldestKey) exploreCache.delete(oldestKey);
  }
  exploreCache.set(cacheKey, {
    expiresAt: Date.now() + EXPLORE_CACHE_TTL_MS,
    payload,
  });
}

export function invalidateExploreCacheForUser(userId?: string): void {
  if (!userId) return;
  for (const k of exploreCache.keys()) {
    if (k.startsWith(`${userId}:`)) {
      exploreCache.delete(k);
    }
  }
}

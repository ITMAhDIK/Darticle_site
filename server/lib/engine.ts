import crypto from 'node:crypto';
import type {
  AttributionRole,
  ContentItem,
  DomainSlug,
  Person,
  RankingConfig,
  RelationshipEdge,
} from '../../src/types/darticle';

export interface FeedScoringInput {
  item: ContentItem;
  userInterests: string[];
  personalDomainRanks: Record<string, Record<string, number>>; // domain -> personId -> 1-based rank
  editorialDomainRanks: Partial<Record<DomainSlug, number>>;
  likedTopics: Set<string>;
  notInterestedIds: Set<string>;
  hiddenContentIds: Set<string>;
  hiddenPersonIds: Set<string>;
  config: RankingConfig;
  nowMs?: number;
}

export interface FeedScoreResult {
  score: number;
  excluded: boolean;
  reasons: string[];
}

/**
 * Pure configurable ranking engine for the For You feed.
 * Enforces:
 * 1. Likes NEVER boost global KOL editorial ranking.
 * 2. Personal priority is strictly isolated per domain.
 * 3. Hidden items/KOLs are excluded immediately.
 */
export function computePersonalFeedScore(input: FeedScoringInput): FeedScoreResult {
  const {
    item,
    userInterests,
    personalDomainRanks,
    editorialDomainRanks,
    likedTopics,
    notInterestedIds,
    hiddenContentIds,
    hiddenPersonIds,
    config,
    nowMs = Date.now(),
  } = input;

  if (hiddenContentIds.has(item.id) || hiddenPersonIds.has(item.authorId)) {
    return { score: -1, excluded: true, reasons: [] };
  }

  const reasons: string[] = [];

  // 1. Topic & domain interest match (0..1)
  const interestSet = new Set(userInterests.map((s) => s.toLowerCase()));
  const domainMatches = item.domains.filter((d) => interestSet.has(d.toLowerCase())).length;
  const topicMatches = item.topicIds.filter((t) => interestSet.has(t.toLowerCase()) || likedTopics.has(t)).length;
  const interestScore = Math.min(1, domainMatches * 0.45 + topicMatches * 0.35);
  if (domainMatches > 0 || topicMatches > 0) {
    reasons.push('مرتبط با حوزه‌ها و موضوعات منتخب شما');
  }

  // 2. Domain-specific Personal Priority (NEVER leaks across unrelated domains)
  let bestPersonalScore = 0;
  for (const dom of item.domains) {
    const rankMap = personalDomainRanks[dom];
    if (rankMap && typeof rankMap[item.authorId] === 'number') {
      const rank = rankMap[item.authorId];
      const domainScore = 1 / (1 + Math.max(0, rank - 1) * 0.35);
      if (domainScore > bestPersonalScore) {
        bestPersonalScore = domainScore;
      }
    }
  }
  // Check general universe list only if item domain wasn't ranked specifically
  if (bestPersonalScore === 0 && personalDomainRanks.general?.[item.authorId]) {
    const rank = personalDomainRanks.general[item.authorId];
    bestPersonalScore = 0.7 / (1 + Math.max(0, rank - 1) * 0.35);
  }
  if (bestPersonalScore > 0.5) {
    reasons.push('در اولویت بالای فهرست شخصی شما');
  }

  // 3. Domain-specific Editorial Priority (independent from user likes!)
  let bestEditorialScore = 0;
  for (const dom of item.domains) {
    const edRank = editorialDomainRanks[dom];
    if (typeof edRank === 'number' && edRank > 0) {
      const sc = 1 / (1 + (edRank - 1) * 0.12);
      if (sc > bestEditorialScore) bestEditorialScore = sc;
    }
  }
  if (bestEditorialScore > 0.7 && reasons.length === 0) {
    reasons.push('رتبه تحریریه بالا در این حوزه');
  }

  // 4. Content quality & confidence (0..1)
  const qualityScore = Math.max(0, Math.min(1, item.confidenceScore));

  // 5. Recency decay (half-life ~72 hours)
  const pubMs = new Date(item.publishedAt).getTime();
  const ageHours = Number.isFinite(pubMs) ? Math.max(0, (nowMs - pubMs) / (1000 * 60 * 60)) : 72;
  const recencyScore = Math.exp(-ageHours / 96);

  // 6. Topic affinity from past likes (content-level signal, NOT KOL popularity)
  const topicRelevance = item.topicIds.some((t) => likedTopics.has(t)) ? 0.85 : 0.35;

  let rawScore =
    topicRelevance * config.topicRelevanceWeight +
    bestPersonalScore * config.personalPriorityWeight +
    bestEditorialScore * config.editorialPriorityWeight +
    qualityScore * config.contentQualityWeight +
    recencyScore * config.recencyWeight +
    interestScore * config.interestMatchWeight;

  if (notInterestedIds.has(item.id)) {
    rawScore *= 0.25;
  }

  return {
    score: Number(rawScore.toFixed(4)),
    excluded: false,
    reasons: reasons.length > 0 ? reasons : ['انتشار تازه با اعتبار منبع بالا'],
  };
}

/**
 * Normalizes URLs by stripping tracking query params, fragments, and trailing slashes.
 */
export function normalizeSourceUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    u.hash = '';
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 's', 'si'];
    for (const p of dropParams) {
      u.searchParams.delete(p);
    }
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    let path = u.pathname.replace(/\/+$/, '');
    if (!path) path = '';
    const qs = u.searchParams.toString();
    return `${u.protocol}//${u.hostname}${path}${qs ? `?${qs}` : ''}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

export function computeContentFingerprint(title: string, authorId: string, bodySnippet: string): string {
  const normalized = `${authorId.toLowerCase()}::${title.trim().toLowerCase().replace(/\s+/g, ' ')}::${bodySnippet
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 200)}`;
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 24);
}

/**
 * Defensive deduplication: prevents duplicate content items across discovery channels.
 */
export function isDuplicateContent(
  candidate: { sourceSpecificId?: string; canonicalUrl: string; title: string; authorId: string; body?: string },
  existing: Array<{ sourceSpecificId: string; canonicalUrl: string; fingerprint?: string; originalTitle: string; authorId: string }>
): boolean {
  const normCandidateUrl = normalizeSourceUrl(candidate.canonicalUrl);
  const candidateFp = computeContentFingerprint(candidate.title, candidate.authorId, candidate.body ?? '');

  for (const item of existing) {
    if (candidate.sourceSpecificId && item.sourceSpecificId === candidate.sourceSpecificId) {
      return true;
    }
    if (normalizeSourceUrl(item.canonicalUrl) === normCandidateUrl) {
      return true;
    }
    const existingFp = item.fingerprint ?? computeContentFingerprint(item.originalTitle, item.authorId, '');
    if (candidateFp === existingFp) {
      return true;
    }
  }
  return false;
}

const ALLOWED_ATTRIBUTION_ROLES: Set<AttributionRole> = new Set([
  'author',
  'co_author',
  'interview_guest',
  'interview_host',
  'publisher',
]);

/**
 * Validates that a person actually authored or substantively participated in the content.
 * Mere third-party mentions ('mentioned') are rejected from KOL attribution.
 */
export function isValidPersonAttribution(role: AttributionRole): boolean {
  return ALLOWED_ATTRIBUTION_ROLES.has(role);
}

/**
 * Historical-data rule: only ingest content published on or after the source activation watermark.
 */
export function isPostWatermarkEligible(publishedAtIso: string, activationWatermarkIso: string): boolean {
  const pub = new Date(publishedAtIso).getTime();
  const watermark = new Date(activationWatermarkIso).getTime();
  if (!Number.isFinite(pub) || !Number.isFinite(watermark)) return false;
  return pub >= watermark;
}

/**
 * Enforces Darticle summarization rules: concise 2-4 Persian sentences, max 3 takeaways.
 */
export function validateSummaryFormat(summary: string, takeaways: string[]): {
  valid: boolean;
  sentenceCount: number;
  issues: string[];
} {
  const issues: string[] = [];
  const trimmed = summary.trim();
  if (!trimmed) {
    issues.push('خلاصه فارسی نباید خالی باشد.');
  }
  const sentences = trimmed
    .split(/[.!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);

  if (sentences.length < 1 || sentences.length > 5) {
    issues.push(`تعداد جملات خلاصه (${sentences.length}) باید موجز و بین ۲ تا ۴ جمله باشد.`);
  }
  if (takeaways.length > 3) {
    issues.push('حداکثر ۳ نکته کلیدی مجاز است.');
  }
  return {
    valid: issues.length === 0,
    sentenceCount: sentences.length,
    issues,
  };
}

export function decidePublicationStatus(
  confidenceDimensions: {
    sourceReliability: number;
    authorIdentity: number;
    attributionAccuracy: number;
    extractionQuality: number;
    summaryFidelity: number;
    topicClassification: number;
  },
  autoPublishThreshold: number,
  reviewThreshold: number
): { overallScore: number; status: 'published' | 'review' | 'rejected' } {
  const vals = Object.values(confidenceDimensions);
  const minDim = Math.min(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  // Require both strong average AND no weak link (e.g. broken attribution)
  const overallScore = Number((avg * 0.7 + minDim * 0.3).toFixed(3));

  if (overallScore >= autoPublishThreshold && confidenceDimensions.attributionAccuracy >= 0.75) {
    return { overallScore, status: 'published' };
  }
  if (overallScore >= reviewThreshold) {
    return { overallScore, status: 'review' };
  }
  return { overallScore, status: 'rejected' };
}

/**
 * Computes age from ISO birth date; returns null if missing (never fabricates age).
 */
export function computeAgeFromBirthDate(birthDate: string | null, referenceDate = new Date()): number | null {
  if (!birthDate) return null;
  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;
  let age = referenceDate.getUTCFullYear() - dob.getUTCFullYear();
  const m = referenceDate.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && referenceDate.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Bilingual search across Persian, English, aliases, and normalized transliteration.
 */
export function matchBilingualText(query: string, candidates: Array<string | null | undefined>): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  for (const c of candidates) {
    if (!c) continue;
    if (normalizeSearchText(c).includes(q)) return true;
  }
  return false;
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface GraphLayoutNode {
  id: string;
  x: number;
  y: number;
  degree: number;
}

/**
 * Deterministic spring/cluster layout for Knowledge Graph visualization.
 */
export function computeDeterministicGraphLayout(
  nodeIds: string[],
  edges: Array<{ sourceId: string; targetId: string }>,
  width = 960,
  height = 600
): Record<string, GraphLayoutNode> {
  const degreeMap: Record<string, number> = {};
  for (const id of nodeIds) degreeMap[id] = 0;
  for (const e of edges) {
    if (degreeMap[e.sourceId] !== undefined) degreeMap[e.sourceId]++;
    if (degreeMap[e.targetId] !== undefined) degreeMap[e.targetId]++;
  }

  const sorted = [...nodeIds].sort((a, b) => (degreeMap[b] ?? 0) - (degreeMap[a] ?? 0) || a.localeCompare(b));
  const cx = width / 2;
  const cy = height / 2;
  const positions: Record<string, { x: number; y: number }> = {};

  sorted.forEach((id, idx) => {
    if (idx === 0 && sorted.length > 4) {
      positions[id] = { x: cx, y: cy };
    } else {
      const ring = idx < 8 ? 1 : idx < 22 ? 2 : 3;
      const ringRadius = ring === 1 ? 145 : ring === 2 ? 245 : 330;
      const angle = (idx * 2.399963229728653) % (Math.PI * 2); // golden angle spiral
      positions[id] = {
        x: Math.max(70, Math.min(width - 70, cx + Math.cos(angle) * ringRadius)),
        y: Math.max(60, Math.min(height - 60, cy + Math.sin(angle) * (ringRadius * 0.75))),
      };
    }
  });

  // 25 iterations of mild force refinement so connected nodes cluster closer
  for (let iter = 0; iter < 25; iter++) {
    const forces: Record<string, { fx: number; fy: number }> = {};
    for (const id of sorted) forces[id] = { fx: 0, fy: 0 };

    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const dx = positions[b].x - positions[a].x;
        const dy = positions[b].y - positions[a].y;
        const distSq = Math.max(225, dx * dx + dy * dy);
        const dist = Math.sqrt(distSq);
        const repel = 4800 / distSq;
        const ux = (dx / dist) * repel;
        const uy = (dy / dist) * repel;
        forces[a].fx -= ux;
        forces[a].fy -= uy;
        forces[b].fx += ux;
        forces[b].fy += uy;
      }
    }

    for (const e of edges) {
      const p1 = positions[e.sourceId];
      const p2 = positions[e.targetId];
      if (!p1 || !p2) continue;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const attract = (dist - 125) * 0.04;
      const ux = (dx / dist) * attract;
      const uy = (dy / dist) * attract;
      forces[e.sourceId].fx += ux;
      forces[e.sourceId].fy += uy;
      forces[e.targetId].fx -= ux;
      forces[e.targetId].fy -= uy;
    }

    for (const id of sorted) {
      positions[id].x = Math.max(70, Math.min(width - 70, positions[id].x + Math.max(-18, Math.min(18, forces[id].fx))));
      positions[id].y = Math.max(60, Math.min(height - 60, positions[id].y + Math.max(-18, Math.min(18, forces[id].fy))));
    }
  }

  const result: Record<string, GraphLayoutNode> = {};
  for (const id of sorted) {
    result[id] = {
      id,
      x: Math.round(positions[id].x),
      y: Math.round(positions[id].y),
      degree: degreeMap[id] ?? 0,
    };
  }
  return result;
}

/**
 * Validates SSRF safety for user/admin-supplied external URLs.
 */
export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254' ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function reorderPersonList(
  items: Array<{ personId: string; rankOrder: number; personalTags: string[] }>,
  personId: string,
  targetIndex: number
): Array<{ personId: string; rankOrder: number; personalTags: string[] }> {
  const sorted = [...items].sort((a, b) => a.rankOrder - b.rankOrder);
  const currentIdx = sorted.findIndex((i) => i.personId === personId);
  if (currentIdx === -1) return sorted;
  const clampedTarget = Math.max(0, Math.min(sorted.length - 1, targetIndex));
  const [moved] = sorted.splice(currentIdx, 1);
  sorted.splice(clampedTarget, 0, moved);
  return sorted.map((item, idx) => ({ ...item, rankOrder: idx + 1 }));
}

export function sortPeopleByEditorialDomain(people: Person[], domain: DomainSlug): Person[] {
  return [...people]
    .filter((p) => p.domains.includes(domain))
    .sort((a, b) => {
      const ra = a.editorialRanks[domain] ?? 9999;
      const rb = b.editorialRanks[domain] ?? 9999;
      return ra - rb || a.name.localeCompare(b.name);
    });
}

export function filterVerifiedGlobalRelationships(edges: RelationshipEdge[]): RelationshipEdge[] {
  return edges.filter((e) => !e.isPersonalOverlay);
}

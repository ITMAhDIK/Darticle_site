import type { DatabaseSync } from 'node:sqlite';
import type {
  AiConfig,
  CollectionItem,
  ContentItem,
  DomainSlug,
  Person,
  ProvenanceRecord,
  RankingConfig,
  RelationshipEdge,
  Topic,
} from '../../src/types/darticle';
import { computeAgeFromBirthDate } from '../lib/engine';

export function mapPersonRow(row: Record<string, unknown>): Person {
  const birthDate = (row.birth_date as string | null) ?? null;
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    nameFa: String(row.name_fa),
    aliases: JSON.parse(String(row.aliases_json || '[]')),
    title: String(row.title),
    titleFa: String(row.title_fa),
    shortBioFa: String(row.short_bio_fa),
    domains: JSON.parse(String(row.domains_json || '[]')),
    roles: JSON.parse(String(row.roles_json || '[]')),
    strategies: JSON.parse(String(row.strategies_json || '[]')),
    communities: JSON.parse(String(row.communities_json || '[]')),
    organizations: JSON.parse(String(row.organizations_json || '[]')),
    birthDate,
    age: computeAgeFromBirthDate(birthDate),
    nationality: (row.nationality as string | null) ?? null,
    netWorthUsdBillions: row.net_worth_usd_billions !== null && row.net_worth_usd_billions !== undefined
      ? Number(row.net_worth_usd_billions)
      : null,
    netWorthProvenance: row.net_worth_provenance_json
      ? (JSON.parse(String(row.net_worth_provenance_json)) as ProvenanceRecord)
      : null,
    careerStartYear: row.career_start_year !== null && row.career_start_year !== undefined
      ? Number(row.career_start_year)
      : null,
    investmentExperienceYears: row.investment_experience_years !== null && row.investment_experience_years !== undefined
      ? Number(row.investment_experience_years)
      : null,
    officialWebsite: (row.official_website as string | null) ?? null,
    socialAccounts: JSON.parse(String(row.social_accounts_json || '{}')),
    verificationStatus: row.verification_status as Person['verificationStatus'],
    editorialRanks: JSON.parse(String(row.editorial_ranks_json || '{}')),
    investmentProfile: row.investment_profile_json
      ? JSON.parse(String(row.investment_profile_json))
      : null,
    beliefsTimeline: JSON.parse(String(row.beliefs_timeline_json || '[]')),
    createdAt: String(row.created_at),
  };
}

export function mapContentRow(
  db: DatabaseSync,
  row: Record<string, unknown>,
  topicMap: Map<string, Topic>,
  currentUserId?: string
): ContentItem {
  const id = String(row.id);
  const likeCountRow = db
    .prepare('SELECT COUNT(*) as c FROM content_likes WHERE content_id = ?')
    .get(id) as { c: number };

  let userLiked = false;
  let userSaved = false;
  let userHidden = false;
  if (currentUserId) {
    userLiked = Boolean(
      db.prepare('SELECT 1 FROM content_likes WHERE user_id = ? AND content_id = ?').get(currentUserId, id)
    );
    userSaved = Boolean(
      db.prepare('SELECT 1 FROM content_saves WHERE user_id = ? AND content_id = ?').get(currentUserId, id)
    );
    userHidden = Boolean(
      db
        .prepare("SELECT 1 FROM content_feedback WHERE user_id = ? AND content_id = ? AND feedback_type = 'hidden'")
        .get(currentUserId, id)
    );
  }

  const topicIds: string[] = JSON.parse(String(row.topic_ids_json || '[]'));
  const topicNamesFa = topicIds.map((tid) => topicMap.get(tid)?.nameFa ?? tid);

  return {
    id,
    canonicalUrl: String(row.canonical_url),
    sourceSpecificId: String(row.source_specific_id),
    contentType: row.content_type as ContentItem['contentType'],
    originalTitle: String(row.original_title),
    persianTitle: String(row.persian_title),
    originalLanguage: String(row.original_language),
    persianSummary: String(row.persian_summary),
    keyTakeaways: JSON.parse(String(row.key_takeaways_json || '[]')),
    terminology: JSON.parse(String(row.terminology_json || '[]')),
    timestamps: JSON.parse(String(row.timestamps_json || '[]')),
    publishedAt: String(row.published_at),
    ingestedAt: String(row.ingested_at),
    authorId: String(row.author_id),
    authorName: String(row.author_name ?? ''),
    authorNameFa: String(row.author_name_fa ?? ''),
    authorVerificationStatus: (row.author_verification_status as ContentItem['authorVerificationStatus']) ?? 'verified',
    attributionRole: row.attribution_role as ContentItem['attributionRole'],
    domains: JSON.parse(String(row.domains_json || '[]')),
    topicIds,
    topicNamesFa,
    organizationIds: JSON.parse(String(row.organization_ids_json || '[]')),
    likeCount: Number(likeCountRow?.c ?? 0),
    userLiked,
    userSaved,
    userHidden,
    confidenceScore: Number(row.confidence_score),
    confidenceDimensions: JSON.parse(String(row.confidence_dimensions_json || '{}')),
    limitedMetadataOnly: Boolean(row.limited_metadata_only),
    publicationStatus: row.publication_status as ContentItem['publicationStatus'],
    modelVersion: String(row.model_version),
    promptVersion: String(row.prompt_version),
  };
}

export function getTopicMap(db: DatabaseSync): Map<string, Topic> {
  const rows = db.prepare('SELECT * FROM topics').all() as Array<Record<string, unknown>>;
  const map = new Map<string, Topic>();
  for (const r of rows) {
    map.set(String(r.id), {
      id: String(r.id),
      slug: String(r.slug),
      nameEn: String(r.name_en),
      nameFa: String(r.name_fa),
      parentId: (r.parent_id as string | null) ?? null,
      domain: r.domain as DomainSlug,
      descriptionFa: String(r.description_fa),
      relatedTopicIds: JSON.parse(String(r.related_topic_ids_json || '[]')),
    });
  }
  return map;
}

export function getAiConfig(db: DatabaseSync): AiConfig {
  const row = db.prepare("SELECT value_json FROM system_settings WHERE key = 'ai_config'").get() as
    | { value_json: string }
    | undefined;
  if (!row) {
    return {
      provider: 'Google Gemini',
      model: 'gemini-4-hydrogen',
      promptVersion: 'darticle-fa-v1.2',
      outputLanguage: 'fa',
      maxSummarySentences: 3,
      autoPublishConfidenceThreshold: 0.8,
      reviewConfidenceThreshold: 0.55,
      systemPromptTemplate: 'خلاصه موجز ۲ تا ۴ جمله فارسی روان ارائه دهید.',
    };
  }
  return JSON.parse(row.value_json) as AiConfig;
}

export function getRankingConfig(db: DatabaseSync, domain: string): RankingConfig {
  const row =
    (db.prepare('SELECT * FROM ranking_configs WHERE domain = ?').get(domain) as Record<string, unknown> | undefined) ??
    (db.prepare("SELECT * FROM ranking_configs WHERE domain = 'all'").get() as Record<string, unknown>);
  return {
    id: String(row.id),
    domain: row.domain as RankingConfig['domain'],
    topicRelevanceWeight: Number(row.topic_relevance_weight),
    personalPriorityWeight: Number(row.personal_priority_weight),
    editorialPriorityWeight: Number(row.editorial_priority_weight),
    contentQualityWeight: Number(row.content_quality_weight),
    recencyWeight: Number(row.recency_weight),
    interestMatchWeight: Number(row.interest_match_weight),
  };
}

export function mapCollectionRow(
  db: DatabaseSync,
  row: Record<string, unknown>,
  currentUserId?: string
): CollectionItem {
  const id = String(row.id);
  const followers = db
    .prepare('SELECT COUNT(*) as c FROM collection_followers WHERE collection_id = ?')
    .get(id) as { c: number };
  const isFollowed = currentUserId
    ? Boolean(
        db
          .prepare('SELECT 1 FROM collection_followers WHERE user_id = ? AND collection_id = ?')
          .get(currentUserId, id)
      )
    : false;
  return {
    id,
    ownerId: String(row.owner_id),
    ownerName: String(row.owner_name ?? 'کاربر دارتیکل'),
    name: String(row.name),
    description: String(row.description),
    coverImage: String(row.cover_image),
    isPublic: Boolean(row.is_public),
    tags: JSON.parse(String(row.tags_json || '[]')),
    personIds: JSON.parse(String(row.person_ids_json || '[]')),
    topicIds: JSON.parse(String(row.topic_ids_json || '[]')),
    followerCount: Number(followers?.c ?? 0),
    isFollowed,
    clonedFromId: (row.cloned_from_id as string | null) ?? null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapRelationshipRow(row: Record<string, unknown>): RelationshipEdge {
  return {
    id: String(row.id),
    sourceId: String(row.source_id),
    targetId: String(row.target_id),
    sourceType: row.source_type as RelationshipEdge['sourceType'],
    targetType: row.target_type as RelationshipEdge['targetType'],
    relationshipType: String(row.relationship_type),
    relationshipLabelFa: String(row.relationship_label_fa),
    status: row.status as RelationshipEdge['status'],
    evidenceSource: (row.evidence_source as string | null) ?? null,
    evidenceUrl: (row.evidence_url as string | null) ?? null,
    startDate: (row.start_date as string | null) ?? null,
    endDate: (row.end_date as string | null) ?? null,
    confidence: Number(row.confidence),
    notes: (row.notes as string | null) ?? null,
    isPersonalOverlay: false,
  };
}

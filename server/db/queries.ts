import type { DatabaseSync } from 'node:sqlite';
import type {
  AiConfig,
  CareerEventRecord,
  CompanyOutcome,
  ContentItem,
  DomainSlug,
  EntityChangeProposal,
  EntitySourceLink,
  InvestmentCategory,
  InvestmentRecord,
  Person,
  PersonalNetworkRecord,
  ProvenanceRecord,
  RankingConfig,
  RelationshipEdge,
  ResearchCheckpoint,
  Topic,
  UnifiedEntityType,
} from '../../src/types/darticle';
import { computeAgeFromBirthDate } from '../lib/engine';

export function mapPersonRow(row: Record<string, unknown>, followedIds?: Set<string>): Person {
  const birthDate = (row.birth_date as string | null) ?? null;
  const id = String(row.id);
  const entityType = ((row.entity_type as string | undefined) || 'person') as UnifiedEntityType;
  return {
    id,
    slug: String(row.slug),
    entityType,
    name: String(row.name),
    nameFa: String(row.name_fa),
    aliases: JSON.parse(String(row.aliases_json || '[]')),
    title: String(row.title),
    titleFa: String(row.title_fa),
    shortBioFa: String(row.short_bio_fa),
    lifeStoryFa: (row.life_story_fa as string | null) ?? null,
    careerSummaryFa: (row.career_summary_fa as string | null) ?? null,
    education: JSON.parse(String(row.education_json || '[]')),
    domains: JSON.parse(String(row.domains_json || '[]')),
    roles: JSON.parse(String(row.roles_json || '[]')),
    strategies: JSON.parse(String(row.strategies_json || '[]')),
    communities: JSON.parse(String(row.communities_json || '[]')),
    organizations: JSON.parse(String(row.organizations_json || '[]')),
    birthDate,
    age: entityType === 'person' ? computeAgeFromBirthDate(birthDate) : null,
    nationality: (row.nationality as string | null) ?? null,
    netWorthUsdBillions:
      row.net_worth_usd_billions !== null && row.net_worth_usd_billions !== undefined
        ? Number(row.net_worth_usd_billions)
        : null,
    netWorthProvenance: row.net_worth_provenance_json
      ? (JSON.parse(String(row.net_worth_provenance_json)) as ProvenanceRecord)
      : null,
    careerStartYear:
      row.career_start_year !== null && row.career_start_year !== undefined
        ? Number(row.career_start_year)
        : null,
    investmentExperienceYears:
      row.investment_experience_years !== null && row.investment_experience_years !== undefined
        ? Number(row.investment_experience_years)
        : null,
    officialWebsite: (row.official_website as string | null) ?? null,
    socialAccounts: JSON.parse(String(row.social_accounts_json || '{}')),
    xNumericId: (row.x_numeric_id as string | null) ?? null,
    imageUrl: (row.image_url as string | null) ?? null,
    imageProvenance: row.image_provenance_json
      ? JSON.parse(String(row.image_provenance_json))
      : null,
    foundedDate: (row.founded_date as string | null) ?? null,
    headquarters: (row.headquarters as string | null) ?? null,
    founders: JSON.parse(String(row.founders_json || '[]')),
    products: JSON.parse(String(row.products_json || '[]')),
    fundingHistory: JSON.parse(String(row.funding_history_json || '[]')),
    acquisitions: JSON.parse(String(row.acquisitions_json || '[]')),
    researchAreas: JSON.parse(String(row.research_areas_json || '[]')),
    majorModels: JSON.parse(String(row.major_models_json || '[]')),
    orgStatus: (row.org_status as string | null) ?? null,
    sourceLinks: JSON.parse(String(row.source_links_json || '[]')) as EntitySourceLink[],
    verificationStatus: row.verification_status as Person['verificationStatus'],
    editorialRanks: JSON.parse(String(row.editorial_ranks_json || '{}')),
    isFollowed: followedIds ? followedIds.has(id) : undefined,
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
  currentUserId?: string,
  followedEntityIds?: Set<string>
): ContentItem {
  const id = String(row.id);
  const likeCountRow = db
    .prepare('SELECT COUNT(*) as c FROM content_likes WHERE content_id = ?')
    .get(id) as { c: number };

  let userLiked = false;
  let userSaved = false;
  if (currentUserId) {
    userLiked = Boolean(
      db.prepare('SELECT 1 FROM content_likes WHERE user_id = ? AND content_id = ?').get(currentUserId, id)
    );
    userSaved = Boolean(
      db.prepare('SELECT 1 FROM content_saves WHERE user_id = ? AND content_id = ?').get(currentUserId, id)
    );
  }

  const topicIds: string[] = JSON.parse(String(row.topic_ids_json || '[]'));
  const topicNamesFa = topicIds.map((tid) => topicMap.get(tid)?.nameFa ?? tid);
  const authorId = String(row.author_id);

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
    authorId,
    authorName: String(row.author_name ?? ''),
    authorNameFa: String(row.author_name_fa ?? ''),
    authorEntityType: ((row.author_entity_type as string | undefined) || 'person') as UnifiedEntityType,
    authorImageUrl: (row.author_image_url as string | null) ?? null,
    authorVerificationStatus:
      (row.author_verification_status as ContentItem['authorVerificationStatus']) ?? 'verified',
    authorFollowed: followedEntityIds ? followedEntityIds.has(authorId) : undefined,
    attributionRole: row.attribution_role as ContentItem['attributionRole'],
    domains: JSON.parse(String(row.domains_json || '[]')),
    topicIds,
    topicNamesFa,
    organizationIds: JSON.parse(String(row.organization_ids_json || '[]')),
    likeCount: Number(likeCountRow?.c ?? 0),
    userLiked,
    userSaved,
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
      promptVersion: 'darticle-fa-v2.1-newsroom',
      outputLanguage: 'fa',
      maxSummarySentences: 4,
      autoPublishConfidenceThreshold: 0.8,
      reviewConfidenceThreshold: 0.55,
      systemPromptTemplate:
        'شما مجری ارشد تحریریه اقتصادی و فناوری دارتیکل هستید. خبر یا مقاله را با لحن فارسی معیار، پرقدرت و غیرترجمه‌زده یک مجری حرفه‌ای استودیو گزارش کنید: ۱) خبر اصلی، ۲) اهمیت راهبردی و پیامد سرمایه‌ای/فنی، ۳) چشم‌انداز پیش‌رو همراه با حداکثر ۳ نکته کلیدی متمایز.',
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

export function mapCareerEventRow(row: Record<string, unknown>): CareerEventRecord {
  return {
    id: String(row.id),
    entityId: String(row.entity_id),
    organizationId: (row.organization_id as string | null) ?? null,
    organizationName: String(row.organization_name),
    organizationNameFa: String(row.organization_name_fa),
    roleTitle: String(row.role_title),
    roleTitleFa: String(row.role_title_fa),
    relationshipRole: row.relationship_role as CareerEventRecord['relationshipRole'],
    startDate: (row.start_date as string | null) ?? null,
    endDate: (row.end_date as string | null) ?? null,
    isCurrent: Boolean(row.is_current),
    companyOutcome: (row.company_outcome as CompanyOutcome) || 'unknown',
    outcomeNoteFa: (row.outcome_note_fa as string | null) ?? null,
    summaryFa: (row.summary_fa as string | null) ?? null,
    sourceUrl: (row.source_url as string | null) ?? null,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export function mapInvestmentRow(row: Record<string, unknown>): InvestmentRecord {
  return {
    id: String(row.id),
    investorEntityId: String(row.investor_entity_id),
    targetEntityId: (row.target_entity_id as string | null) ?? null,
    targetName: String(row.target_name),
    targetNameFa: String(row.target_name_fa),
    investmentDate: String(row.investment_date),
    investmentType: row.investment_type as InvestmentCategory,
    vehicleName: (row.vehicle_name as string | null) ?? null,
    roundOrStage: (row.round_or_stage as string | null) ?? null,
    amountDisplay: (row.amount_display as string | null) ?? null,
    status: (row.status as InvestmentRecord['status']) || 'unknown',
    sourceName: (row.source_name as string | null) ?? null,
    sourceUrl: (row.source_url as string | null) ?? null,
    notesFa: (row.notes_fa as string | null) ?? null,
    verificationStatus: ((row.verification_status as string | undefined) || 'verified') as InvestmentRecord['verificationStatus'],
  };
}

export function mapResearchCheckpointRow(row: Record<string, unknown>): ResearchCheckpoint {
  return {
    id: String(row.id),
    entityId: String(row.entity_id),
    category: row.category as ResearchCheckpoint['category'],
    lastResearchedAt: String(row.last_researched_at),
    sourceCursor: (row.source_cursor as string | null) ?? null,
    status: row.status as ResearchCheckpoint['status'],
    recordsAdded: Number(row.records_added ?? 0),
    notes: (row.notes as string | null) ?? null,
  };
}

export function mapPersonalNetworkRow(row: Record<string, unknown>): PersonalNetworkRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    descriptionFa: String(row.description_fa || ''),
    isPublic: false,
    addedNodes: JSON.parse(String(row.added_nodes_json || '[]')),
    addedEdges: JSON.parse(String(row.added_edges_json || '[]')),
    removedEdgeIds: JSON.parse(String(row.removed_edge_ids_json || '[]')),
    nodePositions: JSON.parse(String(row.node_positions_json || '{}')),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapChangeProposalRow(row: Record<string, unknown>): EntityChangeProposal {
  return {
    id: String(row.id),
    entityId: String(row.entity_id),
    entityName: String(row.entity_name ?? row.entity_id),
    entityNameFa: String(row.entity_name_fa ?? row.entity_id),
    proposedByUserId: String(row.proposed_by_user_id),
    proposedByDisplayName: row.proposer_name ? String(row.proposer_name) : undefined,
    status: row.status as EntityChangeProposal['status'],
    currentSnapshot: JSON.parse(String(row.current_snapshot_json || '{}')),
    proposedChanges: JSON.parse(String(row.proposed_changes_json || '{}')),
    sourceUrls: JSON.parse(String(row.source_urls_json || '[]')),
    rationaleFa: String(row.rationale_fa || ''),
    adminNoteFa: (row.admin_note_fa as string | null) ?? null,
    reviewedBy: (row.reviewed_by as string | null) ?? null,
    reviewedAt: (row.reviewed_at as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

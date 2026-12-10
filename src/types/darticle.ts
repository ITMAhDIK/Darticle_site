export type DomainSlug = 'ai' | 'finance' | 'startups' | 'technology';

export type VerificationStatus = 'verified' | 'unverified' | 'rejected';

export type ContentType = 'article' | 'interview' | 'tweet' | 'thread' | 'podcast';

export type AttributionRole = 'author' | 'co_author' | 'interview_guest' | 'interview_host' | 'publisher' | 'mentioned';

export type PositionStance = 'positive' | 'negative' | 'neutral' | 'conditional';

export type RelationshipStatus = 'confirmed' | 'documented' | 'inferred';

export interface ProvenanceRecord {
  value: string | number | null;
  displayValue: string;
  sourceName: string | null;
  sourceUrl: string | null;
  retrievedDate: string | null;
  effectiveDate: string | null;
  currency?: string | null;
  confidence: 'high' | 'medium' | 'low' | 'unavailable';
  verificationStatus: VerificationStatus;
}

export interface Person {
  id: string;
  slug: string;
  name: string;
  nameFa: string;
  aliases: string[];
  title: string;
  titleFa: string;
  shortBioFa: string;
  domains: DomainSlug[];
  roles: string[];
  strategies: string[];
  communities: string[];
  organizations: { id: string; name: string; role: string; isCurrent: boolean }[];
  birthDate: string | null;
  age: number | null;
  nationality: string | null;
  netWorthUsdBillions: number | null;
  netWorthProvenance?: ProvenanceRecord | null;
  careerStartYear: number | null;
  investmentExperienceYears: number | null;
  officialWebsite: string | null;
  socialAccounts: { x?: string; youtube?: string; substack?: string };
  verificationStatus: VerificationStatus;
  editorialRanks: Partial<Record<DomainSlug, number>>;
  investmentProfile?: {
    philosophyFa: string;
    preferredAssets: string[];
    horizon: string;
    notableExits: string[];
    isInvestor: boolean;
    analysisType: 'public_disclosure' | 'ai_synthesis';
  } | null;
  beliefsTimeline?: {
    id: string;
    topicId: string;
    topicNameFa: string;
    date: string;
    stance: PositionStance;
    summaryFa: string;
    sourceTitle: string;
    sourceUrl: string;
    isDirectQuote: boolean;
  }[];
  createdAt: string;
}

export interface ContentItem {
  id: string;
  canonicalUrl: string;
  sourceSpecificId: string;
  contentType: ContentType;
  originalTitle: string;
  persianTitle: string;
  originalLanguage: string;
  persianSummary: string;
  keyTakeaways: string[];
  terminology: { term: string; explanationFa: string }[];
  timestamps?: { time: string; labelFa: string }[];
  publishedAt: string;
  ingestedAt: string;
  authorId: string;
  authorName: string;
  authorNameFa: string;
  authorVerificationStatus: VerificationStatus;
  attributionRole: AttributionRole;
  domains: DomainSlug[];
  topicIds: string[];
  topicNamesFa: string[];
  organizationIds: string[];
  likeCount: number;
  userLiked?: boolean;
  userSaved?: boolean;
  userHidden?: boolean;
  confidenceScore: number;
  confidenceDimensions: {
    sourceReliability: number;
    authorIdentity: number;
    attributionAccuracy: number;
    extractionQuality: number;
    summaryFidelity: number;
    topicClassification: number;
  };
  limitedMetadataOnly: boolean;
  publicationStatus: 'published' | 'review' | 'rejected';
  modelVersion: string;
  promptVersion: string;
  relevanceScore?: number;
  relevanceReasons?: string[];
}

export interface Topic {
  id: string;
  slug: string;
  nameEn: string;
  nameFa: string;
  parentId: string | null;
  domain: DomainSlug;
  descriptionFa: string;
  relatedTopicIds: string[];
  contentCount?: number;
  kolCount?: number;
}

export interface TopicPosition {
  id: string;
  topicId: string;
  personId: string;
  personName: string;
  personNameFa: string;
  stance: PositionStance;
  summaryFa: string;
  evidenceQuote: string;
  sourceTitle: string;
  sourceUrl: string;
  publishedAt: string;
  isDirectStatement: boolean;
  confidence: number;
}

export type EntityType = 'person' | 'organization' | 'fund' | 'community';

export type ExplorationMode = 'focus' | 'cluster' | 'hierarchy' | 'path';

export interface RelationshipEdge {
  id: string;
  sourceId: string;
  targetId: string;
  sourceType: EntityType;
  targetType: EntityType;
  relationshipType: string;
  relationshipLabelFa: string;
  status: RelationshipStatus;
  evidenceSource: string | null;
  evidenceUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  confidence: number;
  notes: string | null;
  isPersonalOverlay?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  nameFa: string;
  orgType: string;
  domain: DomainSlug;
  descriptionFa: string;
  website: string | null;
}

export interface Community {
  id: string;
  name: string;
  nameFa: string;
  descriptionFa: string;
  domain: DomainSlug;
  memberPersonIds: string[];
}

export interface GraphNode {
  id: string;
  label: string;
  labelEn: string;
  nodeType: EntityType;
  entitySubtype?: string;
  domain: string;
  domains?: string[];
  shortBioFa?: string;
  website?: string | null;
  verificationStatus: string;
  communities?: string[];
  organizations?: { id: string; name: string; role: string; isCurrent: boolean }[];
  isPersonal?: boolean;
  x: number;
  y: number;
  degree: number;
  memberCount?: number;
}

export interface UserUniverseList {
  id: string;
  name: string;
  domain: DomainSlug | 'general';
  isPublic: boolean;
  items: {
    personId: string;
    rankOrder: number;
    personalTags: string[];
  }[];
}

export interface CollectionItem {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  description: string;
  coverImage: string;
  isPublic: boolean;
  tags: string[];
  personIds: string[];
  topicIds: string[];
  followerCount: number;
  isFollowed?: boolean;
  clonedFromId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserAlert {
  id: string;
  label: string;
  targetType: 'topic' | 'person' | 'organization';
  targetId: string;
  keyword?: string;
  isPaused: boolean;
  createdAt: string;
}

export interface BriefingReport {
  id: string;
  frequency: 'daily' | 'weekly';
  generatedAt: string;
  headlineFa: string;
  importantArticles: ContentItem[];
  importantInterviews: ContentItem[];
  importantTweets: ContentItem[];
  topicDevelopments: { topicNameFa: string; summaryFa: string }[];
}

export interface SourceConfig {
  id: string;
  name: string;
  sourceType: 'rss' | 'youtube' | 'x_api' | 'website' | 'newsletter';
  url: string;
  personId: string | null;
  status: 'active' | 'paused' | 'error';
  pollIntervalHours: number;
  activationWatermarkDate: string;
  lastPolledAt: string | null;
  nextPollAt: string | null;
  discoveredCount: number;
  successRate: number;
  lastError: string | null;
}

export interface RankingConfig {
  id: string;
  domain: DomainSlug | 'all';
  topicRelevanceWeight: number;
  personalPriorityWeight: number;
  editorialPriorityWeight: number;
  contentQualityWeight: number;
  recencyWeight: number;
  interestMatchWeight: number;
}

export interface AiConfig {
  provider: string;
  model: string;
  promptVersion: string;
  outputLanguage: string;
  maxSummarySentences: number;
  autoPublishConfidenceThreshold: number;
  reviewConfidenceThreshold: number;
  systemPromptTemplate: string;
}

export interface ModerationItem {
  id: string;
  itemType: 'new_kol' | 'relationship_proposal' | 'content_review' | 'correction';
  title: string;
  payload: Record<string, unknown>;
  submittedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

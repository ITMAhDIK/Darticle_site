export type DomainSlug = 'ai' | 'finance' | 'startups' | 'technology' | 'macro' | 'venture';

export type UnifiedEntityType =
  | 'person'
  | 'company'
  | 'research_lab'
  | 'investment_firm'
  | 'fund'
  | 'institution'
  | 'organization';

export type EntityType =
  | 'person'
  | 'company'
  | 'research_lab'
  | 'investment_firm'
  | 'organization'
  | 'fund'
  | 'community';

export type CompanyOutcome =
  | 'still_operating'
  | 'acquired'
  | 'merged'
  | 'publicly_listed'
  | 'shut_down'
  | 'bankrupt'
  | 'rebranded'
  | 'unknown';

export type InvestmentCategory = 'direct' | 'fund_investment' | 'affiliated_firm' | 'angel' | 'unknown';

export type VerificationStatus = 'verified' | 'unverified' | 'rejected';

export type ContentType = 'article' | 'interview' | 'podcast' | 'tweet' | 'thread';

export type AttributionRole =
  | 'author'
  | 'co_author'
  | 'interview_guest'
  | 'interview_host'
  | 'publisher'
  | 'mentioned';

export type RelationshipStatus = 'confirmed' | 'rumored' | 'historical' | 'user_added';

export type TopicStance = 'support' | 'oppose' | 'nuanced';

export interface EntitySourceLink {
  url: string;
  sourceType: 'website' | 'x' | 'youtube' | 'linkedin' | 'github' | 'substack' | 'wikipedia' | 'other';
  label?: string;
}

export interface ProvenanceRecord {
  value: number;
  displayValue: string;
  sourceName: string;
  sourceUrl: string | null;
  retrievedDate: string;
  effectiveDate: string;
  currency: string;
  confidence: 'high' | 'medium' | 'low';
  verificationStatus: VerificationStatus;
}

export interface InvestmentProfile {
  philosophyFa: string;
  preferredAssets: string[];
  horizon: string;
  notableExits: string[];
  isInvestor: boolean;
  analysisType: 'public_disclosure' | 'ai_synthesis';
}

export interface EducationRecord {
  institution: string;
  institutionFa?: string;
  degree?: string;
  field?: string;
  year?: number | null;
}

export interface BeliefTimelineEntry {
  id: string;
  topicId: string;
  topicNameFa: string;
  date: string;
  stance: TopicStance | string;
  summaryFa: string;
  sourceTitle: string;
  sourceUrl: string;
  isDirectQuote: boolean;
}

export interface Person {
  id: string;
  slug: string;
  entityType: UnifiedEntityType;
  name: string;
  nameFa: string;
  aliases: string[];
  title: string;
  titleFa: string;
  shortBioFa: string;
  lifeStoryFa?: string | null;
  careerSummaryFa?: string | null;
  education?: EducationRecord[];
  domains: string[];
  roles: string[];
  strategies: string[];
  communities: string[];
  organizations: Array<{
    id: string;
    name: string;
    nameFa?: string;
    role: string;
    startDate?: string | null;
    endDate?: string | null;
    isCurrent: boolean;
  }>;
  birthDate: string | null;
  age: number | null;
  nationality: string | null;
  netWorthUsdBillions: number | null;
  netWorthProvenance: ProvenanceRecord | null;
  careerStartYear: number | null;
  investmentExperienceYears: number | null;
  officialWebsite: string | null;
  socialAccounts: {
    x?: string;
    youtube?: string;
    linkedin?: string;
    substack?: string;
    github?: string;
  };
  xNumericId?: string | null;
  imageUrl: string | null;
  imageProvenance: {
    sourceUrl: string | null;
    license: string | null;
    attribution: string | null;
  } | null;
  foundedDate?: string | null;
  headquarters?: string | null;
  founders?: Array<{ id?: string; name: string; nameFa?: string }>;
  products?: string[];
  fundingHistory?: Array<{ round: string; date?: string; amountDisplay?: string; leadInvestors?: string[]; sourceUrl?: string }>;
  acquisitions?: Array<{ target: string; year?: string; notesFa?: string }>;
  researchAreas?: string[];
  majorModels?: string[];
  orgStatus?: string | null;
  sourceLinks: EntitySourceLink[];
  verificationStatus: VerificationStatus;
  editorialRanks: Partial<Record<DomainSlug, number>>;
  isFollowed?: boolean;
  followerCount?: number;
  investmentProfile: InvestmentProfile | null;
  beliefsTimeline: BeliefTimelineEntry[];
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  nameFa: string;
  orgType: string;
  domain: DomainSlug | string;
  descriptionFa: string;
  website?: string | null;
}

export interface Community {
  id: string;
  name: string;
  nameFa: string;
  descriptionFa: string;
  domain: string;
  memberPersonIds: string[];
}

export interface CareerEventRecord {
  id: string;
  entityId: string;
  organizationId: string | null;
  organizationName: string;
  organizationNameFa: string;
  roleTitle: string;
  roleTitleFa: string;
  relationshipRole: 'founder' | 'co_founder' | 'ceo' | 'executive' | 'board' | 'investor' | 'advisor' | 'researcher';
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  companyOutcome: CompanyOutcome;
  outcomeNoteFa: string | null;
  summaryFa: string | null;
  sourceUrl: string | null;
  sortOrder: number;
}

export interface InvestmentRecord {
  id: string;
  investorEntityId: string;
  targetEntityId: string | null;
  targetName: string;
  targetNameFa: string;
  investmentDate: string;
  investmentType: InvestmentCategory;
  vehicleName: string | null;
  roundOrStage: string | null;
  amountDisplay: string | null;
  status: 'active' | 'exited' | 'ipo' | 'acquired' | 'shut_down' | 'unknown';
  sourceName: string | null;
  sourceUrl: string | null;
  notesFa: string | null;
  verificationStatus?: 'verified' | 'unverified' | 'disputed';
}

export interface Topic {
  id: string;
  slug: string;
  nameEn: string;
  nameFa: string;
  parentId: string | null;
  domain: DomainSlug | string;
  descriptionFa: string;
  relatedTopicIds: string[];
  contentCount?: number;
  kolCount?: number;
  isFollowed?: boolean;
}

export interface TopicPosition {
  id: string;
  topicId: string;
  personId: string;
  personName?: string;
  personNameFa?: string;
  stance: TopicStance;
  summaryFa: string;
  evidenceQuote: string;
  sourceTitle: string;
  sourceUrl: string;
  publishedAt: string;
  isDirectStatement: boolean;
  confidence: number;
}

export interface TerminologyEntry {
  termEn: string;
  termFa: string;
  explanationFa: string;
}

export interface ConfidenceDimensions {
  sourceReliability: number;
  authorIdentity: number;
  attributionAccuracy: number;
  extractionQuality: number;
  summaryFidelity: number;
  topicClassification: number;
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
  terminology: TerminologyEntry[];
  timestamps?: Array<{ timeLabel: string; topicFa: string }>;
  publishedAt: string;
  ingestedAt: string;
  authorId: string;
  authorName: string;
  authorNameFa: string;
  authorEntityType?: UnifiedEntityType;
  authorImageUrl?: string | null;
  authorVerificationStatus: VerificationStatus;
  authorFollowed?: boolean;
  attributionRole: AttributionRole;
  domains: DomainSlug[];
  topicIds: string[];
  topicNamesFa: string[];
  organizationIds: string[];
  likeCount: number;
  userLiked?: boolean;
  userSaved?: boolean;
  feedSource?: 'following' | 'recommended';
  relevanceScore?: number;
  relevanceReasons?: string[];
  confidenceScore: number;
  confidenceDimensions: ConfidenceDimensions;
  limitedMetadataOnly: boolean;
  publicationStatus: 'published' | 'review' | 'rejected';
  modelVersion: string;
  promptVersion: string;
}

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
  otherNameFa?: string;
}

export interface GraphNode {
  id: string;
  label: string;
  labelEn: string;
  nodeType: EntityType;
  entitySubtype?: string;
  domain: string;
  domains?: string[];
  verificationStatus: VerificationStatus;
  shortBioFa?: string;
  website?: string | null;
  imageUrl?: string | null;
  xHandle?: string | null;
  isPersonal?: boolean;
  memberCount?: number;
  organizations?: Array<{
    id: string;
    name: string;
    role: string;
    isCurrent: boolean;
  }>;
  communities?: string[];
  x: number;
  y: number;
  degree: number;
}

export interface PersonalNetworkRecord {
  id: string;
  userId: string;
  name: string;
  descriptionFa: string;
  isPublic: false;
  addedNodes: Array<{ id: string; label: string; nodeType: EntityType; unverified?: boolean }>;
  addedEdges: RelationshipEdge[];
  removedEdgeIds: string[];
  nodePositions: Record<string, { x: number; y: number }>;
  createdAt: string;
  updatedAt: string;
}

export interface EntityChangeProposal {
  id: string;
  entityId: string;
  entityName: string;
  entityNameFa: string;
  proposedByUserId: string;
  proposedByDisplayName?: string;
  status: 'pending' | 'approved' | 'rejected' | 'clarification_requested';
  currentSnapshot: Record<string, unknown>;
  proposedChanges: Record<string, unknown>;
  sourceUrls: string[];
  rationaleFa: string;
  adminNoteFa: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface CustomTaxonomyItem {
  id: string;
  kind: 'domain' | 'topic';
  nameFa: string;
  nameEn: string;
  slug: string;
  createdAt: string;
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

export interface UserProfile {
  id: string;
  email: string;
  username: string | null;
  displayName: string;
  bioFa?: string | null;
  avatarUrl?: string | null;
  isPublicProfile: boolean;
  role: 'user' | 'admin' | 'super_admin' | 'system';
  interests: string[];
  onboardingCompleted: boolean;
  languagePref: string;
}

export interface ResearchCheckpoint {
  id: string;
  entityId: string;
  category: 'investments' | 'career' | 'relationships' | 'profile_image';
  lastResearchedAt: string;
  sourceCursor: string | null;
  status: 'completed' | 'partial' | 'needs_review';
  recordsAdded: number;
  notes: string | null;
}

export interface UserUniverseList {
  id: string;
  name: string;
  domain: string;
  isPublic: boolean;
  items: Array<{
    personId: string;
    rankOrder: number;
    personalTags: string[];
  }>;
}

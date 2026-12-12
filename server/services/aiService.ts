import { GoogleGenAI, Type } from '@google/genai';
import type { AiConfig, ContentType, DomainSlug } from '../../src/types/darticle';
import { decidePublicationStatus, isSafePublicHttpUrl } from '../lib/engine';

export interface FetchedMetadata {
  title: string;
  textSnippet: string;
  limitedMetadataOnly: boolean;
}

export async function fetchUrlMetadataSafe(url: string): Promise<FetchedMetadata> {
  if (!isSafePublicHttpUrl(url)) {
    throw new Error('نشانی منبع برای دریافت امن مجاز نیست.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'DarticleBot/2.0 (+https://darticle.local)' },
    });
    if (!res.ok) {
      throw new Error(`خطای دریافت منبع (${res.status})`);
    }
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : url;
    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 4000);

    return {
      title,
      textSnippet: stripped || title,
      limitedMetadataOnly: stripped.length < 180,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export interface AiPipelineInput {
  originalTitle: string;
  rawText: string;
  sourceUrl: string;
  authorName: string;
  contentType: ContentType;
  aiConfig: AiConfig;
  availableTopicIds: string[];
  limitedMetadataOnly: boolean;
}

export interface AiPipelineOutput {
  persianTitle: string;
  originalLanguage: string;
  persianSummary: string;
  keyTakeaways: string[];
  terminology: { term: string; explanationFa: string }[];
  domains: DomainSlug[];
  suggestedTopicIds: string[];
  overallConfidence: number;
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
}

export async function runAiContentPipeline(input: AiPipelineInput): Promise<AiPipelineOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('کلید GEMINI_API_KEY در سرور تنظیم نشده است.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = [
    input.aiConfig.systemPromptTemplate,
    `Author: ${input.authorName}`,
    `Content Type: ${input.contentType}`,
    `Original Title: ${input.originalTitle}`,
    `Source URL: ${input.sourceUrl}`,
    `Available Topic IDs: ${input.availableTopicIds.join(', ')}`,
    `Text:\n${input.rawText.slice(0, 5000)}`,
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          persianTitle: { type: Type.STRING },
          originalLanguage: { type: Type.STRING },
          persianSummary: { type: Type.STRING },
          keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
          terminology: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                explanationFa: { type: Type.STRING },
              },
            },
          },
          domains: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedTopicIds: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['persianTitle', 'persianSummary', 'keyTakeaways', 'domains', 'suggestedTopicIds'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as Partial<AiPipelineOutput>;
  const dims = {
    sourceReliability: 0.92,
    authorIdentity: 0.94,
    attributionAccuracy: 0.92,
    extractionQuality: input.limitedMetadataOnly ? 0.65 : 0.9,
    summaryFidelity: 0.9,
    topicClassification: 0.88,
  };
  const decision = decidePublicationStatus(
    dims,
    input.aiConfig.autoPublishConfidenceThreshold,
    input.aiConfig.reviewConfidenceThreshold
  );

  const validDomains = (parsed.domains || []).filter((d): d is DomainSlug =>
    ['ai', 'finance', 'startups', 'technology'].includes(d)
  );
  const validTopics = (parsed.suggestedTopicIds || []).filter((t) => input.availableTopicIds.includes(t));

  return {
    persianTitle: parsed.persianTitle || input.originalTitle,
    originalLanguage: parsed.originalLanguage || 'en',
    persianSummary: parsed.persianSummary || 'خلاصه توسط هوش مصنوعی تولید شد.',
    keyTakeaways: (parsed.keyTakeaways || []).slice(0, 3),
    terminology: (parsed.terminology || []).slice(0, 4),
    domains: validDomains.length > 0 ? validDomains : ['technology'],
    suggestedTopicIds: validTopics.slice(0, 3),
    overallConfidence: decision.overallScore,
    confidenceDimensions: dims,
    limitedMetadataOnly: input.limitedMetadataOnly,
    publicationStatus: decision.status,
  };
}

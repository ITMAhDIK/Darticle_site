import { GoogleGenAI, Type } from '@google/genai';
import type { AiConfig, ContentType, DomainSlug } from '../../src/types/darticle';
import { decidePublicationStatus, isSafePublicHttpUrl, validateSummaryFormat } from '../lib/engine';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('کلید Gemini API در محیط سرور پیکربندی نشده است.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AiProcessedContentResult {
  persianTitle: string;
  originalLanguage: string;
  persianSummary: string;
  keyTakeaways: string[];
  terminology: { term: string; explanationFa: string }[];
  domains: DomainSlug[];
  suggestedTopicIds: string[];
  confidenceDimensions: {
    sourceReliability: number;
    authorIdentity: number;
    attributionAccuracy: number;
    extractionQuality: number;
    summaryFidelity: number;
    topicClassification: number;
  };
  overallConfidence: number;
  publicationStatus: 'published' | 'review' | 'rejected';
  limitedMetadataOnly: boolean;
}

export async function runAiContentPipeline(input: {
  originalTitle: string;
  rawText: string;
  sourceUrl: string;
  authorName: string;
  contentType: ContentType;
  aiConfig: AiConfig;
  availableTopicIds: string[];
  limitedMetadataOnly: boolean;
}): Promise<AiProcessedContentResult> {
  const ai = getGeminiClient();
  const prompt = `
${input.aiConfig.systemPromptTemplate}

اطلاعات ورودی منبع:
- عنوان اصلی: ${input.originalTitle}
- نویسنده/مهمان: ${input.authorName}
- نوع محتوا: ${input.contentType}
- نشانی منبع: ${input.sourceUrl}
- متن یا فراداده موجود: ${input.rawText.slice(0, 8000)}
- وضعیت استخراج متن: ${input.limitedMetadataOnly ? 'فقط فراداده محدود در دسترس بود؛ هرگز وانمود نکن متن کامل خوانده شده است.' : 'متن اصلی در دسترس است.'}
- شناسه‌های موضوع مجاز برای برچسب‌گذاری: ${input.availableTopicIds.join(', ')}

قوانین الزامی خروجی:
1. خلاصه فارسی باید دقیقاً بین ۲ تا ۴ جمله کوتاه، دقیق و بدون حاشیه باشد.
2. حداکثر ۳ نکته کلیدی (keyTakeaways) استخراج کن.
3. فقط اصطلاحات تخصصی ضروری را همراه با توضیح کوتاه فارسی بیاور.
4. اسامی خاص (افراد و شرکت‌ها) را در صورت نیاز با حفظ نام اصلی و املای دقیق بنویس.
5. حوزه‌ها فقط از بین ['ai', 'finance', 'startups', 'technology'] انتخاب شوند.
`;

  const response = await ai.models.generateContent({
    model: input.aiConfig.model || 'gemini-4-hydrogen',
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
          extractionQuality: { type: Type.NUMBER },
          summaryFidelity: { type: Type.NUMBER },
          topicClassification: { type: Type.NUMBER },
        },
        required: [
          'persianTitle',
          'originalLanguage',
          'persianSummary',
          'keyTakeaways',
          'domains',
          'suggestedTopicIds',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    persianTitle?: string;
    originalLanguage?: string;
    persianSummary?: string;
    keyTakeaways?: string[];
    terminology?: { term: string; explanationFa: string }[];
    domains?: string[];
    suggestedTopicIds?: string[];
    extractionQuality?: number;
    summaryFidelity?: number;
    topicClassification?: number;
  };

  const summary = parsed.persianSummary?.trim() || 'خلاصه فارسی تولید نشد.';
  const takeaways = (parsed.keyTakeaways ?? []).slice(0, 3);
  const summaryCheck = validateSummaryFormat(summary, takeaways);

  const allowedDomains = new Set<DomainSlug>(['ai', 'finance', 'startups', 'technology']);
  const domains = (parsed.domains ?? []).filter((d): d is DomainSlug => allowedDomains.has(d as DomainSlug));
  if (domains.length === 0) domains.push('technology');

  const validTopics = (parsed.suggestedTopicIds ?? []).filter((t) => input.availableTopicIds.includes(t));

  const confidenceDimensions = {
    sourceReliability: isSafePublicHttpUrl(input.sourceUrl) ? 0.92 : 0.4,
    authorIdentity: 0.9,
    attributionAccuracy: 0.9,
    extractionQuality: input.limitedMetadataOnly
      ? 0.65
      : Math.max(0.5, Math.min(1, parsed.extractionQuality ?? 0.88)),
    summaryFidelity: summaryCheck.valid
      ? Math.max(0.6, Math.min(1, parsed.summaryFidelity ?? 0.88))
      : 0.62,
    topicClassification: Math.max(0.5, Math.min(1, parsed.topicClassification ?? 0.85)),
  };

  const decision = decidePublicationStatus(
    confidenceDimensions,
    input.aiConfig.autoPublishConfidenceThreshold,
    input.aiConfig.reviewConfidenceThreshold
  );

  return {
    persianTitle: parsed.persianTitle?.trim() || input.originalTitle,
    originalLanguage: parsed.originalLanguage?.trim() || 'en',
    persianSummary: summary,
    keyTakeaways: takeaways,
    terminology: (parsed.terminology ?? []).slice(0, 4),
    domains,
    suggestedTopicIds: validTopics,
    confidenceDimensions,
    overallConfidence: decision.overallScore,
    publicationStatus: decision.status,
    limitedMetadataOnly: input.limitedMetadataOnly,
  };
}

export async function fetchUrlMetadataSafe(url: string): Promise<{
  title: string;
  textSnippet: string;
  limitedMetadataOnly: boolean;
}> {
  if (!isSafePublicHttpUrl(url)) {
    throw new Error('نشانی منبع برای دریافت امن از سرور مجاز نیست.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'DarticleBot/1.0 (+https://darticle.app)' },
    });
    if (!resp.ok) {
      throw new Error(`خطای دریافت منبع (${resp.status})`);
    }
    const html = await resp.text();
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : url;
    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      title,
      textSnippet: stripped.slice(0, 6000),
      limitedMetadataOnly: stripped.length < 300,
    };
  } finally {
    clearTimeout(timer);
  }
}

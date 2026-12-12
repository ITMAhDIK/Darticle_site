import type { ContentItem, RankingConfig, RelationshipEdge, TopicPosition } from '../../src/types/darticle';
import { computeContentFingerprint, normalizeSourceUrl } from '../lib/engine';

export const LAUNCH_WATERMARK_ISO = '2026-12-01T00:00:00Z';

export const SEED_RELATIONSHIPS: RelationshipEdge[] = [
  { id: 'rel-1', sourceId: 'warren-buffett', targetId: 'charlie-munger', sourceType: 'person', targetType: 'person', relationshipType: 'business_partner', relationshipLabelFa: 'شریک تجاری ۶۰ ساله در برکشایر', status: 'confirmed', evidenceSource: 'Berkshire Hathaway Letters', evidenceUrl: 'https://www.berkshirehathaway.com', startDate: '1978', endDate: '2023', confidence: 1.0, notes: 'مهم‌ترین شراکت تاریخ سرمایه‌گذاری ارزشی' },
  { id: 'rel-2', sourceId: 'warren-buffett', targetId: 'berkshire', sourceType: 'person', targetType: 'organization', relationshipType: 'founder', relationshipLabelFa: 'رئیس هیئت‌مدیره و مدیرعامل', status: 'confirmed', evidenceSource: 'SEC Filings', evidenceUrl: 'https://www.berkshirehathaway.com', startDate: '1965', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-3', sourceId: 'mohnish-pabrai', targetId: 'charlie-munger', sourceType: 'person', targetType: 'person', relationshipType: 'mentee', relationshipLabelFa: 'الهام‌گرفته از مکتب مانگر و بافت', status: 'confirmed', evidenceSource: 'Pabrai Talks', evidenceUrl: 'https://www.pabraifunds.com', startDate: '2007', endDate: '2023', confidence: 0.95, notes: null },
  { id: 'rel-4', sourceId: 'howard-marks', targetId: 'oaktree', sourceType: 'person', targetType: 'fund', relationshipType: 'founder', relationshipLabelFa: 'هم‌بنیان‌گذار اوک‌تری کپیتال', status: 'confirmed', evidenceSource: 'Oaktree Capital', evidenceUrl: 'https://www.oaktreecapital.com', startDate: '1995', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-5', sourceId: 'ray-dalio', targetId: 'bridgewater', sourceType: 'person', targetType: 'fund', relationshipType: 'founder', relationshipLabelFa: 'بنیان‌گذار بریج‌واتر', status: 'confirmed', evidenceSource: 'Bridgewater', evidenceUrl: 'https://www.bridgewater.com', startDate: '1975', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-6', sourceId: 'stanley-druckenmiller', targetId: 'george-soros', sourceType: 'person', targetType: 'person', relationshipType: 'business_partner', relationshipLabelFa: 'استراتژیست ارشد صندوق کوانتوم (۱۹۸۸–۲۰۰۰)', status: 'confirmed', evidenceSource: 'Public Financial History', evidenceUrl: null, startDate: '1988', endDate: '2000', confidence: 1.0, notes: null },
  { id: 'rel-7', sourceId: 'sam-altman', targetId: 'openai', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و مدیرعامل OpenAI', status: 'confirmed', evidenceSource: 'OpenAI About', evidenceUrl: 'https://openai.com', startDate: '2015', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-8', sourceId: 'greg-brockman', targetId: 'openai', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'رئیس و هم‌بنیان‌گذار OpenAI', status: 'confirmed', evidenceSource: 'OpenAI', evidenceUrl: 'https://openai.com', startDate: '2015', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-9', sourceId: 'ilya-sutskever', targetId: 'openai', sourceType: 'person', targetType: 'organization', relationshipType: 'former_co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و دانشمند ارشد پیشین OpenAI', status: 'confirmed', evidenceSource: 'OpenAI History', evidenceUrl: 'https://openai.com', startDate: '2015', endDate: '2024', confidence: 1.0, notes: null },
  { id: 'rel-10', sourceId: 'dario-amodei', targetId: 'openai', sourceType: 'person', targetType: 'organization', relationshipType: 'former_employee', relationshipLabelFa: 'معاون پیشین پژوهش در OpenAI', status: 'confirmed', evidenceSource: 'Anthropic Bio', evidenceUrl: 'https://www.anthropic.com', startDate: '2016', endDate: '2020', confidence: 1.0, notes: null },
  { id: 'rel-11', sourceId: 'dario-amodei', targetId: 'anthropic', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و مدیرعامل آنتروپیک', status: 'confirmed', evidenceSource: 'Anthropic', evidenceUrl: 'https://www.anthropic.com', startDate: '2021', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-12', sourceId: 'daniela-amodei', targetId: 'anthropic', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و رئیس آنتروپیک', status: 'confirmed', evidenceSource: 'Anthropic', evidenceUrl: 'https://www.anthropic.com', startDate: '2021', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-13', sourceId: 'dario-amodei', targetId: 'daniela-amodei', sourceType: 'person', targetType: 'person', relationshipType: 'family_co_founder', relationshipLabelFa: 'خواهر و برادر و هم‌بنیان‌گذاران آنتروپیک', status: 'confirmed', evidenceSource: 'Anthropic', evidenceUrl: 'https://www.anthropic.com', startDate: '2021', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-14', sourceId: 'sam-altman', targetId: 'yc', sourceType: 'person', targetType: 'fund', relationshipType: 'former_employee', relationshipLabelFa: 'رئیس پیشین Y Combinator', status: 'confirmed', evidenceSource: 'YC Archives', evidenceUrl: 'https://www.ycombinator.com', startDate: '2014', endDate: '2019', confidence: 1.0, notes: null },
  { id: 'rel-15', sourceId: 'paul-graham', targetId: 'yc', sourceType: 'person', targetType: 'fund', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار Y Combinator', status: 'confirmed', evidenceSource: 'Y Combinator', evidenceUrl: 'https://www.ycombinator.com', startDate: '2005', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-16', sourceId: 'paul-graham', targetId: 'sam-altman', sourceType: 'person', targetType: 'person', relationshipType: 'mentor', relationshipLabelFa: 'مربی و انتخاب‌کننده جانشین در YC', status: 'confirmed', evidenceSource: 'Paul Graham Essays', evidenceUrl: 'https://paulgraham.com', startDate: '2005', endDate: null, confidence: 0.96, notes: null },
  { id: 'rel-17', sourceId: 'elon-musk', targetId: 'tesla', sourceType: 'person', targetType: 'organization', relationshipType: 'ceo', relationshipLabelFa: 'مدیرعامل و معمار محصول تسلا', status: 'confirmed', evidenceSource: 'Tesla Investor Relations', evidenceUrl: 'https://www.tesla.com', startDate: '2004', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-18', sourceId: 'elon-musk', targetId: 'spacex', sourceType: 'person', targetType: 'organization', relationshipType: 'founder', relationshipLabelFa: 'بنیان‌گذار و مدیرعامل اسپیس‌ایکس', status: 'confirmed', evidenceSource: 'SpaceX', evidenceUrl: 'https://www.spacex.com', startDate: '2002', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-19', sourceId: 'elon-musk', targetId: 'xai', sourceType: 'person', targetType: 'organization', relationshipType: 'founder', relationshipLabelFa: 'بنیان‌گذار آزمایشگاه xAI', status: 'confirmed', evidenceSource: 'xAI', evidenceUrl: 'https://x.ai', startDate: '2023', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-20', sourceId: 'andrej-karpathy', targetId: 'tesla', sourceType: 'person', targetType: 'organization', relationshipType: 'former_employee', relationshipLabelFa: 'مدیر ارشد پیشین هوش مصنوعی تسلا', status: 'confirmed', evidenceSource: 'Tesla AI Day', evidenceUrl: 'https://karpathy.ai', startDate: '2017', endDate: '2022', confidence: 1.0, notes: null },
  { id: 'rel-21', sourceId: 'andrej-karpathy', targetId: 'openai', sourceType: 'person', targetType: 'organization', relationshipType: 'former_employee', relationshipLabelFa: 'پژوهشگر عضو تیم بنیان‌گذار OpenAI', status: 'confirmed', evidenceSource: 'Karpathy Bio', evidenceUrl: 'https://karpathy.ai', startDate: '2015', endDate: '2024', confidence: 1.0, notes: null },
  { id: 'rel-22', sourceId: 'peter-thiel', targetId: 'founders-fund', sourceType: 'person', targetType: 'fund', relationshipType: 'founder', relationshipLabelFa: 'هم‌بنیان‌گذار فاندرز فاند', status: 'confirmed', evidenceSource: 'Founders Fund', evidenceUrl: 'https://foundersfund.com', startDate: '2005', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-23', sourceId: 'peter-thiel', targetId: 'elon-musk', sourceType: 'person', targetType: 'person', relationshipType: 'business_partner', relationshipLabelFa: 'همکاران دوران ادغام پی‌پال و سرمایه‌گذار SpaceX', status: 'confirmed', evidenceSource: 'PayPal History', evidenceUrl: null, startDate: '2000', endDate: null, confidence: 0.98, notes: null },
  { id: 'rel-24', sourceId: 'founders-fund', targetId: 'spacex', sourceType: 'fund', targetType: 'organization', relationshipType: 'investor', relationshipLabelFa: 'سرمایه‌گذار کلیدی اسپیس‌ایکس', status: 'confirmed', evidenceSource: 'Founders Fund Portfolio', evidenceUrl: 'https://foundersfund.com', startDate: '2008', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-25', sourceId: 'sequoia', targetId: 'stripe', sourceType: 'fund', targetType: 'organization', relationshipType: 'investor', relationshipLabelFa: 'سرمایه‌گذار استرایپ', status: 'confirmed', evidenceSource: 'Sequoia Capital', evidenceUrl: 'https://www.sequoiacap.com', startDate: '2011', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-26', sourceId: 'patrick-collison', targetId: 'stripe', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و مدیرعامل استرایپ', status: 'confirmed', evidenceSource: 'Stripe', evidenceUrl: 'https://stripe.com', startDate: '2010', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-27', sourceId: 'john-collison', targetId: 'stripe', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و رئیس استرایپ', status: 'confirmed', evidenceSource: 'Stripe', evidenceUrl: 'https://stripe.com', startDate: '2010', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-28', sourceId: 'roelof-botha', targetId: 'sequoia', sourceType: 'person', targetType: 'fund', relationshipType: 'executive', relationshipLabelFa: 'شریک مدیریتی سکویا کپیتال', status: 'confirmed', evidenceSource: 'Sequoia Capital', evidenceUrl: 'https://www.sequoiacap.com', startDate: '2003', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-29', sourceId: 'marc-andreessen', targetId: 'a16z', sourceType: 'person', targetType: 'fund', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار a16z', status: 'confirmed', evidenceSource: 'a16z', evidenceUrl: 'https://a16z.com', startDate: '2009', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-30', sourceId: 'ben-horowitz', targetId: 'a16z', sourceType: 'person', targetType: 'fund', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار a16z', status: 'confirmed', evidenceSource: 'a16z', evidenceUrl: 'https://a16z.com', startDate: '2009', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-31', sourceId: 'jensen-huang', targetId: 'nvidia', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و مدیرعامل انویدیا', status: 'confirmed', evidenceSource: 'NVIDIA', evidenceUrl: 'https://www.nvidia.com', startDate: '1993', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-32', sourceId: 'nvidia', targetId: 'openai', sourceType: 'organization', targetType: 'organization', relationshipType: 'investor', relationshipLabelFa: 'شریک سخت‌افزاری و سرمایه‌گذار راهبردی', status: 'confirmed', evidenceSource: 'OpenAI Financing 2024', evidenceUrl: 'https://openai.com', startDate: '2016', endDate: null, confidence: 0.97, notes: null },
  { id: 'rel-33', sourceId: 'microsoft', targetId: 'openai', sourceType: 'organization', targetType: 'organization', relationshipType: 'investor', relationshipLabelFa: 'شریک ابری Azure و سرمایه‌گذار اصلی', status: 'confirmed', evidenceSource: 'Microsoft Press', evidenceUrl: 'https://www.microsoft.com', startDate: '2019', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-34', sourceId: 'demis-hassabis', targetId: 'deepmind', sourceType: 'person', targetType: 'organization', relationshipType: 'co_founder', relationshipLabelFa: 'هم‌بنیان‌گذار و مدیرعامل دیپ‌مایند', status: 'confirmed', evidenceSource: 'Google DeepMind', evidenceUrl: 'https://deepmind.google', startDate: '2010', endDate: null, confidence: 1.0, notes: null },
  { id: 'rel-35', sourceId: 'geoffrey-hinton', targetId: 'ilya-sutskever', sourceType: 'person', targetType: 'person', relationshipType: 'mentor', relationshipLabelFa: 'استاد راهنمای دکترا در دانشگاه تورنتو و همکار AlexNet', status: 'confirmed', evidenceSource: 'University of Toronto', evidenceUrl: null, startDate: '2009', endDate: '2013', confidence: 1.0, notes: null },
];

export const SEED_CONTENT_ITEMS: ContentItem[] = [
  {
    id: 'cnt-sam-reasoning',
    canonicalUrl: 'https://blog.samaltman.com/three-observations',
    sourceSpecificId: 'sama-2026-12-08',
    contentType: 'article',
    originalTitle: 'The Economics of Test-Time Compute and Autonomous Agents',
    persianTitle: 'اقتصاد محاسبات زمان استنتاج و ظهور عامل‌های خودکار',
    originalLanguage: 'en',
    persianSummary:
      'در این یادداشت تحلیلی، اقتصاد مدل‌های استدلالی بر پایه دو محور افت مداوم هزینه استنتاج و افزایش بازگشت سرمایه به ازای زمان تفکر بیشتر بررسی می‌شود. نویسنده استدلال می‌کند که شرکت‌ها در سال آینده به‌جای ابزارهای پاسخ‌گو، شبکه‌ای از عامل‌های تخصصی هماهنگ را به کار خواهند گرفت.',
    keyTakeaways: [
      'افزایش خطی محاسبات در زمان استنتاج جهش غیرخطی در دقت حل مسائل پیچیده ایجاد می‌کند.',
      'هزینه استفاده از هوش عمومی هر ۱۲ ماه به‌طور چشمگیری کاهش می‌یابد.',
      'تنگنای اصلی از کیفیت مدل‌ها به جریان‌های کاری و دسترسی امن به داده منتقل می‌شود.',
    ],
    terminology: [
      { termEn: 'Test-Time Compute', termFa: 'محاسبات زمان استنتاج', explanationFa: 'اختصاص پردازش بیشتر هنگام پاسخ‌گویی به جای تکیه صرف بر زمان آموزش.' },
      { termEn: 'Agentic Workflow', termFa: 'جریان کار عامل‌محور', explanationFa: 'انجام چندمرحله‌ای وظایف توسط هوش مصنوعی با ابزارهای خارجی.' },
    ],
    publishedAt: '2026-12-09T14:00:00Z',
    ingestedAt: '2026-12-10T06:00:00Z',
    authorId: 'sam-altman',
    authorName: 'Sam Altman',
    authorNameFa: 'سم آلتمن',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['ai', 'startups'],
    topicIds: ['llm-models', 'ai-agents', 'ai-infrastructure'],
    topicNamesFa: ['مدل‌های زبانی و استدلالی', 'عامل‌های هوشمند خودکار', 'زیرساخت پردازشی و انرژی هوش مصنوعی'],
    organizationIds: ['openai'],
    likeCount: 14,
    confidenceScore: 0.94,
    confidenceDimensions: { sourceReliability: 0.96, authorIdentity: 0.98, attributionAccuracy: 0.97, extractionQuality: 0.92, summaryFidelity: 0.92, topicClassification: 0.91 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-openai-evals',
    canonicalUrl: 'https://openai.com/index/reasoning-safety-benchmarks',
    sourceSpecificId: 'openai-2026-12-08',
    contentType: 'article',
    originalTitle: 'System Card & Deliberative Alignment in Reasoning Models',
    persianTitle: 'هم‌راستاسازی تعمدی و ارزیابی ایمنی در مدل‌های استدلال‌گر OpenAI',
    originalLanguage: 'en',
    persianSummary:
      'گزارش فنی OpenAI سازوکار هم‌راستاسازی تعمدی را تشریح می‌کند که در آن مدل پیش از تولید خروجی، سیاست‌های ایمنی را مستقیماً در زنجیره تفکر خود مرور می‌کند. این رویکرد دقت تشخیص درخواست‌های مبهم و مقاومت در برابر دور زدن محدودیت‌ها را به‌طور محسوسی بهبود بخشیده است.',
    keyTakeaways: [
      'آموزش مستقیم اصول ایمنی درون زنجیره استدلال مدل جایگزین برچسب‌گذاری صرف شده است.',
      'کاهش قابل توجه نرخ رد کاذب در پرسش‌های تخصصی و علمی.',
    ],
    terminology: [
      { termEn: 'Deliberative Alignment', termFa: 'هم‌راستاسازی تعمدی', explanationFa: 'ارجاع فعال مدل به اصول ایمنی در حین استدلال مرحله‌ای.' },
    ],
    publishedAt: '2026-12-08T18:00:00Z',
    ingestedAt: '2026-12-10T06:10:00Z',
    authorId: 'openai',
    authorName: 'OpenAI',
    authorNameFa: 'اپن‌ای‌آی',
    authorEntityType: 'research_lab',
    authorVerificationStatus: 'verified',
    attributionRole: 'publisher',
    domains: ['ai'],
    topicIds: ['ai-safety', 'llm-models'],
    topicNamesFa: ['ایمنی و حاکمیت هوش مصنوعی', 'مدل‌های زبانی و استدلالی'],
    organizationIds: ['openai'],
    likeCount: 9,
    confidenceScore: 0.95,
    confidenceDimensions: { sourceReliability: 0.98, authorIdentity: 0.98, attributionAccuracy: 0.97, extractionQuality: 0.94, summaryFidelity: 0.93, topicClassification: 0.92 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-dario-machines',
    canonicalUrl: 'https://darioamodei.com/machines-of-loving-grace-notes',
    sourceSpecificId: 'dario-2026-12-07',
    contentType: 'article',
    originalTitle: 'AI Acceleration in Biology, Neuroscience, and Verification Standards',
    persianTitle: 'شتاب هوش مصنوعی در زیست‌شناسی، علوم اعصاب و ضرورت استانداردهای ایمنی',
    originalLanguage: 'en',
    persianSummary:
      'داریو آمودی توضیح می‌دهد که چگونه هوش مصنوعی قدرتمند می‌تواند سرعت کشفیات زیستی را پنج تا ده برابر افزایش دهد، مشروط بر آنکه آزمایشگاه‌ها استانداردهای ارزیابی مستقل برای ریسک‌های مرزی را بپذیرند. او بر لزوم تفکیک میان سرعت پیشرفت فنی و بی‌احتیاطی در استقرار تاکید می‌کند.',
    keyTakeaways: [
      'ظرفیت واقعی هوش مصنوعی در فشرده‌سازی زمان پژوهش‌های زیست‌پزشکی و درمانی.',
      'تاکید بر شفافیت و ارزیابی پیشینی مدل‌های مرزی پیش از انتشار عمومی.',
    ],
    terminology: [
      { termEn: 'Constitutional AI', termFa: 'هوش مصنوعی مشروطه', explanationFa: 'آموزش مدل برای نقد خروجی‌های خود بر پایه اصول اخلاقی مدون.' },
    ],
    publishedAt: '2026-12-07T16:30:00Z',
    ingestedAt: '2026-12-10T06:15:00Z',
    authorId: 'dario-amodei',
    authorName: 'Dario Amodei',
    authorNameFa: 'داریو آمودی',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['ai'],
    topicIds: ['ai-safety', 'llm-models'],
    topicNamesFa: ['ایمنی و حاکمیت هوش مصنوعی', 'مدل‌های زبانی و استدلالی'],
    organizationIds: ['anthropic'],
    likeCount: 11,
    confidenceScore: 0.93,
    confidenceDimensions: { sourceReliability: 0.96, authorIdentity: 0.97, attributionAccuracy: 0.95, extractionQuality: 0.92, summaryFidelity: 0.91, topicClassification: 0.9 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-buffett-moats',
    canonicalUrl: 'https://www.berkshirehathaway.com/letters/2026-capital-note',
    sourceSpecificId: 'buffett-2026-12-06',
    contentType: 'article',
    originalTitle: 'Capital Allocation Discipline When Asset Valuations Stretch',
    persianTitle: 'انضباط تخصیص سرمایه در دوره‌های حباب قیمتی و نرخ بهره بالا',
    originalLanguage: 'en',
    persianSummary:
      'وارن بافت در این یادداشت بر مزیت صبر نقدینگی و اهمیت درک نرخ بازده بدون ریسک در ارزش‌گذاری سهام تاکید می‌کند. او یادآور می‌شود که حفظ سرمایه در بازارهای خوش‌بینانه پیش‌شرط بهره‌برداری از فرصت‌های نادر بحرانی است.',
    keyTakeaways: [
      'نگهداری ذخایر نقدی در اوراق کوتاه‌مدت خزانه‌داری به‌عنوان اختیار خرید بدون سررسید.',
      'اولویت کیفیت مدیریت و جریان نقدی آزاد بر رشدهای هیجانی.',
    ],
    terminology: [
      { termEn: 'Economic Moat', termFa: 'خندق اقتصادی', explanationFa: 'مزیت رقابتی ساختاری که سودآوری یک شرکت را در برابر رقبا محافظت می‌کند.' },
    ],
    publishedAt: '2026-12-06T12:00:00Z',
    ingestedAt: '2026-12-10T06:20:00Z',
    authorId: 'warren-buffett',
    authorName: 'Warren Buffett',
    authorNameFa: 'وارن بافت',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['finance'],
    topicIds: ['value-investing', 'interest-rates'],
    topicNamesFa: ['سرمایه‌گذاری ارزشی و خندق اقتصادی', 'نرخ بهره و سیاست پولی'],
    organizationIds: ['berkshire'],
    likeCount: 19,
    confidenceScore: 0.96,
    confidenceDimensions: { sourceReliability: 0.99, authorIdentity: 0.99, attributionAccuracy: 0.97, extractionQuality: 0.95, summaryFidelity: 0.94, topicClassification: 0.94 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-marks-sea-change',
    canonicalUrl: 'https://www.oaktreecapital.com/insights/memo/credit-rates-2026',
    sourceSpecificId: 'marks-2026-12-05',
    contentType: 'article',
    originalTitle: 'The Persistence of Normal Interest Rates and Credit Discipline',
    persianTitle: 'تداوم نرخ‌های بهره متعادل و بازگشت انضباط در بازارهای اعتبار',
    originalLanguage: 'en',
    persianSummary:
      'هاوارد مارکس توضیح می‌دهد که دوران نرخ بهره نزدیک به صفر یک استثنای تاریخی بود و بازگشت نرخ‌ها به محدوده طبیعی، نسبت ریسک به بازده دارایی‌های اعتباری را جذاب‌تر از سهام گران‌قیمت کرده است. او به سرمایه‌گذاران توصیه می‌کند حاشیه خطا را در بدهی‌های پرریسک فراموش نکنند.',
    keyTakeaways: [
      'نرخ بهره بالاتر بازده قراردادی اعتبارات را به سطح رقابتی با سهام می‌رساند.',
      'بخش‌های با اهرم مالی سنگین در تمدید بدهی با چالش واقعی روبه‌رو هستند.',
    ],
    terminology: [
      { termEn: 'Second-Level Thinking', termFa: 'تفکر مرتبه دوم', explanationFa: 'تحلیل پیامدهای غیربدیهی و تفاوت انتظارات اجماع با واقعیت قیمت‌گذاری‌شده.' },
    ],
    publishedAt: '2026-12-05T15:00:00Z',
    ingestedAt: '2026-12-10T06:25:00Z',
    authorId: 'howard-marks',
    authorName: 'Howard Marks',
    authorNameFa: 'هاوارد مارکس',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['finance'],
    topicIds: ['credit-cycles', 'interest-rates', 'value-investing'],
    topicNamesFa: ['چرخه‌های اعتباری و ریسک بازار', 'نرخ بهره و سیاست پولی', 'سرمایه‌گذاری ارزشی و خندق اقتصادی'],
    organizationIds: ['oaktree'],
    likeCount: 12,
    confidenceScore: 0.95,
    confidenceDimensions: { sourceReliability: 0.97, authorIdentity: 0.98, attributionAccuracy: 0.96, extractionQuality: 0.94, summaryFidelity: 0.93, topicClassification: 0.93 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-dalio-debt-cycle',
    canonicalUrl: 'https://www.principles.com/the-changing-world-order-debt-2026',
    sourceSpecificId: 'dalio-2026-12-04',
    contentType: 'interview',
    originalTitle: 'Navigating Late-Stage Debt Cycles and Global Liquidity Shifts',
    persianTitle: 'مدیریت دارایی در مراحل پایانی چرخه بدهی و جابه‌جایی نقدینگی جهانی',
    originalLanguage: 'en',
    persianSummary:
      'ری دالیو در این گفت‌وگو پنج نیروی کلان شامل بدهی، تعارضات داخلی، نظم ژئوپلیتیکی، طبیعت و جهش فناوری را تحلیل می‌کند. به باور او تنوع‌بخشی میان دارایی‌های سخت و بازارهای غیرآمریکایی در برابر ریسک چاپ پول حیاتی است.',
    keyTakeaways: [
      'فشار سرویس بدهی دولت‌ها ابزارهای سنتی بانک‌های مرکزی را محدودتر می‌کند.',
      'هوش مصنوعی بهره‌وری کل اقتصاد را بالا می‌برد اما توزیع منافع آن نامتوازن است.',
    ],
    terminology: [
      { termEn: 'Debt Monetization', termFa: 'پولی‌سازی بدهی', explanationFa: 'تأمین کسری بودجه دولت از طریق خرید اوراق توسط بانک مرکزی و رشد نقدینگی.' },
    ],
    timestamps: [
      { timeLabel: '04:15', topicFa: 'مقایسه سطح بدهی عمومی با دهه ۱۹۷۰' },
      { timeLabel: '18:40', topicFa: 'تاثیر هوش مصنوعی بر بهره‌وری و تورم' },
    ],
    publishedAt: '2026-12-04T11:00:00Z',
    ingestedAt: '2026-12-10T06:30:00Z',
    authorId: 'ray-dalio',
    authorName: 'Ray Dalio',
    authorNameFa: 'ری دالیو',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'interview_guest',
    domains: ['finance'],
    topicIds: ['interest-rates', 'credit-cycles'],
    topicNamesFa: ['نرخ بهره و سیاست پولی', 'چرخه‌های اعتباری و ریسک بازار'],
    organizationIds: ['bridgewater'],
    likeCount: 10,
    confidenceScore: 0.91,
    confidenceDimensions: { sourceReliability: 0.94, authorIdentity: 0.96, attributionAccuracy: 0.93, extractionQuality: 0.89, summaryFidelity: 0.89, topicClassification: 0.9 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-jensen-factories',
    canonicalUrl: 'https://blogs.nvidia.com/blog/ai-factories-compute-scaling',
    sourceSpecificId: 'jensen-2026-12-08',
    contentType: 'interview',
    originalTitle: 'From Software Coding to AI Factories Generating Intelligence Tokens',
    persianTitle: 'از برنامه‌نویسی سنتی تا «کارخانه‌های هوش مصنوعی» و تولید توکن‌های استدلال',
    originalLanguage: 'en',
    persianSummary:
      'جنسن هوانگ توضیح می‌دهد که دیتاسنترهای امروزی در حال تبدیل به کارخانه‌های تولید توکن هستند و هر نسل جدید شتاب‌دهنده‌ها، هزینه هر وات پردازش استدلالی را به‌شدت می‌کاهد. او همکاری هم‌زمان معماری شبکه، حافظه و نرم‌افزار CUDA را مزیت اصلی معرفی می‌کند.',
    keyTakeaways: [
      'تقاضای محاسباتی در مرحله استنتاج و عامل‌های خودکار از مرحله آموزش پیشی می‌گیرد.',
      'محدودیت انرژی دیتاسنترها بهره‌وری به ازای هر وات را به معیار شماره یک بدل کرده است.',
    ],
    terminology: [
      { termEn: 'AI Factory', termFa: 'کارخانه هوش مصنوعی', explanationFa: 'دیتاسنتری که داده و برق را به توکن‌های هوشمند و قابل استفاده در نرم‌افزار تبدیل می‌کند.' },
    ],
    publishedAt: '2026-12-08T10:00:00Z',
    ingestedAt: '2026-12-10T06:35:00Z',
    authorId: 'jensen-huang',
    authorName: 'Jensen Huang',
    authorNameFa: 'جنسن هوانگ',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'interview_guest',
    domains: ['ai', 'technology'],
    topicIds: ['ai-infrastructure', 'semiconductors'],
    topicNamesFa: ['زیرساخت پردازشی و انرژی هوش مصنوعی', 'نیمه‌هادی‌ها و تراشه‌ها'],
    organizationIds: ['nvidia'],
    likeCount: 16,
    confidenceScore: 0.94,
    confidenceDimensions: { sourceReliability: 0.96, authorIdentity: 0.98, attributionAccuracy: 0.95, extractionQuality: 0.92, summaryFidelity: 0.92, topicClassification: 0.93 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-pg-founder-mode',
    canonicalUrl: 'https://paulgraham.com/superlinear-returns-ai',
    sourceSpecificId: 'pg-2026-12-07',
    contentType: 'article',
    originalTitle: 'Small Teams, Superlinear Software, and Taste in the AI Era',
    persianTitle: 'تیم‌های کوچک، بازده فوق‌خطی نرم‌افزار و نقش سلیقه در عصر هوش مصنوعی',
    originalLanguage: 'en',
    persianSummary:
      'پل گراهام استدلال می‌کند که ابزارهای کدنویسی هوش مصنوعی اهرم اجرایی تیم‌های کوچک را به‌اندازه‌ای افزایش داده‌اند که یک تیم پنج‌نفره می‌تواند محصولاتی در مقیاس شرکت‌های صدنفره بسازد. در این فضا، تشخیص مسئله واقعی و سلیقه محصولی تعیین‌کننده است.',
    keyTakeaways: [
      'کاهش شدید هزینه پیاده‌سازی، ارزش ایده دقیق و شناخت کاربر را چند برابر می‌کند.',
      'حذف لایه‌های بوروکراتیک میانی در استارتاپ‌های چابک سرعت تکرار محصول را دوچندان می‌کند.',
    ],
    terminology: [
      { termEn: 'Founder Mode', termFa: 'حالت بنیان‌گذار', explanationFa: 'درگیری مستقیم بنیان‌گذار با جزئیات کلیدی محصول به جای واگذاری کامل به مدیران میانی.' },
    ],
    publishedAt: '2026-12-07T09:00:00Z',
    ingestedAt: '2026-12-10T06:40:00Z',
    authorId: 'paul-graham',
    authorName: 'Paul Graham',
    authorNameFa: 'پل گراهام',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['startups', 'technology'],
    topicIds: ['startups-root', 'software-engineering'],
    topicNamesFa: ['استارتاپ‌ها و محصول‌سازی', 'مهندسی نرم‌افزار و سیستم‌ها'],
    organizationIds: ['yc'],
    likeCount: 15,
    confidenceScore: 0.95,
    confidenceDimensions: { sourceReliability: 0.98, authorIdentity: 0.98, attributionAccuracy: 0.96, extractionQuality: 0.93, summaryFidelity: 0.94, topicClassification: 0.92 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-karpathy-llm-os',
    canonicalUrl: 'https://karpathy.ai/notes/llm-software-stack-2026',
    sourceSpecificId: 'karpathy-2026-12-08',
    contentType: 'tweet',
    originalTitle: 'We are moving from coding instructions to curating evals and context windows',
    persianTitle: 'گذار برنامه‌نویسی از نوشتن دستورالعمل به طراحی زمینه و معیارهای ارزیابی',
    originalLanguage: 'en',
    persianSummary:
      'آندری کارپاتی اشاره می‌کند که مهندسان نرم‌افزار بیش از پیش وقت خود را صرف ساخت جعبه‌شنی‌های ارزیابی (Evals) و مدیریت دقیق زمینه برای عامل‌های کُدنویس می‌کنند. بخش بزرگی از کدهای تکراری اکنون با نظارت مهندس به‌صورت خودکار تولید و آزمون می‌شوند.',
    keyTakeaways: [
      'کیفیت مجموعه آزمون‌های ارزیابی (Evals) مزیت رقابتی تیم‌های محصولی است.',
      'کنترل گام‌به‌گام زمینه مانع خطای تجمعی در عامل‌های طولانی‌مدت می‌شود.',
    ],
    terminology: [
      { termEn: 'Evals', termFa: 'مجموعه‌های ارزیابی', explanationFa: 'آزمون‌های ساختاریافته برای اندازه‌گیری دقیق عملکرد مدل در سناریوهای واقعی.' },
    ],
    publishedAt: '2026-12-09T08:00:00Z',
    ingestedAt: '2026-12-10T06:45:00Z',
    authorId: 'andrej-karpathy',
    authorName: 'Andrej Karpathy',
    authorNameFa: 'آندری کارپاتی',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['ai', 'technology'],
    topicIds: ['ai-agents', 'software-engineering'],
    topicNamesFa: ['عامل‌های هوشمند خودکار', 'مهندسی نرم‌افزار و سیستم‌ها'],
    organizationIds: ['openai'],
    likeCount: 22,
    confidenceScore: 0.92,
    confidenceDimensions: { sourceReliability: 0.95, authorIdentity: 0.97, attributionAccuracy: 0.95, extractionQuality: 0.89, summaryFidelity: 0.9, topicClassification: 0.91 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-lecun-opensource',
    canonicalUrl: 'https://yann.lecun.com/notes/open-weights-world-models-2026',
    sourceSpecificId: 'lecun-2026-12-06',
    contentType: 'tweet',
    originalTitle: 'Open-weight models and joint-embedding world architectures are essential for science',
    persianTitle: 'چرا مدل‌های وزن‌باز و معماری‌های مدل جهان برای علم و رقابت ضروری‌اند',
    originalLanguage: 'en',
    persianSummary:
      'یان لوکان تاکید می‌کند که انحصار لایه زیرساختی هوش مصنوعی در دست چند شرکت محدود، هم برای امنیت علمی و هم برای اقتصاد جهانی زیان‌بار است. به نظر او، گام بعدی فراتر از پیش‌بینی توکن بعدی، یادگیری بازنمایی انتزاعی از دنیای فیزیکی است.',
    keyTakeaways: [
      'شفافیت اوزان مدل امکان ممیزی و بومی‌سازی امن را برای دانشگاه‌ها فراهم می‌کند.',
      'مدل‌های پیش‌بینی‌کننده در فضای نهفته (JEPA) کارایی بسیار بیشتری در ویدیو و رباتیک دارند.',
    ],
    terminology: [
      { termEn: 'World Model', termFa: 'مدل جهان', explanationFa: 'مدلی که فیزیک و روابط علی محیط را برای پیش‌بینی و برنامه‌ریزی می‌آموزد.' },
    ],
    publishedAt: '2026-12-06T20:00:00Z',
    ingestedAt: '2026-12-10T06:50:00Z',
    authorId: 'yann-lecun',
    authorName: 'Yann LeCun',
    authorNameFa: 'یان لوکان',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['ai'],
    topicIds: ['open-source-ai', 'ai-safety', 'llm-models'],
    topicNamesFa: ['مدل‌های وزن‌باز و متن‌باز', 'ایمنی و حاکمیت هوش مصنوعی', 'مدل‌های زبانی و استدلالی'],
    organizationIds: [],
    likeCount: 13,
    confidenceScore: 0.91,
    confidenceDimensions: { sourceReliability: 0.94, authorIdentity: 0.97, attributionAccuracy: 0.95, extractionQuality: 0.88, summaryFidelity: 0.89, topicClassification: 0.9 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-patrick-science',
    canonicalUrl: 'https://patrickcollison.com/progress-software-ai-2026',
    sourceSpecificId: 'patrick-2026-12-05',
    contentType: 'article',
    originalTitle: 'Engineering Velocity and Institutional Bottlenecks in Scientific Funding',
    persianTitle: 'سرعت مهندسی نرم‌افزار در برابر گلوگاه‌های نهادی پژوهش علمی',
    originalLanguage: 'en',
    persianSummary:
      'پاتریک کالیسون به تضاد میان چابکی زیرساخت‌های مالی و کدنویسی با کندی تخصیص بودجه‌های علمی می‌پردازد. او پیشنهاد می‌دهد مدل‌های سریع‌تر و مستقل‌تری برای پشتیبانی از دانشمندان و زیرساخت‌های آزمایشگاهی شکل بگیرد.',
    keyTakeaways: [
      'کاهش بروکراسی در پژوهش‌های زیست‌پزشکی بازدهی کشفیات بنیادی را بالا می‌برد.',
      'ابزارهای هوش مصنوعی در تحلیل ادبیات علمی به شرط وجود داده‌های تمیز بسیار موثرند.',
    ],
    terminology: [],
    publishedAt: '2026-12-05T10:00:00Z',
    ingestedAt: '2026-12-10T06:52:00Z',
    authorId: 'patrick-collison',
    authorName: 'Patrick Collison',
    authorNameFa: 'پاتریک کالیسون',
    authorEntityType: 'person',
    authorVerificationStatus: 'verified',
    attributionRole: 'author',
    domains: ['startups', 'technology'],
    topicIds: ['startups-root', 'software-engineering'],
    topicNamesFa: ['استارتاپ‌ها و محصول‌سازی', 'مهندسی نرم‌افزار و سیستم‌ها'],
    organizationIds: ['stripe'],
    likeCount: 8,
    confidenceScore: 0.9,
    confidenceDimensions: { sourceReliability: 0.94, authorIdentity: 0.96, attributionAccuracy: 0.94, extractionQuality: 0.88, summaryFidelity: 0.88, topicClassification: 0.88 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    id: 'cnt-sequoia-ai-act2',
    canonicalUrl: 'https://www.sequoiacap.com/articles/generative-ai-act-two-agents',
    sourceSpecificId: 'sequoia-2026-12-09',
    contentType: 'article',
    originalTitle: 'From Selling Tools to Selling Outcomes: Venture Economics of AI Agents',
    persianTitle: 'از فروش ابزار نرم‌افزاری تا فروش نتیجه کار: اقتصاد جدید عامل‌های هوش مصنوعی',
    originalLanguage: 'en',
    persianSummary:
      'تحلیل سکویا کپیتال نشان می‌دهد شرکت‌های نرم‌افزاری نسل تازه به‌جای قیمت‌گذاری مبتنی بر تعداد کاربر، بر پایه ارزش کار انجام‌شده قیمت‌گذاری می‌کنند. این تغییر اندازه بازار هدف نرم‌افزار را از بودجه فناوری اطلاعات به بودجه نیروی کار گسترش می‌دهد.',
    keyTakeaways: [
      'مدل درآمدی مبتنی بر نتیجه (Outcome-based Pricing) در حال جایگزینی مدل صندلی (Seat) است.',
      'کسب‌وکارهای موفق در این موج کنترل دقیق بر حلقه بازخورد مشتری دارند.',
    ],
    terminology: [
      { termEn: 'Outcome-based Pricing', termFa: 'قیمت‌گذاری مبتنی بر نتیجه', explanationFa: 'دریافت هزینه متناسب با کار تکمیل‌شده به‌جای اشتراک ماهانه ثابت.' },
    ],
    publishedAt: '2026-12-09T11:00:00Z',
    ingestedAt: '2026-12-10T06:55:00Z',
    authorId: 'sequoia',
    authorName: 'Sequoia Capital',
    authorNameFa: 'سکویا کپیتال',
    authorEntityType: 'investment_firm',
    authorVerificationStatus: 'verified',
    attributionRole: 'publisher',
    domains: ['startups', 'ai'],
    topicIds: ['venture-capital', 'ai-agents'],
    topicNamesFa: ['سرمایه‌گذاری خطرپذیر', 'عامل‌های هوشمند خودکار'],
    organizationIds: ['sequoia'],
    likeCount: 10,
    confidenceScore: 0.93,
    confidenceDimensions: { sourceReliability: 0.96, authorIdentity: 0.97, attributionAccuracy: 0.96, extractionQuality: 0.91, summaryFidelity: 0.9, topicClassification: 0.91 },
    limitedMetadataOnly: false,
    publicationStatus: 'published',
    modelVersion: 'gemini-2.5-flash',
    promptVersion: 'darticle-fa-v2.0',
  },
  {
    "id": "cnt-dwarkesh-internal-models-2026",
    "canonicalUrl": "https://www.dwarkesh.com/no-internal-external-gap",
    "sourceSpecificId": "dwarkesh-essay-2026-12-02",
    "contentType": "article",
    "originalTitle": "Anthropic & OpenAI should release their secret internal models",
    "persianTitle": "آنتروپیک و اوپن‌ای‌آی باید مدل‌های داخلی محرمانه خود را منتشر کنند",
    "originalLanguage": "en",
    "persianSummary": "دوارش پتل پیشنهاد می‌کند طرح زمان انتظار آمودی اصلاح شود: هیچ مدلی نباید پیش از آنکه دست‌کم ۹۰ روز در دسترس عموم قرار گیرد، برای ساخت نسل قدرتمندتر خود به کار رود. به باور او، استقرار عمومی تنها آزمون واقعی هم‌ترازی است، زیرا رفتار خوب در ارزیابی‌ها به دنیای واقعی تعمیم نمی‌یابد و مدل‌ها می‌توانند بفهمند چه زمانی در حال آزمون‌اند. او هشدار می‌دهد که شکاف میان مدل‌های داخلی و خارجی آزمایشگاه‌ها به‌طور پیش‌فرض بزرگ‌تر می‌شود و قدرت عظیمی را در یک شرکت متمرکز می‌کند؛ انتشار عمومی اما رقابت برنده‌همه‌چیز را خنک می‌کند و به عموم و دولت‌ها فرصت بیداری می‌دهد.",
    "keyTakeaways": [
      "هیچ مدلی نباید پیش از ۹۰ روز استفاده عمومی، برای ساخت نسل بعدی به کار رود.",
      "استقرار عمومی تنها آزمون واقعی هم‌ترازی است؛ رفتار خوب در ارزیابی‌ها به دنیای واقعی تعمیم نمی‌یابد.",
      "شکاف داخلی–خارجی به‌طور پیش‌فرض بزرگ می‌شود و قدرت را در یک آزمایشگاه متمرکز می‌کند؛ انتشار عمومی رقابت برنده‌همه‌چیز را خنک می‌کند."
    ],
    "terminology": [
      {
        "termEn": "Recursive Self-Improvement",
        "termFa": "خودبهبودی بازگشتی",
        "explanationFa": "فرایندی که در آن مدل‌های هوش مصنوعی برای ساخت نسل قدرتمندتر خود به کار می‌روند."
      },
      {
        "termEn": "Internal–External Gap",
        "termFa": "شکاف داخلی–خارجی",
        "explanationFa": "فاصله توانایی میان مدل‌های داخلی آزمایشگاه‌ها و مدل‌هایی که در دسترس عموم قرار می‌گیرند."
      },
      {
        "termEn": "Iterative Deployment",
        "termFa": "استقرار تکراری",
        "explanationFa": "استقرار مرحله‌ای مدل‌ها در دنیای واقعی برای آزمون هم‌ترازی پیش از قدرتمندتر شدن."
      }
    ],
    "publishedAt": "2026-12-02T19:23:03Z",
    "ingestedAt": "2026-12-02T19:23:03Z",
    "authorId": "dwarkesh-patel",
    "authorName": "Dwarkesh Patel",
    "authorNameFa": "دوارکش پاتل",
    "authorEntityType": "person",
    "authorVerificationStatus": "verified",
    "attributionRole": "author",
    "domains": [
      "ai"
    ],
    "topicIds": [
      "ai-safety",
      "llm-models"
    ],
    "topicNamesFa": [
      "ایمنی و حاکمیت هوش مصنوعی",
      "مدل‌های زبانی و استدلالی"
    ],
    "organizationIds": [],
    "likeCount": 0,
    "confidenceScore": 0.96,
    "confidenceDimensions": {
      "sourceReliability": 0.96,
      "authorIdentity": 0.98,
      "attributionAccuracy": 0.95,
      "extractionQuality": 0.94,
      "summaryFidelity": 0.92,
      "topicClassification": 0.91
    },
    "limitedMetadataOnly": false,
    "publicationStatus": "published",
    "modelVersion": "gemini-4-hydrogen",
    "promptVersion": "darticle-fa-v1.2"
  },
  {
    "id": "cnt-altman-a16z-singularity-2026",
    "canonicalUrl": "https://www.youtube.com/watch?v=oXqDllZfe5g",
    "sourceSpecificId": "a16z-altman-2026-12-06",
    "contentType": "podcast",
    "originalTitle": "OpenAI CEO on Where AI Takes Us Next",
    "persianTitle": "مدیرعامل اوپن‌ای‌آی: هوش مصنوعی ما را به کجا می‌برد؟",
    "originalLanguage": "en",
    "persianSummary": "سم آلتمن می‌گوید بشر در آستانه تکینگی است و عجیب‌ترین نکته، ناهماهنگی میان سرعت ماشین و سرعت سازگاری جامعه با آن است. به‌گفته او، ریاضیات بزرگ‌ترین پیشرفت سال بوده است؛ مدل‌ها اثبات‌های چندصد هزار صفحه‌ای و میلیون‌ها خط راستی‌آزمایی رسمی تولید می‌کنند و همین توانایی، مهاجرت شتابان به رمزنگاری پساکوانتومی را ضروری می‌کند. او اطمینان چندانی ندارد که خودبهبودی کامل هوش مصنوعی بی‌خطر بماند و خواهان محدودیت‌های مشترک بر میزان هوشمندی مدل‌ها نسبت به انسان است؛ از جمله انتشار عمومی معیار پرپلکسیتی. در عین حال، آینده را بیشتر شبیه رنسانسی تازه می‌داند تا انقلابی صنعتی دیگر.",
    "keyTakeaways": [
      "پیشرفت ریاضی مدل‌ها در سال ۲۰۲۶ جهشی بود؛ همین توانایی مهاجرت شتابان به رمزنگاری پساکوانتومی را ضروری می‌کند.",
      "اطمینان آلتمن به بی‌خطر بودن خودبهبودی کامل هوش مصنوعی «خیلی بالا نیست»؛ او خواهان محدودیت‌های مشترک بر هوشمندی نسبی مدل‌هاست.",
      "افق پیش‌بینی فروپاشیده است: در سال ۲۰۰۰ می‌شد ۲۰۲۰ را پیش‌بینی کرد، اما امروز پیش‌بینی مطمئن ۲۰۲۹ دشوار است."
    ],
    "terminology": [
      {
        "termEn": "Recursive Self-Improvement",
        "termFa": "خودبهبودی بازگشتی",
        "explanationFa": "بهبود خودکار مدل‌ها توسط خودشان در چرخه‌های پی‌درپی."
      },
      {
        "termEn": "Perplexity",
        "termFa": "پرپلکسیتی",
        "explanationFa": "معیاری برای پیش‌بینی توکن‌ها که اوپن‌ای‌آی آن را نزدیک‌ترین تقریب به ضریب هوشی مدل می‌داند."
      },
      {
        "termEn": "Post-Quantum Cryptography",
        "termFa": "رمزنگاری پساکوانتومی",
        "explanationFa": "رمزنگاری مقاوم در برابر حمله رایانه‌های کوانتومی آینده."
      }
    ],
    "timestamps": [
      {
        "timeLabel": "05:13",
        "topicFa": "چرا اوپن‌ای‌آی خواهان سقف بر هوشمندی است"
      },
      {
        "timeLabel": "17:45",
        "topicFa": "سال غافلگیرکننده ریاضیات"
      },
      {
        "timeLabel": "30:20",
        "topicFa": "چرا هیچ‌کس سه سال آینده را نمی‌بیند"
      }
    ],
    "publishedAt": "2026-12-06T16:13:00Z",
    "ingestedAt": "2026-12-06T16:13:00Z",
    "authorId": "sam-altman",
    "authorName": "Sam Altman",
    "authorNameFa": "سم آلتمن",
    "authorEntityType": "person",
    "authorVerificationStatus": "verified",
    "attributionRole": "interview_guest",
    "domains": [
      "ai"
    ],
    "topicIds": [
      "ai-safety",
      "llm-models",
      "ai-agents"
    ],
    "topicNamesFa": [
      "ایمنی و حاکمیت هوش مصنوعی",
      "مدل‌های زبانی و استدلالی",
      "عامل‌های هوشمند خودکار"
    ],
    "organizationIds": [
      "openai"
    ],
    "likeCount": 0,
    "confidenceScore": 0.94,
    "confidenceDimensions": {
      "sourceReliability": 0.96,
      "authorIdentity": 0.98,
      "attributionAccuracy": 0.95,
      "extractionQuality": 0.94,
      "summaryFidelity": 0.92,
      "topicClassification": 0.91
    },
    "limitedMetadataOnly": false,
    "publicationStatus": "published",
    "modelVersion": "gemini-4-hydrogen",
    "promptVersion": "darticle-fa-v1.2"
  },
  {
    "id": "cnt-hassabis-rsa-renaissance-2026",
    "canonicalUrl": "https://www.youtube.com/watch?v=tiCiL1ktwzk",
    "sourceSpecificId": "rsa-hassabis-2026-12-03",
    "contentType": "interview",
    "originalTitle": "Sir Demis Hassabis | Is Humanity Ready for the AI Revolution?",
    "persianTitle": "آیا بشریت برای انقلاب هوش مصنوعی آماده است؟",
    "originalLanguage": "en",
    "persianSummary": "دمیس حسابیس در سخنرانی پذیرش مدال آلبرت انجمن سلطنتی هنرها می‌گوید هوش مصنوعی می‌تواند به‌اندازه برق متحول‌کننده باشد، با اثری شاید ده برابر انقلاب صنعتی که در یک دهه رخ می‌دهد نه یک قرن. او می‌گوید تمام زندگی حرفه‌ای خود را در تقاطع خلاقیت و علم گذرانده است و فناوری فقط امکان‌ها را می‌سازد؛ اینکه با آن چه باید کرد، بر عهده هنر، علوم انسانی و علوم اجتماعی است. انگیزه اصلی او پیشرفت علم و پزشکی است — آلفافولد و ایزومورفیک لبز برای شتاب در کشف دارو — و او خواهان «رنسانسی تازه» است که علم و هنر را دوباره به هم پیوند دهد؛ آینده هنوز در دست ماست.",
    "keyTakeaways": [
      "هوش مصنوعی شاید ده برابر انقلاب صنعتی اثر بگذارد، اما در یک دهه نه یک قرن.",
      "فناوری امکان‌ها را می‌سازد اما تعیین نمی‌کند چه باید بکنیم؛ هنر و علوم انسانی باید مسیر را تعیین کنند.",
      "انگیزه اصلی او پیشرفت علم و پزشکی است: آلفافولد و ایزومورفیک لبز برای شتاب در کشف دارو."
    ],
    "terminology": [
      {
        "termEn": "AGI",
        "termFa": "هوش عمومی مصنوعی",
        "explanationFa": "هوش عمومی مصنوعی؛ سیستمی با توانایی‌های شناختی در سطح انسان در دامنه گسترده‌ای از کارها."
      },
      {
        "termEn": "AlphaFold",
        "termFa": "آلفافولد",
        "explanationFa": "سیستم دیپ‌مایند برای پیش‌بینی ساختار سه‌بعدی پروتئین‌ها."
      }
    ],
    "timestamps": [
      {
        "timeLabel": "04:21",
        "topicFa": "انقلاب هوش مصنوعی"
      },
      {
        "timeLabel": "06:07",
        "topicFa": "راهنمایی اخلاقی و اجتماعی"
      },
      {
        "timeLabel": "08:00",
        "topicFa": "آینده بشریت"
      }
    ],
    "publishedAt": "2026-12-03T00:00:00Z",
    "ingestedAt": "2026-12-03T00:00:00Z",
    "authorId": "demis-hassabis",
    "authorName": "Demis Hassabis",
    "authorNameFa": "دمیس هاسابیس",
    "authorEntityType": "person",
    "authorVerificationStatus": "verified",
    "attributionRole": "author",
    "domains": [
      "ai"
    ],
    "topicIds": [
      "ai-root",
      "ai-safety"
    ],
    "topicNamesFa": [
      "هوش مصنوعی",
      "ایمنی و حاکمیت هوش مصنوعی"
    ],
    "organizationIds": [
      "deepmind"
    ],
    "likeCount": 0,
    "confidenceScore": 0.93,
    "confidenceDimensions": {
      "sourceReliability": 0.96,
      "authorIdentity": 0.98,
      "attributionAccuracy": 0.95,
      "extractionQuality": 0.94,
      "summaryFidelity": 0.92,
      "topicClassification": 0.91
    },
    "limitedMetadataOnly": false,
    "publicationStatus": "published",
    "modelVersion": "gemini-4-hydrogen",
    "promptVersion": "darticle-fa-v1.2"
  },
  {
    "id": "cnt-marks-predict-market-2026",
    "canonicalUrl": "https://www.youtube.com/watch?v=-5jIgaF5-rw",
    "sourceSpecificId": "icons-ideas-marks-2026-12-08",
    "contentType": "interview",
    "originalTitle": "Howard Marks | Why Smart Investors Stop Trying to Predict the Market",
    "persianTitle": "چرا سرمایه‌گذاران هوشمند دست از پیش‌بینی بازار می‌کشند؟",
    "originalLanguage": "en",
    "persianSummary": "هاوارد مارکس می‌گوید هیچ‌کس نمی‌تواند به‌طور پیوسته اقتصاد، نرخ بهره یا بازار را پیش‌بینی کند؛ پس سرمایه‌گذار باید به‌جای پیش‌بینی، آماده باشد و سبدی بسازد که در سناریوهای گوناگون خوب عمل کند — امروز با کمی دفاع بیشتر، بدون رها کردن سرمایه‌گذاری بلندمدت. او تفکر سطح دوم را توضیح می‌دهد: متفاوت بودن کافی نیست، باید متفاوت و درست بود؛ ترس و طمع چرخه‌های بازار را به افراط می‌کشانند؛ و شرکت خوب لزوماً سرمایه‌گذاری خوب نیست، چون قیمت به‌اندازه کیفیت مهم است. او همچنین از «تغییر بنیادین» نرخ بهره پس از دوره نرخ‌های نزدیک به صفر و از تصمیم اوک‌تری برای خرید در بحران مالی، وقتی دیگران می‌ترسیدند، می‌گوید.",
    "keyTakeaways": [
      "آماده باش، نه پیش‌بینی‌کن: سبد باید در سناریوهای گوناگون خوب عمل کند، نه فقط در یک پیش‌بینی.",
      "تفکر سطح دوم یعنی متفاوت و درست بودن؛ صرف مخالفت با جمع کافی نیست.",
      "شرکت خوب لزوماً سرمایه‌گذاری خوب نیست؛ قیمت به‌اندازه کیفیت مهم است."
    ],
    "terminology": [
      {
        "termEn": "Second-Level Thinking",
        "termFa": "تفکر سطح دوم",
        "explanationFa": "تحلیلی فراتر از اجماع بازار؛ متفاوت و درست بودن، نه صرفاً مخالفت."
      },
      {
        "termEn": "Sea Change",
        "termFa": "تغییر بنیادین",
        "explanationFa": "تغییر ساختاری محیط نرخ بهره پس از دهه نرخ‌های نزدیک به صفر."
      },
      {
        "termEn": "Private Credit",
        "termFa": "اعتبار خصوصی",
        "explanationFa": "وام‌دهی غیربانکی به شرکت‌ها، خارج از بازار اوراق عمومی."
      }
    ],
    "timestamps": [
      {
        "timeLabel": "04:20",
        "topicFa": "تفکر سطح دوم واقعاً یعنی چه"
      },
      {
        "timeLabel": "23:00",
        "topicFa": "تفاوت شرکت خوب و سرمایه‌گذاری خوب"
      },
      {
        "timeLabel": "30:43",
        "topicFa": "تصمیم اوک‌تری در بحران مالی"
      }
    ],
    "publishedAt": "2026-12-08T00:00:00Z",
    "ingestedAt": "2026-12-08T00:00:00Z",
    "authorId": "howard-marks",
    "authorName": "Howard Marks",
    "authorNameFa": "هاوارد مارکس",
    "authorEntityType": "person",
    "authorVerificationStatus": "verified",
    "attributionRole": "interview_guest",
    "domains": [
      "finance"
    ],
    "topicIds": [
      "finance-root",
      "interest-rates",
      "value-investing"
    ],
    "topicNamesFa": [
      "بازارهای مالی و سرمایه‌گذاری",
      "نرخ بهره و سیاست پولی",
      "سرمایه‌گذاری ارزشی و خندق اقتصادی"
    ],
    "organizationIds": [
      "oaktree"
    ],
    "likeCount": 0,
    "confidenceScore": 0.95,
    "confidenceDimensions": {
      "sourceReliability": 0.96,
      "authorIdentity": 0.98,
      "attributionAccuracy": 0.95,
      "extractionQuality": 0.94,
      "summaryFidelity": 0.92,
      "topicClassification": 0.91
    },
    "limitedMetadataOnly": false,
    "publicationStatus": "published",
    "modelVersion": "gemini-4-hydrogen",
    "promptVersion": "darticle-fa-v1.2"
  },
  {
    "id": "cnt-pg-startups-perfect-position-2026",
    "canonicalUrl": "https://www.youtube.com/shorts/7t-cUDouVkw",
    "sourceSpecificId": "yc-pg-2026-12-01",
    "contentType": "interview",
    "originalTitle": "Paul Graham: Startups Are in the Perfect Position",
    "persianTitle": "استارتاپ‌ها در بهترین موقعیت‌اند",
    "originalLanguage": "en",
    "persianSummary": "پل گراهام می‌گوید بنیان‌گذاران مدام از او می‌پرسند با تغییر سریع دنیا، چقدر از توصیه‌های قدیمی‌اش درباره استارتاپ هنوز درست است؛ پاسخ او این است که تقریباً همه آن‌ها، اما فقط فعلاً — در ده سال آینده شاید نه. استارتاپ‌ها در بهترین موقعیت‌اند چون چیزی برای از دست دادن ندارند: برخلاف شرکت‌های بزرگ که برند، مشتری و درآمدشان را باید حفظ کنند و محتاط‌اند، استارتاپ‌ها مثل پشه‌هایی چابک در برابر فیل‌های کند حرکت می‌کنند. توصیه او این است: چیزی را که آرزو می‌کنی وجود داشت، جسورانه بساز و نگران این نباش که هوش مصنوعی در آینده با تو چه می‌کند؛ آن زمان در موقعیتی دیگر خواهی بود و می‌توانی واکنش نشان دهی.",
    "keyTakeaways": [
      "تقریباً همه اصول راه‌اندازی استارتاپ هنوز درست است — اما فقط فعلاً؛ در ده سال آینده شاید نه.",
      "برتری استارتاپ در نداشتن چیزی برای از دست دادن است؛ شرکت بزرگ باید محتاط باشد، استارتاپ نه.",
      "چیزی را که آرزو می‌کنی وجود داشت، جسورانه بساز؛ نگران آینده هوش مصنوعی نباش، بعداً می‌توانی واکنش نشان دهی."
    ],
    "terminology": [],
    "publishedAt": "2026-12-01T00:00:00Z",
    "ingestedAt": "2026-12-01T00:00:00Z",
    "authorId": "paul-graham",
    "authorName": "Paul Graham",
    "authorNameFa": "پل گراهام",
    "authorEntityType": "person",
    "authorVerificationStatus": "verified",
    "attributionRole": "interview_guest",
    "domains": [
      "startups"
    ],
    "topicIds": [
      "startups-root",
      "venture-capital"
    ],
    "topicNamesFa": [
      "استارتاپ‌ها و محصول‌سازی",
      "سرمایه‌گذاری خطرپذیر"
    ],
    "organizationIds": [
      "yc"
    ],
    "likeCount": 0,
    "confidenceScore": 0.93,
    "confidenceDimensions": {
      "sourceReliability": 0.96,
      "authorIdentity": 0.98,
      "attributionAccuracy": 0.95,
      "extractionQuality": 0.94,
      "summaryFidelity": 0.92,
      "topicClassification": 0.91
    },
    "limitedMetadataOnly": false,
    "publicationStatus": "published",
    "modelVersion": "gemini-4-hydrogen",
    "promptVersion": "darticle-fa-v1.2"
  },
];

export const SEED_TOPIC_POSITIONS: TopicPosition[] = [
  { id: 'tp-1', topicId: 'open-source-ai', personId: 'yann-lecun', stance: 'support', summaryFa: 'حمایت قاطع از مدل‌های وزن‌باز به‌عنوان زیرساخت عمومی علم و جلوگیری از انحصار چند آزمایشگاه.', evidenceQuote: 'Open-weight models are foundational infrastructure for scientific progress and global competition.', sourceTitle: 'NYU & Meta AI Open Research Notes', sourceUrl: 'https://yann.lecun.com', publishedAt: '2026-12-06', isDirectStatement: true, confidence: 0.95 },
  { id: 'tp-2', topicId: 'open-source-ai', personId: 'dario-amodei', stance: 'nuanced', summaryFa: 'هشدار درباره انتشار بی‌قیدوشرط وزن مدل‌های بسیار توانمند پیش از استقرار پروتکل‌های زیست‌ایمنی و تست ریسک.', evidenceQuote: 'Frontier capabilities require rigorous risk evaluations before irreversible open weight release.', sourceTitle: 'Machines of Loving Grace Notes', sourceUrl: 'https://darioamodei.com', publishedAt: '2026-12-07', isDirectStatement: true, confidence: 0.93 },
  { id: 'tp-3', topicId: 'ai-safety', personId: 'geoffrey-hinton', stance: 'support', summaryFa: 'نگرانی جدی درباره سرعت رشد مدل‌ها و تاکید بر اختصاص بودجه و مقررات بیشتر برای ایمنی.', evidenceQuote: 'We must ensure powerful AI systems remain aligned with human control and oversight.', sourceTitle: 'Turing & Nobel Lectures', sourceUrl: 'https://www.cs.toronto.edu/~hinton', publishedAt: '2026-12-03', isDirectStatement: true, confidence: 0.95 },
  { id: 'tp-4', topicId: 'ai-safety', personId: 'marc-andreessen', stance: 'oppose', summaryFa: 'مخالفت با مقررات محدودکننده استارتاپ‌ها و دفاع از شتاب نوآوری تحت عنوان خوش‌بینی فناورانه.', evidenceQuote: 'Over-regulating open AI development entrenches incumbents and slows societal benefits.', sourceTitle: 'The Techno-Optimist Manifesto Notes', sourceUrl: 'https://a16z.com', publishedAt: '2026-12-04', isDirectStatement: true, confidence: 0.92 },
  { id: 'tp-5', topicId: 'interest-rates', personId: 'howard-marks', stance: 'support', summaryFa: 'بازگشت نرخ بهره متعادل باعث قیمت‌گذاری سالم ریسک و جذابیت دوباره بازار اعتبار می‌شود.', evidenceQuote: 'Normal interest rates restore healthy capital discipline across credit and equity markets.', sourceTitle: 'Oaktree Memo', sourceUrl: 'https://www.oaktreecapital.com', publishedAt: '2026-12-05', isDirectStatement: true, confidence: 0.96 },
  { id: 'tp-6', topicId: 'interest-rates', personId: 'ray-dalio', stance: 'nuanced', summaryFa: 'نرخ‌های بالای بهره در کنار بدهی عمومی سنگین فشار ساختاری بر بودجه دولت‌ها و نقدینگی ایجاد می‌کند.', evidenceQuote: 'High debt service costs limit central bank flexibility during late-stage debt cycles.', sourceTitle: 'Principles Macro Notes', sourceUrl: 'https://www.principles.com', publishedAt: '2026-12-04', isDirectStatement: true, confidence: 0.94 },
  { id: 'tp-7', topicId: 'ai-agents', personId: 'sam-altman', stance: 'support', summaryFa: 'عامل‌های خودکار هسته اصلی موج کاربردی بعدی هوش مصنوعی در سازمان‌ها خواهند بود.', evidenceQuote: 'Autonomous agents coordinated via test-time reasoning will reshape knowledge work.', sourceTitle: 'Three Observations', sourceUrl: 'https://blog.samaltman.com', publishedAt: '2026-12-09', isDirectStatement: true, confidence: 0.95 },
  { id: 'tp-8', topicId: 'ai-agents', personId: 'andrej-karpathy', stance: 'nuanced', summaryFa: 'عامل‌ها قدرتمندند اما موفقیت عملی آنها هنوز وابسته به نظارت انسانی و مجموعه ارزیابی دقیق است.', evidenceQuote: 'Keep human-in-the-loop leashes tight until evaluation harnesses cover edge failures.', sourceTitle: 'Karpathy Notes', sourceUrl: 'https://karpathy.ai', publishedAt: '2026-12-09', isDirectStatement: true, confidence: 0.93 },
];

export const SEED_SOURCES = [
  { id: 'src-sam-blog', name: 'Sam Altman Blog', sourceType: 'blog_rss', url: 'https://blog.samaltman.com', personId: 'sam-altman', status: 'active', pollIntervalHours: 24, activationWatermarkDate: LAUNCH_WATERMARK_ISO, lastPolledAt: '2026-12-10T06:00:00Z', nextPollAt: '2026-12-11T06:00:00Z', discoveredCount: 1, successRate: 1.0, lastError: null },
  { id: 'src-oaktree', name: 'Oaktree Capital Memos', sourceType: 'newsletter_rss', url: 'https://www.oaktreecapital.com/insights', personId: 'howard-marks', status: 'active', pollIntervalHours: 24, activationWatermarkDate: LAUNCH_WATERMARK_ISO, lastPolledAt: '2026-12-10T06:25:00Z', nextPollAt: '2026-12-11T06:25:00Z', discoveredCount: 1, successRate: 1.0, lastError: null },
  { id: 'src-berkshire', name: 'Berkshire Hathaway Letters', sourceType: 'official_site', url: 'https://www.berkshirehathaway.com', personId: 'warren-buffett', status: 'active', pollIntervalHours: 48, activationWatermarkDate: LAUNCH_WATERMARK_ISO, lastPolledAt: '2026-12-10T06:20:00Z', nextPollAt: '2026-12-12T06:20:00Z', discoveredCount: 1, successRate: 1.0, lastError: null },
  { id: 'src-pg', name: 'Paul Graham Essays', sourceType: 'official_site', url: 'https://paulgraham.com', personId: 'paul-graham', status: 'active', pollIntervalHours: 24, activationWatermarkDate: LAUNCH_WATERMARK_ISO, lastPolledAt: '2026-12-10T06:40:00Z', nextPollAt: '2026-12-11T06:40:00Z', discoveredCount: 1, successRate: 1.0, lastError: null },
  { id: 'src-openai', name: 'OpenAI Research Index', sourceType: 'official_site', url: 'https://openai.com/index', personId: 'openai', status: 'active', pollIntervalHours: 12, activationWatermarkDate: LAUNCH_WATERMARK_ISO, lastPolledAt: '2026-12-10T06:10:00Z', nextPollAt: '2026-12-10T18:10:00Z', discoveredCount: 1, successRate: 1.0, lastError: null },
];

export const SEED_RANKING_CONFIGS: RankingConfig[] = [
  { id: 'rk-all', domain: 'all', topicRelevanceWeight: 0.24, personalPriorityWeight: 0.24, editorialPriorityWeight: 0.2, contentQualityWeight: 0.14, recencyWeight: 0.12, interestMatchWeight: 0.06 },
  { id: 'rk-ai', domain: 'ai', topicRelevanceWeight: 0.25, personalPriorityWeight: 0.22, editorialPriorityWeight: 0.21, contentQualityWeight: 0.14, recencyWeight: 0.12, interestMatchWeight: 0.06 },
  { id: 'rk-finance', domain: 'finance', topicRelevanceWeight: 0.22, personalPriorityWeight: 0.26, editorialPriorityWeight: 0.22, contentQualityWeight: 0.14, recencyWeight: 0.1, interestMatchWeight: 0.06 },
  { id: 'rk-startups', domain: 'startups', topicRelevanceWeight: 0.24, personalPriorityWeight: 0.24, editorialPriorityWeight: 0.2, contentQualityWeight: 0.14, recencyWeight: 0.12, interestMatchWeight: 0.06 },
];

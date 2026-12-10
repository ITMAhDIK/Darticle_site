import type { DomainSlug, VerificationStatus } from '../../src/types/darticle';

export interface SeedPerson {
  id: string;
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
  nationality: string | null;
  netWorthUsdBillions: number | null;
  netWorthSource?: { name: string; url: string; date: string } | null;
  careerStartYear: number | null;
  investmentExperienceYears: number | null;
  officialWebsite: string | null;
  socialAccounts: { x?: string; youtube?: string; substack?: string };
  editorialRanks: Partial<Record<DomainSlug, number>>;
  isInvestor?: boolean;
  investmentPhilosophyFa?: string;
  preferredAssets?: string[];
  horizon?: string;
  notableExits?: string[];
}

export const SEED_ORGANIZATIONS = [
  { id: 'berkshire', name: 'Berkshire Hathaway', nameFa: 'برکشایر هاتاوی', orgType: 'Public Company', domain: 'finance', descriptionFa: 'هلدینگ سرمایه‌گذاری چندملیتی تحت هدایت وارن بافت در اوماها.', website: 'https://www.berkshirehathaway.com' },
  { id: 'oaktree', name: 'Oaktree Capital Management', nameFa: 'اوک‌تری کپیتال', orgType: 'Investment Firm', domain: 'finance', descriptionFa: 'شرکت مدیریت دارایی پیشرو در سرمایه‌گذاری اعتبار، بدهی‌های مضطرب و دارایی‌های جایگزین.', website: 'https://www.oaktreecapital.com' },
  { id: 'bridgewater', name: 'Bridgewater Associates', nameFa: 'بریج‌واتر اسوشیتس', orgType: 'Hedge Fund', domain: 'finance', descriptionFa: 'بزرگ‌ترین صندوق پوشش ریسک جهان با تمرکز بر اقتصاد کلان و برابری ریسک.', website: 'https://www.bridgewater.com' },
  { id: 'openai', name: 'OpenAI', nameFa: 'اوپن‌ای‌آی', orgType: 'Institution', domain: 'ai', descriptionFa: 'آزمایشگاه پژوهش و استقرار هوش مصنوعی پیشرو در مدل‌های بنیادی و استدلالی.', website: 'https://openai.com' },
  { id: 'anthropic', name: 'Anthropic', nameFa: 'آنتروپیک', orgType: 'Institution', domain: 'ai', descriptionFa: 'شرکت پژوهش ایمنی و توسعه مدل‌های کلود با تمرکز بر قابلیت تفسیرپذیری و هم‌ترازی.', website: 'https://www.anthropic.com' },
  { id: 'deepmind', name: 'Google DeepMind', nameFa: 'گوگل دیپ‌مایند', orgType: 'Institution', domain: 'ai', descriptionFa: 'آزمایشگاه هوش مصنوعی گوگل در پیشبرد یادگیری تقویتی، آلفافولد و مدل‌های جمنای.', website: 'https://deepmind.google' },
  { id: 'nvidia', name: 'NVIDIA', nameFa: 'انویدیا', orgType: 'Public Company', domain: 'ai', descriptionFa: 'بزرگ‌ترین طراح پردازنده‌های گرافیکی و زیرساخت محاسباتی هوش مصنوعی.', website: 'https://www.nvidia.com' },
  { id: 'xai', name: 'xAI', nameFa: 'اکس‌ای‌آی', orgType: 'Institution', domain: 'ai', descriptionFa: 'شرکت هوش مصنوعی بنیان‌گذاری‌شده توسط ایلان ماسک با تمرکز بر مدل‌های درک واقعیت.', website: 'https://x.ai' },
  { id: 'tesla', name: 'Tesla', nameFa: 'تسلا', orgType: 'Public Company', domain: 'technology', descriptionFa: 'پیشگام خودروهای برقی، ذخیره انرژی و رباتیک خودران.', website: 'https://www.tesla.com' },
  { id: 'spacex', name: 'SpaceX', nameFa: 'اسپیس‌ایکس', orgType: 'Institution', domain: 'technology', descriptionFa: 'شرکت صنایع هوافضا و منظومه اینترنت ماهواره‌ای استارلینک.', website: 'https://www.spacex.com' },
  { id: 'sequoia', name: 'Sequoia Capital', nameFa: 'سکویا کپیتال', orgType: 'Venture Capital Firm', domain: 'startups', descriptionFa: 'صندوق سرمایه‌گذاری خطرپذیر با سابقه سرمایه‌گذاری در اپل، انویدیا، استرایپ و ایربی‌ان‌بی.', website: 'https://www.sequoiacap.com' },
  { id: 'a16z', name: 'Andreessen Horowitz (a16z)', nameFa: 'اندرسن هوروویتز', orgType: 'Venture Capital Firm', domain: 'startups', descriptionFa: 'صندوق سرمایه‌گذاری خطرپذیر فعال در نرم‌افزار سازمانی، هوش مصنوعی و زیست‌فناوری.', website: 'https://a16z.com' },
  { id: 'yc', name: 'Y Combinator', nameFa: 'وای کامبینیتر', orgType: 'Institution', domain: 'startups', descriptionFa: 'مشهورترین شتاب‌دهنده استارتاپی جهان که استرایپ، ایربی‌ان‌بی و دراپ‌باکس از آن برخاسته‌اند.', website: 'https://www.ycombinator.com' },
  { id: 'founders-fund', name: 'Founders Fund', nameFa: 'فاندرز فاند', orgType: 'Venture Capital Firm', domain: 'startups', descriptionFa: 'صندوق سرمایه‌گذاری خطرپذیر متمرکز بر فناوری‌های عمیق، دفاعی و بنیان‌گذاران جسور.', website: 'https://foundersfund.com' },
  { id: 'stripe', name: 'Stripe', nameFa: 'استرایپ', orgType: 'Institution', domain: 'startups', descriptionFa: 'زیرساخت پرداخت اینترنتی و مالی برای کسب‌وکارهای آنلاین در سراسر جهان.', website: 'https://stripe.com' },
  { id: 'huggingface', name: 'Hugging Face', nameFa: 'هاگینگ فیس', orgType: 'Institution', domain: 'ai', descriptionFa: 'پلتفرم مرکزی متن‌باز برای مدل‌های یادگیری ماشین و مجموعه داده‌ها.', website: 'https://huggingface.co' },
  { id: 'pershing-square', name: 'Pershing Square', nameFa: 'پرشینگ اسکوئر', orgType: 'Hedge Fund', domain: 'finance', descriptionFa: 'صندوق سرمایه‌گذاری متمرکز و کنشگر تحت مدیریت بیل اکمن.', website: 'https://pershingsquareholdings.com' },
  { id: 'ark', name: 'ARK Invest', nameFa: 'آرک اینوست', orgType: 'ETF', domain: 'finance', descriptionFa: 'مدیر دارایی و صندوق‌های قابل معامله متمرکز بر نوآوری‌های تحول‌آفرین.', website: 'https://www.ark-invest.com' },
  { id: 'microsoft', name: 'Microsoft', nameFa: 'مایکروسافت', orgType: 'Public Company', domain: 'technology', descriptionFa: 'غول نرم‌افزار سازمانی، رایانش ابری آژور و شریک راهبردی اوپن‌ای‌آی.', website: 'https://www.microsoft.com' },
  { id: 'palantir', name: 'Palantir Technologies', nameFa: 'پالانتیر', orgType: 'Public Company', domain: 'technology', descriptionFa: 'پلتفرم تحلیل داده و هوش مصنوعی سازمانی و دفاعی.', website: 'https://www.palantir.com' },
];

export const SEED_COMMUNITIES = [
  {
    id: 'paypal-mafia',
    name: 'PayPal Mafia',
    nameFa: 'مافیای پی‌پال',
    descriptionFa: 'شبکه بنیان‌گذاران و مدیران اولیه پی‌پال که شرکت‌هایی چون تسلا، لینکدین، یوتیوب، افیرم و پالانتیر را بنا نهادند.',
    domain: 'startups',
    memberPersonIds: ['peter-thiel', 'elon-musk', 'reid-hoffman', 'max-levchin', 'david-sacks', 'keith-rabois', 'roelof-botha'],
  },
  {
    id: 'value-investing-school',
    name: 'Berkshire & Value Investing',
    nameFa: 'شبکه برکشایر و سرمایه‌گذاری ارزشی',
    descriptionFa: 'اندیشمندان و مدیران سرمایه‌ای که اصول حاشیه امنیت و ارزش ذاتی بنجامین گراهام و مکتب برکشایر هاتاوی را گسترش دادند.',
    domain: 'finance',
    memberPersonIds: ['warren-buffett', 'charlie-munger', 'howard-marks', 'mohnish-pabrai', 'seth-klarman', 'joel-greenblatt', 'li-lu', 'guy-spier'],
  },
  {
    id: 'ai-pioneers',
    name: 'Frontier AI Leaders',
    nameFa: 'رهبران هوش مصنوعی پیشرفته',
    descriptionFa: 'پژوهشگران و رهبران آزمایشگاه‌های پیشرو در یادگیری عمیق، مدل‌های بنیادی، سخت‌افزار GPU و ایمنی هوش مصنوعی.',
    domain: 'ai',
    memberPersonIds: ['geoffrey-hinton', 'yann-lecun', 'yoshua-bengio', 'ilya-sutskever', 'demis-hassabis', 'sam-altman', 'dario-amodei', 'daniela-amodei', 'andrej-karpathy', 'jensen-huang', 'greg-brockman', 'mira-murati', 'fei-fei-li', 'andrew-ng'],
  },
  {
    id: 'yc-network',
    name: 'Y Combinator Network',
    nameFa: 'اکوسیستم وای کامبینیتر',
    descriptionFa: 'بنیان‌گذاران و شرکای راهبردی مرتبط با مکتب استارتاپ‌سازی وای کامبینیتر.',
    domain: 'startups',
    memberPersonIds: ['paul-graham', 'jessica-livingston', 'garry-tan', 'michael-seibel', 'sam-altman', 'patrick-collison', 'john-collison', 'brian-chesky'],
  },
  {
    id: 'macro-investors',
    name: 'Macro Investors',
    nameFa: 'سرمایه‌گذاران کلان و صندوق‌ها',
    descriptionFa: 'مدیران صندوق‌های پوشش ریسک و تحلیلگران چرخه‌های بدهی، نرخ بهره، ارز و اقتصاد کلان جهانی.',
    domain: 'finance',
    memberPersonIds: ['ray-dalio', 'stanley-druckenmiller', 'george-soros', 'paul-tudor-jones', 'howard-marks', 'bill-ackman', 'mohamed-el-erian'],
  },
  {
    id: 'vc-network',
    name: 'Venture Capital Network',
    nameFa: 'شبکه سرمایه‌گذاری خطرپذیر',
    descriptionFa: 'شرکای صندوق‌های برجسته سیلیکون‌ولی شامل سکویا، اندرسن هوروویتز، فاندرز فاند و خوسلا ونچرز.',
    domain: 'startups',
    memberPersonIds: ['marc-andreessen', 'ben-horowitz', 'peter-thiel', 'alfred-lin', 'roelof-botha', 'doug-leone', 'vinod-khosla', 'elad-gil', 'keith-rabois'],
  },
];

export const SEED_TOPICS = [
  { id: 'ai-root', slug: 'artificial-intelligence', nameEn: 'Artificial Intelligence', nameFa: 'هوش مصنوعی', parentId: null, domain: 'ai', descriptionFa: 'روندهای کلان هوش مصنوعی، معماری مدل‌ها، محاسبات و تاثیرات اقتصادی.', relatedTopicIds: ['llm-models', 'ai-agents', 'ai-infrastructure'] },
  { id: 'llm-models', slug: 'large-language-models', nameEn: 'Large Language Models', nameFa: 'مدل‌های زبانی بزرگ', parentId: 'ai-root', domain: 'ai', descriptionFa: 'تکامل قوانین مقیاس‌پذیری، استدلال زمان آزمون و رقابت آزمایشگاه‌های پیشرو.', relatedTopicIds: ['ai-agents', 'ai-safety'] },
  { id: 'ai-agents', slug: 'ai-agents', nameEn: 'AI Agents', nameFa: 'ایجنت‌های هوشمند', parentId: 'ai-root', domain: 'ai', descriptionFa: 'سیستم‌های عامل خودکار قادر به برنامه‌ریزی، استفاده از ابزار و اجرای جریان‌های کاری چندمرحله‌ای.', relatedTopicIds: ['llm-models', 'ai-infrastructure'] },
  { id: 'ai-infrastructure', slug: 'ai-infrastructure', nameEn: 'AI Infrastructure', nameFa: 'زیرساخت و تراشه‌های AI', parentId: 'ai-root', domain: 'ai', descriptionFa: 'مراکز داده، پردازنده‌های GPU، انرژی و اقتصاد سرمایه در استقرار مدل‌های هوش مصنوعی.', relatedTopicIds: ['semiconductors', 'ai-agents'] },
  { id: 'ai-safety', slug: 'ai-safety', nameEn: 'AI Safety & Alignment', nameFa: 'ایمنی و هم‌ترازی هوش مصنوعی', parentId: 'ai-root', domain: 'ai', descriptionFa: 'بحث‌های تخصصی پیرامون ریسک‌های سیستمی، تفسیرپذیری و حکمرانی مدل‌های پیشرفته.', relatedTopicIds: ['llm-models'] },

  { id: 'finance-root', slug: 'financial-markets', nameEn: 'Financial Markets', nameFa: 'بازارهای مالی', parentId: null, domain: 'finance', descriptionFa: 'تحلیل بازار سهام، اوراق بدهی، سیاست پولی و تخصیص سرمایه بلندمدت.', relatedTopicIds: ['interest-rates', 'value-investing', 'macroeconomics'] },
  { id: 'interest-rates', slug: 'interest-rates', nameEn: 'Interest Rates & Sea Change', nameFa: 'نرخ بهره و سیاست پولی', parentId: 'finance-root', domain: 'finance', descriptionFa: 'تاثیر نرخ بهره واقعی بالا بر ارزش‌گذاری دارایی‌ها، بدهی شرکت‌ها و بازگشت به چرخه‌های اعتبار.', relatedTopicIds: ['macroeconomics', 'value-investing'] },
  { id: 'value-investing', slug: 'value-investing', nameEn: 'Value Investing', nameFa: 'سرمایه‌گذاری ارزشی', parentId: 'finance-root', domain: 'finance', descriptionFa: 'تحلیل ارزش ذاتی، خندق رقابتی کسب‌وکارها و صبر در تخصیص سرمایه.', relatedTopicIds: ['interest-rates', 'startup-valuations'] },
  { id: 'macroeconomics', slug: 'macroeconomics', nameEn: 'Macroeconomics', nameFa: 'اقتصاد کلان', parentId: 'finance-root', domain: 'finance', descriptionFa: 'چرخه‌های بدهی بلندمدت، تورم ساختاری، پویایی ژئوپلیتیک و جریان نقدینگی جهانی.', relatedTopicIds: ['interest-rates', 'bitcoin'] },
  { id: 'bitcoin', slug: 'bitcoin', nameEn: 'Bitcoin & Digital Assets', nameFa: 'بیت‌کوین و دارایی‌های دیجیتال', parentId: 'finance-root', domain: 'finance', descriptionFa: 'نقش بیت‌کوین به عنوان ذخیره ارزش غیرمتمرکز و تعامل آن با سیاست‌های پولی.', relatedTopicIds: ['macroeconomics'] },
  { id: 'semiconductors', slug: 'semiconductors', nameEn: 'Semiconductor Industry', nameFa: 'صنعت نیمه‌هادی', parentId: 'finance-root', domain: 'finance', descriptionFa: 'زنجیره تامین تراشه، حاشیه سود طراحی و تولید سیلیکون پیشرفته.', relatedTopicIds: ['ai-infrastructure'] },

  { id: 'startups-root', slug: 'startups', nameEn: 'Startups & Venture Capital', nameFa: 'استارتاپ‌ها و سرمایه‌گذاری خطرپذیر', parentId: null, domain: 'startups', descriptionFa: 'ساخت محصول، یافتن تناسب محصول و بازار، رشد و تامین مالی خطرپذیر.', relatedTopicIds: ['venture-capital', 'startup-valuations'] },
  { id: 'venture-capital', slug: 'venture-capital', nameEn: 'Venture Capital', nameFa: 'سرمایه‌گذاری خطرپذیر (VC)', parentId: 'startups-root', domain: 'startups', descriptionFa: 'مدل اقتصادی صندوق‌های خطرپذیر، قانون توان و استراتژی‌های سرمایه‌گذاری مرحله بذر.', relatedTopicIds: ['startup-valuations', 'ai-agents'] },
  { id: 'startup-valuations', slug: 'startup-valuations', nameEn: 'Startup Valuations', nameFa: 'ارزش‌گذاری استارتاپ‌ها', parentId: 'startups-root', domain: 'startups', descriptionFa: 'اصلاح ضرایب ارزش‌گذاری، کارایی سرمایه و پایداری اقتصاد واحد در شرکت‌های فناوری.', relatedTopicIds: ['venture-capital', 'interest-rates'] },
];

// Curated 100 KOLs across Finance, AI, and Startups (never fabricate missing birthDate/netWorth)
function makePerson(
  id: string,
  name: string,
  nameFa: string,
  title: string,
  titleFa: string,
  shortBioFa: string,
  domains: DomainSlug[],
  roles: string[],
  strategies: string[],
  opts: Partial<SeedPerson> = {}
): SeedPerson {
  return {
    id,
    name,
    nameFa,
    aliases: opts.aliases ?? [name, nameFa],
    title,
    titleFa,
    shortBioFa,
    domains,
    roles,
    strategies,
    communities: opts.communities ?? [],
    organizations: opts.organizations ?? [],
    birthDate: opts.birthDate ?? null,
    nationality: opts.nationality ?? null,
    netWorthUsdBillions: opts.netWorthUsdBillions ?? null,
    netWorthSource: opts.netWorthSource ?? null,
    careerStartYear: opts.careerStartYear ?? null,
    investmentExperienceYears: opts.investmentExperienceYears ?? null,
    officialWebsite: opts.officialWebsite ?? null,
    socialAccounts: opts.socialAccounts ?? {},
    editorialRanks: opts.editorialRanks ?? {},
    isInvestor: opts.isInvestor ?? false,
    investmentPhilosophyFa: opts.investmentPhilosophyFa,
    preferredAssets: opts.preferredAssets,
    horizon: opts.horizon,
    notableExits: opts.notableExits,
  };
}

export const SEED_PERSONS: SeedPerson[] = [
  // === TOP FEATURED MULTI-DOMAIN & FINANCE / AI / STARTUPS LEADERS ===
  makePerson('warren-buffett', 'Warren Buffett', 'وارن بافت', 'Chairman & CEO, Berkshire Hathaway', 'رئیس هیئت‌مدیره برکشایر هاتاوی', 'مشهورترین سرمایه‌گذار ارزشی تاریخ و بنیان‌گذار مکتب مدرن تخصیص سرمایه بلندمدت در برکشایر هاتاوی.', ['finance'], ['Investor', 'CEO'], ['Value Investing', 'Long-term Investing'], {
    aliases: ['Warren Buffett', 'وارن بافت', 'Oracle of Omaha'],
    communities: ['مکتب سرمایه‌گذاری ارزشی'],
    organizations: [{ id: 'berkshire', name: 'Berkshire Hathaway', role: 'Chairman & CEO', isCurrent: true }],
    birthDate: '1930-08-30',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 145.2,
    netWorthSource: { name: 'Forbes Real-Time Billionaires', url: 'https://www.forbes.com/profile/warren-buffett/', date: '2026-11-15' },
    careerStartYear: 1951,
    investmentExperienceYears: 75,
    officialWebsite: 'https://www.berkshirehathaway.com',
    editorialRanks: { finance: 1 },
    isInvestor: true,
    investmentPhilosophyFa: 'خرید کسب‌وکارهای باکیفیت دارای خندق رقابتی پایدار با قیمتی پایین‌تر از ارزش ذاتی و نگهداری آن‌ها در افق چنددهه‌ای.',
    preferredAssets: ['سهام شرکت‌های بزرگ', 'بیمه و جریان نقدی آزاد', 'اوراق خزانه کوتاه‌مدت'],
    horizon: 'چند دهه‌ای (Forever)',
    notableExits: ['TSMC (2023)', 'Airline Holdings (2020)'],
  }),
  makePerson('charlie-munger', 'Charlie Munger', 'چارلی مانگر', 'Former Vice Chairman, Berkshire Hathaway', 'نایب‌رئیس فقید برکشایر هاتاوی', 'متفکر چندرشته‌ای و شریک فکری وارن بافت که مفهوم مدل‌های ذهنی و خرید کسب‌وکارهای فوق‌العاده با قیمت منصفانه را وارد سرمایه‌گذاری کرد.', ['finance'], ['Investor'], ['Value Investing', 'Long-term Investing'], {
    aliases: ['Charlie Munger', 'چارلی مانگر', 'Charles Munger'],
    communities: ['مکتب سرمایه‌گذاری ارزشی'],
    organizations: [{ id: 'berkshire', name: 'Berkshire Hathaway', role: 'Vice Chairman (1978–2023)', isCurrent: false }],
    birthDate: '1924-01-01',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: null,
    careerStartYear: 1962,
    investmentExperienceYears: 61,
    editorialRanks: { finance: 2 },
    isInvestor: true,
    investmentPhilosophyFa: 'تلفیق مدل‌های ذهنی از علوم مختلف، اجتناب از حماقت به جای جستجوی هوشمندی افراطی، و تمرکز سبد روی معدود فرصت‌های استثنایی.',
    preferredAssets: ['سهام باکیفیت متمرکز', 'کسب‌وکارهای مصرفی ماندگار'],
    horizon: 'بلندمدت',
  }),
  makePerson('howard-marks', 'Howard Marks', 'هاوارد مارکس', 'Co-Chairman, Oaktree Capital Management', 'هم‌بنیان‌گذار و رئیس مشترک اوک‌تری کپیتال', 'نویسنده یادداشت‌های مشهور سرمایه‌گذاری و متخصص چرخه‌های بازار، مدیریت ریسک و سرمایه‌گذاری در اعتبار و بدهی‌های مضطرب.', ['finance'], ['Investor', 'Founder'], ['Value Investing', 'Macro Investing'], {
    aliases: ['Howard Marks', 'هاوارد مارکس'],
    communities: ['مکتب سرمایه‌گذاری ارزشی'],
    organizations: [{ id: 'oaktree', name: 'Oaktree Capital Management', role: 'Co-Chairman', isCurrent: true }],
    birthDate: '1946-04-23',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 2.2,
    netWorthSource: { name: 'Forbes Profile', url: 'https://www.forbes.com/profile/howard-marks/', date: '2026-10-01' },
    careerStartYear: 1969,
    investmentExperienceYears: 57,
    officialWebsite: 'https://www.oaktreecapital.com/insights',
    editorialRanks: { finance: 3 },
    isInvestor: true,
    investmentPhilosophyFa: 'کنترل ریسک مهم‌تر از پیش‌بینی آینده است؛ سرمایه‌گذار برتر به جای پیش‌بینی اقتصاد کلان، موقعیت فعلی بازار در چرخه روان‌شناسی را می‌سنجد.',
    preferredAssets: ['بدهی‌های شرکتی پرریسک', 'اوراق اعتبار خصوصی', 'دارایی‌های مضطرب'],
    horizon: 'چرخه‌ای ۳ تا ۷ ساله',
  }),
  makePerson('ray-dalio', 'Ray Dalio', 'ری دالیو', 'Founder, Bridgewater Associates', 'بنیان‌گذار بریج‌واتر اسوشیتس', 'مبدع تحلیل چرخه‌های بدهی بلندمدت و استراتژی برابری ریسک در بزرگ‌ترین صندوق پوشش ریسک جهان.', ['finance'], ['Investor', 'Hedge Fund Manager', 'Founder'], ['Macro Investing'], {
    aliases: ['Ray Dalio', 'ری دالیو'],
    organizations: [{ id: 'bridgewater', name: 'Bridgewater Associates', role: 'Founder & CIO Mentor', isCurrent: true }],
    birthDate: '1949-08-08',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 14.0,
    netWorthSource: { name: 'Forbes Billionaires', url: 'https://www.forbes.com/profile/ray-dalio/', date: '2026-10-15' },
    careerStartYear: 1975,
    investmentExperienceYears: 51,
    socialAccounts: { x: 'https://x.com/RayDalio' },
    editorialRanks: { finance: 4 },
    isInvestor: true,
    investmentPhilosophyFa: 'تنوع‌بخشی واقعی میان دارایی‌های ناهمبسته (All Weather) و تحلیل مکانیکی چرخه‌های پولی، تورم و نظم جهانی.',
    preferredAssets: ['اوراق دولتی شاخص‌تورم', 'طلا', 'سهام جهانی', 'کالاها'],
    horizon: 'کلان‌نگر میان‌مدت تا بلندمدت',
  }),
  makePerson('elon-musk', 'Elon Musk', 'ایلان ماسک', 'CEO of Tesla, SpaceX & xAI', 'بنیان‌گذار و مدیرعامل تسلا، اسپیس‌ایکس و xAI', 'کارآفرین چندحوزه‌ای در تقاطع هوش مصنوعی، انرژی، حمل‌ونقل فضایی و شبکه‌های اجتماعی.', ['ai', 'startups', 'finance', 'technology'], ['Founder', 'CEO'], ['Long-term Investing'], {
    aliases: ['Elon Musk', 'ایلان ماسک'],
    communities: ['مافیای پی‌پال'],
    organizations: [
      { id: 'xai', name: 'xAI', role: 'Founder', isCurrent: true },
      { id: 'tesla', name: 'Tesla', role: 'CEO', isCurrent: true },
      { id: 'spacex', name: 'SpaceX', role: 'Founder & CEO', isCurrent: true },
    ],
    birthDate: '1971-06-28',
    nationality: 'ایالات متحده / آفریقای جنوبی',
    netWorthUsdBillions: 310.0,
    netWorthSource: { name: 'Bloomberg Billionaires Index', url: 'https://www.bloomberg.com/billionaires/', date: '2026-11-20' },
    careerStartYear: 1995,
    socialAccounts: { x: 'https://x.com/elonmusk' },
    editorialRanks: { ai: 2, startups: 1, finance: 12, technology: 1 },
    notableExits: ['Zip2', 'PayPal'],
  }),
  makePerson('sam-altman', 'Sam Altman', 'سم آلتمن', 'CEO, OpenAI', 'مدیرعامل اوپن‌ای‌آی و رئیس پیشین وای کامبینیتر', 'رهبر اجرایی OpenAI و از تاثیرگذارترین چهره‌های سرمایه‌گذاری استارتاپی و زیرساخت انرژی و محاسبات هوش مصنوعی.', ['ai', 'startups'], ['CEO', 'Investor', 'Founder'], ['Venture Capital'], {
    aliases: ['Sam Altman', 'سم آلتمن'],
    communities: ['اکوسیستم وای کامبینیتر', 'پیشگامان هوش مصنوعی پیشرفته'],
    organizations: [
      { id: 'openai', name: 'OpenAI', role: 'CEO', isCurrent: true },
      { id: 'yc', name: 'Y Combinator', role: 'Former President', isCurrent: false },
    ],
    birthDate: '1985-04-22',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 1.1,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/sam-altman/', date: '2026-10-01' },
    careerStartYear: 2005,
    investmentExperienceYears: 16,
    socialAccounts: { x: 'https://x.com/sama' },
    editorialRanks: { ai: 1, startups: 3 },
    isInvestor: true,
    investmentPhilosophyFa: 'سرمایه‌گذاری در فناوری‌های با اهرم نمایی شامل محاسبات، همجوشی هسته‌ای و زیست‌فناوری با افق بلندمدت.',
    preferredAssets: ['استارتاپ‌های فناوری عمیق', 'زیرساخت انرژی'],
    horizon: '۱۰ تا ۱۵ ساله',
    notableExits: ['Loopt'],
  }),
  makePerson('jensen-huang', 'Jensen Huang', 'جنسن هوانگ', 'Founder & CEO, NVIDIA', 'بنیان‌گذار و مدیرعامل انویدیا', 'معمار عصر محاسبات شتاب‌یافته و پردازش موازی که انویدیا را به ستون فقرات سخت‌افزاری هوش مصنوعی تبدیل کرد.', ['ai', 'technology', 'startups'], ['Founder', 'CEO'], [], {
    aliases: ['Jensen Huang', 'جنسن هوانگ'],
    organizations: [{ id: 'nvidia', name: 'NVIDIA', role: 'Founder & CEO', isCurrent: true }],
    birthDate: '1963-02-17',
    nationality: 'ایالات متحده / تایوان',
    netWorthUsdBillions: 118.0,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/jensen-huang/', date: '2026-11-10' },
    careerStartYear: 1984,
    editorialRanks: { ai: 3, technology: 2, startups: 7 },
  }),
  makePerson('demis-hassabis', 'Demis Hassabis', 'دمیس هاسابیس', 'Co-Founder & CEO, Google DeepMind', 'هم‌بنیان‌گذار و مدیرعامل گوگل دیپ‌مایند', 'دانشمند علوم اعصاب محاسباتی و برنده جایزه نوبل شیمی ۲۰۲۴ برای آلفافولد و پیشبرد هوش مصنوعی عمومی علمی.', ['ai', 'technology'], ['Researcher', 'Founder', 'CEO'], [], {
    aliases: ['Demis Hassabis', 'دمیس هاسابیس'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    organizations: [{ id: 'deepmind', name: 'Google DeepMind', role: 'Co-Founder & CEO', isCurrent: true }],
    birthDate: '1976-07-27',
    nationality: 'بریتانیا',
    netWorthUsdBillions: null,
    careerStartYear: 1994,
    socialAccounts: { x: 'https://x.com/demishassabis' },
    editorialRanks: { ai: 4, technology: 4 },
  }),
  makePerson('dario-amodei', 'Dario Amodei', 'داریو آمودئی', 'Co-Founder & CEO, Anthropic', 'هم‌بنیان‌گذار و مدیرعامل آنتروپیک', 'پژوهشگر پیشین OpenAI و خالق مفهوم قانون مقیاس‌پذیری عصبی که آنتروپیک را با محوریت ایمنی و مدل‌های کلود هدایت می‌کند.', ['ai'], ['Researcher', 'Founder', 'CEO'], [], {
    aliases: ['Dario Amodei', 'داریو آمودئی'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    organizations: [
      { id: 'anthropic', name: 'Anthropic', role: 'Co-Founder & CEO', isCurrent: true },
      { id: 'openai', name: 'OpenAI', role: 'Former VP of Research', isCurrent: false },
    ],
    birthDate: '1983-01-01',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 1.2,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/dario-amodei/', date: '2026-09-20' },
    careerStartYear: 2011,
    officialWebsite: 'https://darioamodei.com',
    editorialRanks: { ai: 5 },
  }),
  makePerson('peter-thiel', 'Peter Thiel', 'پیتر تیل', 'Co-Founder, PayPal & Founders Fund', 'هم‌بنیان‌گذار پی‌پال، پالانتیر و فاندرز فاند', 'فیلسوف فناوری، نویسنده «از صفر به یک» و سرمایه‌گذار اولیه فیس‌بوک که بر انحصارهای خلاقانه و رقابت‌گریزی تاکید دارد.', ['startups', 'finance'], ['Investor', 'Venture Capitalist', 'Founder'], ['Venture Capital'], {
    aliases: ['Peter Thiel', 'پیتر تیل'],
    communities: ['مافیای پی‌پال'],
    organizations: [
      { id: 'founders-fund', name: 'Founders Fund', role: 'Partner & Co-Founder', isCurrent: true },
      { id: 'palantir', name: 'Palantir Technologies', role: 'Chairman & Co-Founder', isCurrent: true },
    ],
    birthDate: '1967-10-11',
    nationality: 'ایالات متحده / آلمان',
    netWorthUsdBillions: 11.8,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/peter-thiel/', date: '2026-10-15' },
    careerStartYear: 1992,
    investmentExperienceYears: 28,
    editorialRanks: { startups: 2, finance: 15 },
    isInvestor: true,
    investmentPhilosophyFa: 'جستجوی اسرار پنهان و بنیان‌گذارانی که انحصار فناوری خلق می‌کنند به جای رقابت در بازارهای اشباع‌شده.',
    preferredAssets: ['استارتاپ‌های Deep Tech', 'دفاعی و زیست‌فناوری'],
    horizon: '۱۰+ ساله',
    notableExits: ['PayPal', 'Meta (early angel)'],
  }),
  makePerson('mohnish-pabrai', 'Mohnish Pabrai', 'مونیش پابرای', 'Founder, Pabrai Investment Funds', 'مدیر صندوق‌های سرمایه‌گذاری پابرای', 'سرمایه‌گذار ارزشی پیرو بافت و مانگر، نویسنده «سرمایه‌گذار دانا» و مروج اصل «سکه که بیفتد زیاد نمی‌بازم، اگر ببرد زیاد می‌برم».', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing'], {
    aliases: ['Mohnish Pabrai', 'مونیش پابرای'],
    communities: ['مکتب سرمایه‌گذاری ارزشی'],
    birthDate: '1964-06-12',
    nationality: 'ایالات متحده / هند',
    netWorthUsdBillions: null,
    careerStartYear: 1990,
    investmentExperienceYears: 27,
    editorialRanks: { finance: 5 },
    isInvestor: true,
    investmentPhilosophyFa: 'شبیه‌سازی هوشمندانه سرمایه‌گذاران بزرگ، تمرکز روی کسب‌وکارهای ساده با عدم تقارن ریسک و بازده بالا.',
    preferredAssets: ['سهام ارزشی بین‌المللی', 'بازارهای نوظهور'],
    horizon: 'بلندمدت',
  }),
  makePerson('michael-burry', 'Michael Burry', 'مایکل بری', 'Founder, Scion Asset Management', 'بنیان‌گذار ساین است منیجمنت', 'پزشک و سرمایه‌گذار مخالف‌خوانی که بحران مسکن ۲۰۰۸ را پیش‌بینی کرد و بر تحلیل ترازنامه و عدم تعادل‌های ساختاری تکیه دارد.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing', 'Macro Investing'], {
    aliases: ['Michael Burry', 'مایکل بری'],
    birthDate: '1971-06-19',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: null,
    careerStartYear: 2000,
    investmentExperienceYears: 26,
    editorialRanks: { finance: 6 },
    isInvestor: true,
    investmentPhilosophyFa: 'یافتن حباب‌های ساختاری و دارایی‌های به‌شدت کم‌ارزش‌گذاری‌شده از طریق مطالعه عمیق گزارش‌های مالی.',
    preferredAssets: ['سهام ارزشی کوچک', 'مشتقات پوشش ریسک کلان'],
    horizon: 'میان‌مدت تا بلندمدت',
  }),
  makePerson('reid-hoffman', 'Reid Hoffman', 'رید هافمن', 'Co-Founder, LinkedIn & Partner, Greylock', 'هم‌بنیان‌گذار لینکدین و شریک گری‌لاک', 'نظریه‌پرداز مقیاس‌گذاری سریع (Blitzscaling) و از چهره‌های کلیدی شبکه کارآفرینی سیلیکون‌ولی و سرمایه‌گذاری هوش مصنوعی.', ['startups', 'ai'], ['Founder', 'Venture Capitalist'], ['Venture Capital'], {
    aliases: ['Reid Hoffman', 'رید هافمن'],
    communities: ['مافیای پی‌پال'],
    birthDate: '1967-08-05',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 2.5,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/reid-hoffman/', date: '2026-10-01' },
    careerStartYear: 1994,
    investmentExperienceYears: 22,
    editorialRanks: { startups: 4, ai: 16 },
    isInvestor: true,
    investmentPhilosophyFa: 'سرمایه‌گذاری در شبکه‌های انسانی، پلتفرم‌های مقیاس‌پذیر و کاربردهای تحول‌آفرین هوش مصنوعی.',
    notableExits: ['LinkedIn', 'PayPal'],
  }),
  makePerson('paul-graham', 'Paul Graham', 'پل گراهام', 'Co-Founder, Y Combinator', 'هم‌بنیان‌گذار وای کامبینیتر و مقاله‌نویس', 'نویسنده مقالات تاثیرگذار درباره استارتاپ‌ها، برنامه‌نویسی و کار خلاقانه که فرهنگ مدرن استارتاپ‌سازی را شکل داد.', ['startups'], ['Founder', 'Investor'], ['Venture Capital'], {
    aliases: ['Paul Graham', 'پل گراهام', 'PG'],
    communities: ['اکوسیستم وای کامبینیتر'],
    organizations: [{ id: 'yc', name: 'Y Combinator', role: 'Co-Founder', isCurrent: true }],
    birthDate: '1964-11-13',
    nationality: 'ایالات متحده / بریتانیا',
    netWorthUsdBillions: null,
    careerStartYear: 1995,
    investmentExperienceYears: 21,
    officialWebsite: 'https://paulgraham.com',
    editorialRanks: { startups: 5 },
    isInvestor: true,
    notableExits: ['Viaweb'],
  }),
  makePerson('marc-andreessen', 'Marc Andreessen', 'مارک اندرسن', 'Co-Founder, a16z', 'هم‌بنیان‌گذار اندرسن هوروویتز', 'هم‌خالق مرورگر نت‌اسکیپ و نویسنده مانیفست «نرم‌افزار در حال بلعیدن جهان است» و «مانیفست خوش‌بین تکنولوژیک».', ['startups', 'ai', 'technology'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    aliases: ['Marc Andreessen', 'مارک اندرسن'],
    organizations: [{ id: 'a16z', name: 'Andreessen Horowitz', role: 'General Partner', isCurrent: true }],
    birthDate: '1971-07-09',
    nationality: 'ایالات متحده',
    netWorthUsdBillions: 1.9,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/marc-andreessen/', date: '2026-09-15' },
    careerStartYear: 1993,
    investmentExperienceYears: 20,
    socialAccounts: { x: 'https://x.com/pmarca' },
    editorialRanks: { startups: 6, ai: 11, technology: 5 },
    isInvestor: true,
  }),
  makePerson('andrej-karpathy', 'Andrej Karpathy', 'آندری کارپاتی', 'Founder, Eureka Labs; Former OpenAI & Tesla AI', 'بنیان‌گذار یوریکا لبز و مدیر پیشین AI تسلا', 'آموزگار برجسته یادگیری عمیق و از بنیان‌گذاران OpenAI که مفاهیم سیستم‌عامل LLM و آموزش پایه مدل‌ها را ترویج می‌دهد.', ['ai', 'technology'], ['Researcher', 'Founder'], [], {
    aliases: ['Andrej Karpathy', 'آندری کارپاتی'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    organizations: [
      { id: 'openai', name: 'OpenAI', role: 'Founding Member (Former)', isCurrent: false },
      { id: 'tesla', name: 'Tesla', role: 'Former Sr. Director of AI', isCurrent: false },
    ],
    birthDate: '1986-10-23',
    nationality: 'کانادا / اسلواکی',
    netWorthUsdBillions: null,
    careerStartYear: 2012,
    officialWebsite: 'https://karpathy.ai',
    socialAccounts: { x: 'https://x.com/karpathy', youtube: 'https://youtube.com/@AndrejKarpathy' },
    editorialRanks: { ai: 6, technology: 6 },
  }),
  makePerson('yann-lecun', 'Yann LeCun', 'یان لکان', 'VP & Chief AI Scientist, Meta', 'دانشمند ارشد هوش مصنوعی متا و برنده جایزه تورینگ', 'مبدع شبکه‌های عصبی کانولوشنی و منتقد تکیه صرف بر مدل‌های زبانی خودتولیدکننده؛ مروج معماری‌های مدل جهان (JEPA).', ['ai'], ['Researcher'], [], {
    aliases: ['Yann LeCun', 'یان لکان'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    birthDate: '1960-07-08',
    nationality: 'فرانسه / ایالات متحده',
    netWorthUsdBillions: null,
    careerStartYear: 1987,
    socialAccounts: { x: 'https://x.com/ylecun' },
    editorialRanks: { ai: 7 },
  }),
  makePerson('ilya-sutskever', 'Ilya Sutskever', 'ایلیا سوتسکوور', 'Co-Founder, Safe Superintelligence (SSI)', 'هم‌بنیان‌گذار SSI و دانشمند ارشد پیشین اوپن‌ای‌آی', 'معمار کلیدی تحول یادگیری عمیق و هم‌بنیان‌گذار OpenAI که اکنون بر توسعه ابرهوش ایمن متمرکز است.', ['ai'], ['Researcher', 'Founder'], [], {
    aliases: ['Ilya Sutskever', 'ایلیا سوتسکوور'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    organizations: [{ id: 'openai', name: 'OpenAI', role: 'Co-Founder (Former Chief Scientist)', isCurrent: false }],
    birthDate: '1985-12-08',
    nationality: 'کانادا / اسرائیل',
    netWorthUsdBillions: null,
    careerStartYear: 2008,
    editorialRanks: { ai: 8 },
  }),
  makePerson('geoffrey-hinton', 'Geoffrey Hinton', 'جفری هینتون', 'Nobel Laureate & Turing Award Winner', 'برنده جایزه نوبل فیزیک ۲۰۲۴ و پدرخوانده یادگیری عمیق', 'پژوهشگر پیشگام پس‌انتشار خطا و شبکه‌های عصبی عمیق که اکنون درباره ریسک‌های ایمنی هوش مصنوعی هشدار می‌دهد.', ['ai'], ['Researcher'], [], {
    aliases: ['Geoffrey Hinton', 'جفری هینتون'],
    communities: ['پیشگامان هوش مصنوعی پیشرفته'],
    birthDate: '1947-12-06',
    nationality: 'بریتانیا / کانادا',
    netWorthUsdBillions: null,
    careerStartYear: 1978,
    editorialRanks: { ai: 9 },
  }),
  makePerson('patrick-collison', 'Patrick Collison', 'پاتریک کالیسون', 'Co-Founder & CEO, Stripe', 'هم‌بنیان‌گذار و مدیرعامل استرایپ', 'کارآفرین زیرساخت پرداخت آنلاین و حامی پژوهش‌های پیشرفت علمی (Arc Institute و Fast Grants).', ['startups', 'technology', 'finance'], ['Founder', 'CEO'], [], {
    aliases: ['Patrick Collison', 'پاتریک کالیسون'],
    communities: ['اکوسیستم وای کامبینیتر'],
    organizations: [{ id: 'stripe', name: 'Stripe', role: 'Co-Founder & CEO', isCurrent: true }],
    birthDate: '1988-09-09',
    nationality: 'ایرلند',
    netWorthUsdBillions: 7.2,
    netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/patrick-collison/', date: '2026-10-01' },
    careerStartYear: 2007,
    officialWebsite: 'https://patrickcollison.com',
    editorialRanks: { startups: 8, technology: 7 },
  }),

  // === REMAINING 80 CURATED KOLS TO COMPLETE THE 100-KOL DATABASE ===
  makePerson('stanley-druckenmiller', 'Stanley Druckenmiller', 'استنلی دراکن‌میلر', 'Chairman, Duquesne Family Office', 'رئیس دفتر خانوادگی دوکین', 'از موفق‌ترین معامله‌گران کلان جهان با تمرکز بر جهت نقدینگی، سیاست فدرال رزرو و موقعیت‌گیری متمرکز.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Macro Investing'], {
    birthDate: '1953-06-14', nationality: 'ایالات متحده', netWorthUsdBillions: 6.9, careerStartYear: 1977, investmentExperienceYears: 49, editorialRanks: { finance: 7 }, isInvestor: true,
  }),
  makePerson('paul-tudor-jones', 'Paul Tudor Jones', 'پل تودور جونز', 'Founder, Tudor Investment Corp', 'بنیان‌گذار تودور اینوستمنت', 'معامله‌گر کلان مشهور برای پیش‌بینی سقوط ۱۹۸۷ و مدیریت ریسک انضباطی.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Macro Investing'], {
    birthDate: '1954-09-28', nationality: 'ایالات متحده', netWorthUsdBillions: 8.1, careerStartYear: 1976, investmentExperienceYears: 50, editorialRanks: { finance: 8 }, isInvestor: true,
  }),
  makePerson('seth-klarman', 'Seth Klarman', 'ست کلارمن', 'CEO, Baupost Group', 'مدیرعامل باپوست گروپ', 'نویسنده کتاب کمیاب «حاشیه امنیت» و از سرمایه‌گذاران برجسته ارزشی و دارایی‌های نامتعارف.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing'], {
    communities: ['مکتب سرمایه‌گذاری ارزشی'], birthDate: '1957-05-21', nationality: 'ایالات متحده', netWorthUsdBillions: 1.3, careerStartYear: 1982, investmentExperienceYears: 44, editorialRanks: { finance: 9 }, isInvestor: true,
  }),
  makePerson('bill-ackman', 'Bill Ackman', 'بیل اکمن', 'CEO, Pershing Square Capital', 'مدیرعامل پرشینگ اسکوئر', 'سرمایه‌گذار کنشگر متمرکز بر شرکت‌های با مدل کسب‌وکار ساده و جریان نقدی قابل پیش‌بینی.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing', 'Long-term Investing'], {
    organizations: [{ id: 'pershing-square', name: 'Pershing Square', role: 'Founder & CEO', isCurrent: true }], birthDate: '1966-05-11', nationality: 'ایالات متحده', netWorthUsdBillions: 9.1, careerStartYear: 1992, investmentExperienceYears: 34, editorialRanks: { finance: 10 }, isInvestor: true,
  }),
  makePerson('joel-greenblatt', 'Joel Greenblatt', 'جوئل گرینبلات', 'Co-Chief Investment Officer, Gotham Asset Management', 'بنیان‌گذار گاتهام است منیجمنت', 'استاد کلمبیا و خالق فرمول جادویی سرمایه‌گذاری با ترکیب بازده سرمایه و بازده سودآوری.', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing', 'Quantitative Investing'], {
    communities: ['مکتب سرمایه‌گذاری ارزشی'], birthDate: '1957-12-13', nationality: 'ایالات متحده', careerStartYear: 1985, investmentExperienceYears: 41, editorialRanks: { finance: 11 }, isInvestor: true,
  }),
  makePerson('peter-lynch', 'Peter Lynch', 'پیتر لینچ', 'Former Manager, Fidelity Magellan Fund', 'مدیر افسانه‌ای پیشین صندوق ماژلان فیدلیتی', 'نویسنده «یک قدم جلوتر از وال‌استریت» و مروج سرمایه‌گذاری در شرکت‌های قابل درک و رشد با قیمت معقول (GARP).', ['finance'], ['Investor', 'Portfolio Manager'], ['Growth Investing', 'Value Investing'], {
    birthDate: '1944-01-19', nationality: 'ایالات متحده', careerStartYear: 1969, investmentExperienceYears: 45, editorialRanks: { finance: 13 }, isInvestor: true,
  }),
  makePerson('david-einhorn', 'David Einhorn', 'دیوید آین‌هورن', 'President, Greenlight Capital', 'رئیس گرین‌لایت کپیتال', 'سرمایه‌گذار ارزشی لانگ/شورت با تمرکز بر شناسایی ضعف‌های حسابداری و ارزش‌گذاری‌های نادرست.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing'], {
    birthDate: '1968-11-20', nationality: 'ایالات متحده', careerStartYear: 1996, investmentExperienceYears: 30, editorialRanks: { finance: 14 }, isInvestor: true,
  }),
  makePerson('jim-simons', 'Jim Simons', 'جیم سایمونز', 'Founder, Renaissance Technologies', 'بنیان‌گذار فقید رنسانس تکنولوژیز', 'ریاضی‌دان و بنیان‌گذار صندوق کوانتی مدالیون که مدل‌سازی آماری را وارد بازارهای مالی کرد.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Quantitative Investing'], {
    birthDate: '1938-04-25', nationality: 'ایالات متحده', careerStartYear: 1982, investmentExperienceYears: 42, editorialRanks: { finance: 16 }, isInvestor: true,
  }),
  makePerson('ken-griffin', 'Ken Griffin', 'کن گریفین', 'Founder & CEO, Citadel', 'بنیان‌گذار و مدیرعامل سیتادل', 'بنیان‌گذار یکی از موفق‌ترین صندوق‌های چنداستراتژی و بازارسازهای مالی جهان.', ['finance'], ['Investor', 'Hedge Fund Manager', 'CEO'], ['Quantitative Investing', 'Macro Investing'], {
    birthDate: '1968-10-15', nationality: 'ایالات متحده', netWorthUsdBillions: 43.0, careerStartYear: 1990, investmentExperienceYears: 36, editorialRanks: { finance: 17 }, isInvestor: true,
  }),
  makePerson('steve-cohen', 'Steve Cohen', 'استیو کوهن', 'Chairman & CEO, Point72', 'رئیس پونت۷۲', 'بنیان‌گذار SAC Capital و Point72 با سابقه طولانی در معاملات سهام.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Growth Investing'], {
    birthDate: '1956-06-11', nationality: 'ایالات متحده', netWorthUsdBillions: 21.3, careerStartYear: 1978, editorialRanks: { finance: 18 }, isInvestor: true,
  }),
  makePerson('carl-icahn', 'Carl Icahn', 'کارل آیکان', 'Founder, Icahn Enterprises', 'بنیان‌گذار آیکان اینترپرایزز', 'سرمایه‌گذار کنشگر که دهه‌ها بر اصلاح ساختار هیئت‌مدیره شرکت‌ها تمرکز داشته است.', ['finance'], ['Investor'], ['Value Investing'], {
    birthDate: '1936-02-16', nationality: 'ایالات متحده', netWorthUsdBillions: 5.5, careerStartYear: 1961, editorialRanks: { finance: 19 }, isInvestor: true,
  }),
  makePerson('cliff-asness', 'Cliff Asness', 'کلیف اسنس', 'Co-Founder & CIO, AQR Capital', 'هم‌بنیان‌گذار AQR کپیتال', 'پژوهشگر سرمایه‌گذاری عاملی (Factor Investing) و مروج مومنتوم، ارزش و استراتژی‌های سیستماتیک.', ['finance'], ['Investor', 'Portfolio Manager', 'Researcher'], ['Quantitative Investing', 'Value Investing'], {
    birthDate: '1966-10-17', nationality: 'ایالات متحده', careerStartYear: 1994, editorialRanks: { finance: 20 }, isInvestor: true,
  }),
  makePerson('cathie-wood', 'Cathie Wood', 'کتی وود', 'Founder & CEO, ARK Invest', 'بنیان‌گذار و مدیرعامل آرک اینوست', 'مدافع سرمایه‌گذاری متمرکز در فناوری‌های تحول‌آفرین نظیر هوش مصنوعی، رباتیک، ژنومیک و رمزارزها.', ['finance', 'ai'], ['Investor', 'Portfolio Manager', 'CEO'], ['Growth Investing'], {
    organizations: [{ id: 'ark', name: 'ARK Invest', role: 'Founder & CEO', isCurrent: true }], birthDate: '1955-11-26', nationality: 'ایالات متحده', careerStartYear: 1977, editorialRanks: { finance: 21 }, isInvestor: true,
  }),
  makePerson('aswath-damodaran', 'Aswath Damodaran', 'اسوات داموداران', 'Professor of Finance, NYU Stern', 'استاد ارزش‌گذاری دانشگاه نیویورک', 'معروف به «رئیس ارزش‌گذاری» در وال‌استریت؛ نویسنده کتب مرجع ارزش‌گذاری شرکت‌ها و سهام فناوری.', ['finance'], ['Researcher', 'Economist'], ['Value Investing'], {
    birthDate: '1957-09-24', nationality: 'ایالات متحده / هند', careerStartYear: 1986, editorialRanks: { finance: 22 },
  }),
  makePerson('nassim-taleb', 'Nassim Nicholas Taleb', 'نسیم نیکولاس طالب', 'Author & Risk Scholar', 'نویسنده «قوی سیاه» و «ضدشکننده»', 'متفکر ریسک دم‌دار (Tail Risk)، احتمال و عدم قطعیت در بازارهای مالی و سیستم‌های پیچیده.', ['finance'], ['Researcher', 'Economist'], ['Macro Investing'], {
    birthDate: '1960-09-12', nationality: 'ایالات متحده / لبنان', careerStartYear: 1983, editorialRanks: { finance: 23 },
  }),
  makePerson('morgan-housel', 'Morgan Housel', 'مورگان هاوزل', 'Partner, Collaborative Fund & Author', 'نویسنده «روانشناسی پول» و شریک کالبوریتیو فاند', 'تحلیلگر رفتار مالی، تاریخچه بازارها و چگونگی تصمیم‌گیری بلندمدت سرمایه‌گذاران.', ['finance'], ['Investor', 'Researcher'], ['Long-term Investing'], {
    birthDate: '1984-01-01', nationality: 'ایالات متحده', careerStartYear: 2007, editorialRanks: { finance: 24 }, isInvestor: true,
  }),
  makePerson('michael-mauboussin', 'Michael Mauboussin', 'مایکل مابوسین', 'Head of Consilient Research, Counterpoint Global', 'رئیس پژوهش‌های کانسالینت در مورگان استنلی', 'متخصص نرخ بازده پایه، تخصیص سرمایه، مزیت رقابتی و پیوند فیزیک و زیست‌شناسی با مالی.', ['finance'], ['Researcher', 'Investor'], ['Value Investing'], {
    nationality: 'ایالات متحده', careerStartYear: 1986, editorialRanks: { finance: 25 },
  }),
  makePerson('larry-fink', 'Larry Fink', 'لری فینک', 'Chairman & CEO, BlackRock', 'رئیس هیئت‌مدیره و مدیرعامل بلک‌راک', 'مدیر بزرگ‌ترین نهاد مدیریت دارایی جهان و تاثیرگذار در بازارهای سرمایه، ETF و انرژی.', ['finance'], ['CEO', 'Investor'], ['Long-term Investing'], {
    birthDate: '1952-11-02', nationality: 'ایالات متحده', netWorthUsdBillions: 1.2, careerStartYear: 1976, editorialRanks: { finance: 26 },
  }),
  makePerson('jamie-dimon', 'Jamie Dimon', 'جیمی دایمون', 'Chairman & CEO, JPMorgan Chase', 'رئیس هیئت‌مدیره و مدیرعامل جی‌پی مورگان چیس', 'رهبر باسابقه نظام بانکی آمریکا و نویسنده نامه‌های سالانه درباره اقتصاد، اعتبار و ریسک ژئوپلیتیک.', ['finance'], ['CEO'], ['Macro Investing'], {
    birthDate: '1956-03-13', nationality: 'ایالات متحده', netWorthUsdBillions: 2.3, careerStartYear: 1982, editorialRanks: { finance: 27 },
  }),
  makePerson('mohamed-el-erian', 'Mohamed El-Erian', 'محمد العریان', 'Chief Economic Advisor, Allianz', 'مشاور ارشد اقتصادی آلیانز', 'اقتصاددان کلان و مدیرعامل پیشین پیمکو با تحلیل‌های منظم درباره فدرال رزرو و اقتصاد جهانی.', ['finance'], ['Economist', 'Investor'], ['Macro Investing'], {
    birthDate: '1958-08-19', nationality: 'مصر / ایالات متحده', careerStartYear: 1983, editorialRanks: { finance: 28 },
  }),
  makePerson('jerome-powell', 'Jerome Powell', 'جروم پاول', 'Chair of the Federal Reserve', 'رئیس بانک مرکزی آمریکا (فدرال رزرو)', 'سیاست‌گذار ارشد نرخ بهره، ترازنامه پولی و کنترل تورم در اقتصاد آمریکا.', ['finance'], ['Economist'], ['Macro Investing'], {
    birthDate: '1953-02-04', nationality: 'ایالات متحده', careerStartYear: 1979, editorialRanks: { finance: 29 },
  }),
  makePerson('george-soros', 'George Soros', 'جورج سوروس', 'Founder, Soros Fund Management', 'بنیان‌گذار صندوق سوروس', 'معامله‌گر کلان و مبدع نظریه بازتاب‌پذیری (Reflexivity) در بازارهای مالی.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Macro Investing'], {
    birthDate: '1930-08-12', nationality: 'ایالات متحده / مجارستان', netWorthUsdBillions: 7.2, careerStartYear: 1956, editorialRanks: { finance: 30 }, isInvestor: true,
  }),
  makePerson('ben-carlson', 'Ben Carlson', 'بن کارلسون', 'Director of Institutional Asset Management, Ritholtz', 'مدیر دارایی سازمانی ریتولتز و نویسنده', 'نویسنده وبلاگ «A Wealth of Common Sense» در تحلیل رفتاری و تاریخی بازار سرمایه.', ['finance'], ['Portfolio Manager', 'Researcher'], ['Long-term Investing'], {
    nationality: 'ایالات متحده', careerStartYear: 2006, editorialRanks: { finance: 31 },
  }),
  makePerson('barry-ritholtz', 'Barry Ritholtz', 'بری ریتولتز', 'Co-Founder & CIO, Ritholtz Wealth Management', 'هم‌بنیان‌گذار ریتولتز ولث منیجمنت', 'تحلیلگر بازارها و میزبان پادکست Masters in Business.', ['finance'], ['Investor', 'Portfolio Manager'], ['Long-term Investing'], {
    birthDate: '1961-10-20', nationality: 'ایالات متحده', careerStartYear: 1995, editorialRanks: { finance: 32 },
  }),
  makePerson('ian-cassel', 'Ian Cassel', 'ایان کسل', 'Founder, MicroCapClub', 'بنیان‌گذار میکروکپ کلاب', 'سرمایه‌گذار متخصص در شرکت‌های بسیار کوچک (Micro-Cap) با تمرکز بر کشف زودهنگام کسب‌وکارهای سودآور.', ['finance'], ['Investor'], ['Micro-cap Investing', 'Value Investing'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 33 }, isInvestor: true,
  }),
  makePerson('guy-spier', 'Guy Spier', 'گای اسپایر', 'Managing Partner, Aquamarine Fund', 'شریک مدیر صندوق آکوامارین', 'سرمایه‌گذار ارزشی و نویسنده کتاب «آموزش یک سرمایه‌گذار ارزشی».', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing'], {
    communities: ['مکتب سرمایه‌گذاری ارزشی'], birthDate: '1966-02-04', nationality: 'سوئیس / آفریقای جنوبی', careerStartYear: 1997, editorialRanks: { finance: 34 }, isInvestor: true,
  }),
  makePerson('francois-rochon', 'François Rochon', 'فرانسوا روشون', 'Founder, Giverny Capital', 'بنیان‌گذار ژیورنی کپیتال', 'مدیر سرمایه کانادایی متمرکز بر شرکت‌های با بازده بالا بر سرمایه در افق بلندمدت.', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing', 'Long-term Investing'], {
    nationality: 'کانادا', careerStartYear: 1993, editorialRanks: { finance: 35 }, isInvestor: true,
  }),
  makePerson('chris-mayer', 'Chris Mayer', 'کریس مایر', 'Portfolio Manager, Woodlock House', 'مدیر پرتفوی وودلاک هاوس و نویسنده «۱۰۰بگرها»', 'پژوهشگر شرکت‌هایی که بازده ۱۰۰ برابری در بلندمدت ایجاد کرده‌اند.', ['finance'], ['Investor', 'Portfolio Manager'], ['Long-term Investing', 'Value Investing'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 36 }, isInvestor: true,
  }),
  makePerson('chuck-akre', 'Chuck Akre', 'چاک آکر', 'Founder, Akre Capital Management', 'بنیان‌گذار آکر کپیتال', 'مبدع مدل «صندلی سه پایه»: کسب‌وکار فوق‌العاده، مدیریت باصداقت و ظرفیت بازسرمایه‌گذاری مجدد.', ['finance'], ['Investor', 'Portfolio Manager'], ['Long-term Investing', 'Growth Investing'], {
    birthDate: '1943-01-01', nationality: 'ایالات متحده', careerStartYear: 1968, editorialRanks: { finance: 37 }, isInvestor: true,
  }),
  makePerson('terry-smith', 'Terry Smith', 'تری اسمیت', 'Founder & CEO, Fundsmith', 'بنیان‌گذار و مدیرعامل فانداسمیت', 'سرمایه‌گذار بریتانیایی با فلسفه «شرکت خوب بخر، گران نخر، هیچ کاری نکن».', ['finance'], ['Investor', 'Portfolio Manager'], ['Long-term Investing', 'Value Investing'], {
    birthDate: '1953-05-15', nationality: 'بریتانیا', careerStartYear: 1974, editorialRanks: { finance: 38 }, isInvestor: true,
  }),
  makePerson('dev-kantesaria', 'Dev Kantesaria', 'دو کانتساریا', 'Managing Partner, Valley Forge Capital', 'شریک مدیر ولی فورج کپیتال', 'سرمایه‌گذار متمرکز بر انحصارهای نرم با بازده سرمایه بسیار بالا.', ['finance'], ['Investor', 'Portfolio Manager'], ['Long-term Investing'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 39 }, isInvestor: true,
  }),
  makePerson('nick-sleep', 'Nick Sleep', 'نیک اسلیپ', 'Co-Founder, Nomad Investment Partnership', 'هم‌بنیان‌گذار صندوق نومد', 'مبدع مفهوم «اقتصاد مقیاس به اشتراک گذاشته‌شده» (Scale Economies Shared) در تحلیل آمازون و کاستکو.', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing', 'Long-term Investing'], {
    nationality: 'بریتانیا', careerStartYear: 2001, editorialRanks: { finance: 40 }, isInvestor: true,
  }),
  makePerson('michael-saylor', 'Michael Saylor', 'مایکل سیلور', 'Executive Chairman, MicroStrategy', 'رئیس اجرایی مایکرواستراتژی', 'پیشگام تبدیل خزانه شرکتی به استاندارد بیت‌کوین در بازار سهام آمریکا.', ['finance', 'technology'], ['Founder', 'CEO', 'Investor'], ['Macro Investing'], {
    birthDate: '1965-02-04', nationality: 'ایالات متحده', netWorthUsdBillions: 8.5, careerStartYear: 1989, editorialRanks: { finance: 41 },
  }),
  makePerson('lyn-alden', 'Lyn Alden', 'لین آلدن', 'Founder, Lyn Alden Investment Strategy', 'بنیان‌گذار استراتژی سرمایه‌گذاری لین آلدن', 'مهندس و تحلیلگر اقتصاد کلان، نقدینگی جهانی و ساختار پولی بیت‌کوین.', ['finance'], ['Researcher', 'Economist'], ['Macro Investing'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 42 },
  }),

  // === AI LEADERS & RESEARCHERS ===
  makePerson('daniela-amodei', 'Daniela Amodei', 'دانیلا آمودئی', 'Co-Founder & President, Anthropic', 'هم‌بنیان‌گذار و رئیس آنتروپیک', 'هم‌بنیان‌گذار آنتروپیک با تمرکز بر راهبرد سازمانی، استقرار ایمن و همکاری‌های صنعتی.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    organizations: [{ id: 'anthropic', name: 'Anthropic', role: 'Co-Founder & President', isCurrent: true }], nationality: 'ایالات متحده', careerStartYear: 2013, editorialRanks: { ai: 10 },
  }),
  makePerson('yoshua-bengio', 'Yoshua Bengio', 'یوشوا بنجیو', 'Professor & Scientific Director, Mila', 'مدیر علمی میلا و برنده جایزه تورینگ', 'پژوهشگر پیشرو در یادگیری عمیق و حکمرانی بین‌المللی ایمنی هوش مصنوعی.', ['ai'], ['Researcher'], [], {
    communities: ['پیشگامان هوش مصنوعی پیشرفته'], birthDate: '1964-03-05', nationality: 'کانادا / فرانسه', careerStartYear: 1993, editorialRanks: { ai: 12 },
  }),
  makePerson('fei-fei-li', 'Fei-Fei Li', 'فی‌فی لی', 'Co-Director, Stanford HAI & Founder, World Labs', 'هم‌مدیر HAI استنفورد و بنیان‌گذار ورلد لبز', 'خالق دیتاست ImageNet و پیشگام بینایی ماشین و هوش فضایی.', ['ai', 'startups'], ['Researcher', 'Founder'], [], {
    birthDate: '1976-07-03', nationality: 'ایالات متحده / چین', careerStartYear: 2005, editorialRanks: { ai: 13 },
  }),
  makePerson('andrew-ng', 'Andrew Ng', 'اندرو انگ', 'Founder, DeepLearning.AI & Managing General Partner, AI Fund', 'بنیان‌گذار دیپ‌لرنینگ‌ای‌آی', 'هم‌بنیان‌گذار کورسرا و گوگل برین و مروج جریان‌های کاری ایجنتیک (Agentic Workflows).', ['ai', 'startups'], ['Researcher', 'Founder', 'Investor'], ['Venture Capital'], {
    birthDate: '1976-04-18', nationality: 'ایالات متحده / بریتانیا', careerStartYear: 2002, editorialRanks: { ai: 14 },
  }),
  makePerson('greg-brockman', 'Greg Brockman', 'گرگ براکمن', 'Co-Founder & President, OpenAI', 'هم‌بنیان‌گذار و رئیس اوپن‌ای‌آی', 'هم‌بنیان‌گذار OpenAI و مدیر فنی پیشین استرایپ.', ['ai', 'startups'], ['Founder'], [], {
    organizations: [{ id: 'openai', name: 'OpenAI', role: 'Co-Founder & President', isCurrent: true }], birthDate: '1988-11-29', nationality: 'ایالات متحده', careerStartYear: 2010, editorialRanks: { ai: 15 },
  }),
  makePerson('mira-murati', 'Mira Murati', 'میرا موراتی', 'Founder, Thinking Machines Lab; Former CTO, OpenAI', 'بنیان‌گذار تینکینگ ماشینز لب و مدیر فنی پیشین OpenAI', 'مهندس مکانیک و رهبر محصول و پژوهش در عرضه مدل‌های چندوجهی.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    birthDate: '1988-12-16', nationality: 'آلبانی / ایالات متحده', careerStartYear: 2013, editorialRanks: { ai: 17 },
  }),
  makePerson('mustafa-suleyman', 'Mustafa Suleyman', 'مصطفی سلیمان', 'CEO, Microsoft AI', 'مدیرعامل بخش AI مایکروسافت', 'هم‌بنیان‌گذار دیپ‌مایند و اینفلکشن AI و نویسنده کتاب «موج پیش‌رو».', ['ai', 'technology'], ['Founder', 'CEO'], [], {
    organizations: [
      { id: 'microsoft', name: 'Microsoft', role: 'CEO of Microsoft AI', isCurrent: true },
      { id: 'deepmind', name: 'DeepMind', role: 'Co-Founder (Former)', isCurrent: false },
    ],
    birthDate: '1984-08-01', nationality: 'بریتانیا', careerStartYear: 2010, editorialRanks: { ai: 18 },
  }),
  makePerson('arthur-mensch', 'Arthur Mensch', 'آرتور منش', 'Co-Founder & CEO, Mistral AI', 'هم‌بنیان‌گذار و مدیرعامل میسترال AI', 'پژوهشگر پیشین دیپ‌مایند و رهبر آزمایشگاه پیشرو هوش مصنوعی باز و کارآمد در اروپا.', ['ai', 'startups'], ['Researcher', 'Founder', 'CEO'], [], {
    birthDate: '1992-07-17', nationality: 'فرانسه', careerStartYear: 2018, editorialRanks: { ai: 19 },
  }),
  makePerson('clem-delangue', 'Clément Delangue', 'کلمان دلانگ', 'Co-Founder & CEO, Hugging Face', 'هم‌بنیان‌گذار و مدیرعامل هاگینگ فیس', 'حامی اکوسیستم متن‌باز و دموکراتیزه‌سازی دسترسی به مدل‌ها و داده‌های یادگیری ماشین.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    organizations: [{ id: 'huggingface', name: 'Hugging Face', role: 'Co-Founder & CEO', isCurrent: true }], nationality: 'فرانسه', careerStartYear: 2012, editorialRanks: { ai: 20 },
  }),
  makePerson('jeff-dean', 'Jeff Dean', 'جف دین', 'Chief Scientist, Google DeepMind & Google Research', 'دانشمند ارشد گوگل', 'معمار سیستم‌های توزیع‌شده MapReduce، Bigtable، TensorFlow و رهبر فنی پژوهش‌های هوش مصنوعی گوگل.', ['ai', 'technology'], ['Researcher'], [], {
    organizations: [{ id: 'deepmind', name: 'Google DeepMind', role: 'Chief Scientist', isCurrent: true }], birthDate: '1968-07-19', nationality: 'ایالات متحده', careerStartYear: 1990, editorialRanks: { ai: 21 },
  }),
  makePerson('noam-shazeer', 'Noam Shazeer', 'نوآم شزیر', 'Co-Lead of Gemini, Google DeepMind', 'هم‌بنیان‌گذار کاراکتر AI و از پدیدآورندگان معماری Transformer', 'از نویسندگان مقاله بنیادین Attention Is All You Need و متخصص معماری‌های مقیاس‌پذیر.', ['ai'], ['Researcher', 'Founder'], [], {
    organizations: [{ id: 'deepmind', name: 'Google DeepMind', role: 'Co-Lead', isCurrent: true }], nationality: 'ایالات متحده', careerStartYear: 2000, editorialRanks: { ai: 22 },
  }),
  makePerson('percy-liang', 'Percy Liang', 'پرسی لیانگ', 'Director, Stanford CRFM', 'استاد استنفورد و مدیر مرکز پژوهش مدل‌های بنیادی', 'مبدع چارچوب ارزیابی جامع HELM و پژوهشگر شفافیت و پایداری مدل‌های بنیادی.', ['ai'], ['Researcher'], [], {
    nationality: 'ایالات متحده', careerStartYear: 2011, editorialRanks: { ai: 23 },
  }),
  makePerson('christopher-manning', 'Christopher Manning', 'کریستوفر منینگ', 'Director, Stanford AI Lab', 'مدیر آزمایشگاه هوش مصنوعی استنفورد', 'پژوهشگر پیشگام پردازش زبان طبیعی (NLP) و مدل‌های زبانی.', ['ai'], ['Researcher'], [], {
    birthDate: '1965-09-18', nationality: 'استرالیا / ایالات متحده', careerStartYear: 1994, editorialRanks: { ai: 24 },
  }),
  makePerson('sebastian-thrun', 'Sebastian Thrun', 'سباستین ترون', 'Founder, Kitty Hawk & Udacity; Former Google X', 'بنیان‌گذار گوگل ایکس و یوداسیتی', 'پیشگام خودروهای خودران و آموزش آنلاین تخصصی.', ['ai', 'startups'], ['Researcher', 'Founder'], [], {
    birthDate: '1967-05-14', nationality: 'آلمان / ایالات متحده', careerStartYear: 1995, editorialRanks: { ai: 25 },
  }),
  makePerson('daphne-koller', 'Daphne Koller', 'دافنه کولر', 'Founder & CEO, insitro; Co-Founder, Coursera', 'بنیان‌گذار اینسیترو و هم‌بنیان‌گذار کورسرا', 'پیشگام یادگیری ماشین در کشف دارو و زیست‌شناسی محاسباتی.', ['ai', 'startups'], ['Researcher', 'Founder', 'CEO'], [], {
    birthDate: '1968-08-27', nationality: 'اسرائیل / ایالات متحده', careerStartYear: 1995, editorialRanks: { ai: 26 },
  }),
  makePerson('john-carmack', 'John Carmack', 'جان کارمک', 'Founder, Keen Technologies', 'بنیان‌گذار کین تکنولوژیز و پیشگام گرافیک سه‌بعدی', 'مهندس افسانه‌ای نرم‌افزار و پژوهشگر معماری‌های هوش مصنوعی عمومی.', ['ai', 'technology'], ['Researcher', 'Founder'], [], {
    birthDate: '1970-08-20', nationality: 'ایالات متحده', careerStartYear: 1990, editorialRanks: { ai: 27 },
  }),
  makePerson('satya-nadella', 'Satya Nadella', 'ساتیا نادلا', 'Chairman & CEO, Microsoft', 'رئیس هیئت‌مدیره و مدیرعامل مایکروسافت', 'رهبر تحول ابری و سرمایه‌گذاری راهبردی مایکروسافت در اکوسیستم هوش مصنوعی سازمانی.', ['ai', 'technology', 'finance'], ['CEO'], [], {
    organizations: [{ id: 'microsoft', name: 'Microsoft', role: 'Chairman & CEO', isCurrent: true }], birthDate: '1967-08-19', nationality: 'ایالات متحده / هند', netWorthUsdBillions: 1.1, careerStartYear: 1992, editorialRanks: { ai: 28, technology: 3 },
  }),
  makePerson('sundar-pichai', 'Sundar Pichai', 'ساندار پیچای', 'CEO, Alphabet & Google', 'مدیرعامل آلفابت و گوگل', 'رهبر استراتژی «اول هوش مصنوعی» گوگل در جستجو، اندروید، دیپ‌مایند و زیرساخت TPU.', ['ai', 'technology'], ['CEO'], [], {
    organizations: [{ id: 'deepmind', name: 'Google DeepMind / Alphabet', role: 'CEO of Alphabet', isCurrent: true }], birthDate: '1972-06-10', nationality: 'ایالات متحده / هند', netWorthUsdBillions: 1.0, careerStartYear: 2004, editorialRanks: { ai: 29, technology: 8 },
  }),
  makePerson('lisa-su', 'Lisa Su', 'لیزا سو', 'Chair & CEO, AMD', 'رئیس و مدیرعامل AMD', 'مهندس نیمه‌هادی که AMD را به رقیب جدی در بازار پردازنده‌های مرکزی و شتاب‌دهنده‌های AI تبدیل کرد.', ['ai', 'technology'], ['CEO'], [], {
    birthDate: '1969-11-07', nationality: 'ایالات متحده / تایوان', netWorthUsdBillions: 1.1, careerStartYear: 1994, editorialRanks: { ai: 30, technology: 9 },
  }),
  makePerson('mark-zuckerberg', 'Mark Zuckerberg', 'مارک زاکربرگ', 'Founder & CEO, Meta', 'بنیان‌گذار و مدیرعامل متا', 'رهبر متا و حامی استراتژی وزن‌های باز در مدل‌های لاما (Llama).', ['ai', 'startups', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1984-05-14', nationality: 'ایالات متحده', netWorthUsdBillions: 205.0, careerStartYear: 2004, editorialRanks: { ai: 31, startups: 9 },
  }),
  makePerson('tim-cook', 'Tim Cook', 'تیم کوک', 'CEO, Apple', 'مدیرعامل اپل', 'معمار زنجیره تامین جهانی اپل و استراتژی پردازش خصوصی هوش مصنوعی روی دستگاه.', ['technology', 'ai'], ['CEO'], [], {
    birthDate: '1960-11-01', nationality: 'ایالات متحده', netWorthUsdBillions: 2.2, careerStartYear: 1982, editorialRanks: { technology: 10 },
  }),
  makePerson('francois-chollet', 'François Chollet', 'فرانسوا شوله', 'Creator of Keras & ARC-AGI', 'خالق کراس و بنچمارک استدلال ARC-AGI', 'پژوهشگر تعمیم‌پذیری و استدلال انتزاعی در هوش مصنوعی.', ['ai'], ['Researcher'], [], {
    birthDate: '1989-10-20', nationality: 'فرانسه', careerStartYear: 2015, editorialRanks: { ai: 32 },
  }),
  makePerson('jim-fan', 'Jim Fan', 'جیم فن', 'Senior Research Manager, NVIDIA GEAR', 'پژوهشگر ارشد رباتیک و عامل‌های مجسم در انویدیا', 'رهبر پروژه‌های Foundation Agents و هوش مصنوعی مجسم (Embodied AI) در انویدیا.', ['ai'], ['Researcher'], [], {
    organizations: [{ id: 'nvidia', name: 'NVIDIA', role: 'Director of AI / GEAR Lead', isCurrent: true }], nationality: 'چین / ایالات متحده', editorialRanks: { ai: 33 },
  }),
  makePerson('aidan-gomez', 'Aidan Gomez', 'ایدن گومز', 'Co-Founder & CEO, Cohere', 'هم‌بنیان‌گذار و مدیرعامل کوهیر', 'از هم‌نویسندگان مقاله Transformer و متمرکز بر مدل‌های زبانی سازمانی.', ['ai', 'startups'], ['Researcher', 'Founder', 'CEO'], [], {
    birthDate: '1996-01-01', nationality: 'کانادا', careerStartYear: 2017, editorialRanks: { ai: 34 },
  }),
  makePerson('liang-wenfeng', 'Liang Wenfeng', 'لیانگ ون‌فنگ', 'Founder, DeepSeek', 'بنیان‌گذار دیپ‌سیک', 'بنیان‌گذار آزمایشگاه DeepSeek با تمرکز بر بهره‌وری محاسباتی و آموزش مدل‌های باز.', ['ai', 'finance'], ['Founder', 'Researcher'], ['Quantitative Investing'], {
    birthDate: '1985-01-01', nationality: 'چین', careerStartYear: 2015, editorialRanks: { ai: 35 },
  }),
  makePerson('oriol-vinyals', 'Oriol Vinyals', 'اوریول وینیالز', 'VP of Research, Google DeepMind', 'معاون پژوهش گوگل دیپ‌مایند و هم‌رهبر جمنای', 'پژوهشگر پیشگام seq2seq، AlphaStar و مدل‌های چندوجهی.', ['ai'], ['Researcher'], [], {
    organizations: [{ id: 'deepmind', name: 'Google DeepMind', role: 'VP of Research', isCurrent: true }], birthDate: '1983-01-01', nationality: 'اسپانیا', editorialRanks: { ai: 36 },
  }),
  makePerson('richard-sutton', 'Richard Sutton', 'ریچارد ساتن', 'Professor & Pioneer of Reinforcement Learning', 'پیشگام یادگیری تقویتی و برنده جایزه تورینگ', 'نویسنده «درس تلخ» (The Bitter Lesson) درباره برتری روش‌های مقیاس‌پذیر با افزایش توان محاسباتی.', ['ai'], ['Researcher'], [], {
    birthDate: '1957-01-01', nationality: 'کانادا / ایالات متحده', careerStartYear: 1984, editorialRanks: { ai: 37 },
  }),
  makePerson('jurgen-schmidhuber', 'Jürgen Schmidhuber', 'یورگن اشمیدهوبر', 'Co-Creator of LSTM', 'هم‌خالق شبکه‌های حافظه کوتاه‌مدت-بلندمدت (LSTM)', 'پژوهشگر یادگیری عمیق و هوش مصنوعی خودبهبودگر.', ['ai'], ['Researcher'], [], {
    birthDate: '1963-01-17', nationality: 'آلمان', careerStartYear: 1987, editorialRanks: { ai: 38 },
  }),
  makePerson('aravind-srinivas', 'Aravind Srinivas', 'آراویند سرینیواس', 'Co-Founder & CEO, Perplexity AI', 'هم‌بنیان‌گذار و مدیرعامل پرپلکسیتی', 'پیشگام موتورهای پاسخ‌گویی مبتنی بر استناد و جستجوی هوشمند.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    nationality: 'هند / ایالات متحده', careerStartYear: 2021, editorialRanks: { ai: 39, startups: 25 },
  }),
  makePerson('nat-friedman', 'Nat Friedman', 'نت فریدمن', 'Investor & Former CEO, GitHub', 'سرمایه‌گذار AI و مدیرعامل پیشین گیت‌هاب', 'سرمایه‌گذار پروژه‌های زیرساختی هوش مصنوعی، متن‌باز و هم‌بنیان‌گذار برنامه AI Grant.', ['ai', 'startups'], ['Investor', 'CEO'], ['Venture Capital'], {
    birthDate: '1977-08-06', nationality: 'ایالات متحده', careerStartYear: 1999, editorialRanks: { ai: 40, startups: 18 }, isInvestor: true,
  }),
  makePerson('daniel-gross', 'Daniel Gross', 'دنیل گروس', 'Investor & Co-Founder, Safe Superintelligence', 'سرمایه‌گذار و هم‌بنیان‌گذار SSI', 'شریک پیشین Y Combinator و بنیان‌گذار خوشه محاسباتی Andromeda و صندوق Pioneer.', ['ai', 'startups'], ['Investor', 'Founder'], ['Venture Capital'], {
    birthDate: '1991-06-19', nationality: 'اسرائیل / ایالات متحده', careerStartYear: 2010, editorialRanks: { ai: 41, startups: 19 }, isInvestor: true,
  }),
  makePerson('dylan-patel', 'Dylan Patel', 'دیلن پاتل', 'Founder & Chief Analyst, SemiAnalysis', 'بنیان‌گذار و تحلیلگر ارشد سمی‌آنالیز', 'تحلیلگر تخصصی زنجیره تامین نیمه‌هادی، تراشه‌های AI، HBM و مراکز داده.', ['ai', 'finance'], ['Researcher'], [], {
    nationality: 'ایالات متحده', editorialRanks: { ai: 42 },
  }),
  makePerson('shane-legg', 'Shane Legg', 'شین لگ', 'Co-Founder & Chief AGI Scientist, Google DeepMind', 'هم‌بنیان‌گذار و دانشمند ارشد AGI در دیپ‌مایند', 'هم‌بنیان‌گذار دیپ‌مایند و پژوهشگر تعریف رسمی هوش عمومی مصنوعی.', ['ai'], ['Researcher', 'Founder'], [], {
    organizations: [{ id: 'deepmind', name: 'Google DeepMind', role: 'Co-Founder & Chief AGI Scientist', isCurrent: true }], birthDate: '1973-01-01', nationality: 'نیوزیلند', editorialRanks: { ai: 43 },
  }),
  makePerson('chris-olah', 'Chris Olah', 'کریس اولا', 'Co-Founder, Anthropic', 'هم‌بنیان‌گذار آنتروپیک و پیشگام تفسیرپذیری مکانیکی', 'رهبر پژوهش‌های فهم ساختار درونی شبکه‌های عصبی.', ['ai'], ['Researcher', 'Founder'], [], {
    organizations: [{ id: 'anthropic', name: 'Anthropic', role: 'Co-Founder', isCurrent: true }], nationality: 'کانادا', editorialRanks: { ai: 44 },
  }),

  // === STARTUPS & VENTURE CAPITAL ===
  makePerson('ben-horowitz', 'Ben Horowitz', 'بن هوروویتز', 'Co-Founder, Andreessen Horowitz', 'هم‌بنیان‌گذار اندرسن هوروویتز', 'نویسنده کتاب «سختی کارهای سخت» و مدیر اجرایی با تجربه ساخت و فروش Opsware.', ['startups'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    organizations: [{ id: 'a16z', name: 'Andreessen Horowitz', role: 'Co-Founder', isCurrent: true }], birthDate: '1966-06-13', nationality: 'ایالات متحده', netWorthUsdBillions: 1.5, careerStartYear: 1990, editorialRanks: { startups: 10 }, isInvestor: true,
  }),
  makePerson('jessica-livingston', 'Jessica Livingston', 'جسیکا لیوینگستون', 'Co-Founder, Y Combinator', 'هم‌بنیان‌گذار وای کامبینیتر', 'معمار فرهنگ جامعه‌محور YC و نویسنده «بنیان‌گذاران در حال کار».', ['startups'], ['Founder', 'Investor'], ['Venture Capital'], {
    communities: ['اکوسیستم وای کامبینیتر'], organizations: [{ id: 'yc', name: 'Y Combinator', role: 'Co-Founder', isCurrent: true }], birthDate: '1971-04-01', nationality: 'ایالات متحده', careerStartYear: 2005, editorialRanks: { startups: 11 }, isInvestor: true,
  }),
  makePerson('garry-tan', 'Garry Tan', 'گری تن', 'President & CEO, Y Combinator', 'رئیس و مدیرعامل وای کامبینیتر', 'هم‌بنیان‌گذار Initialized Capital و مدیر فعلی شتاب‌دهنده YC.', ['startups'], ['CEO', 'Venture Capitalist'], ['Venture Capital'], {
    communities: ['اکوسیستم وای کامبینیتر'], organizations: [{ id: 'yc', name: 'Y Combinator', role: 'President & CEO', isCurrent: true }], birthDate: '1981-03-31', nationality: 'ایالات متحده', careerStartYear: 2003, editorialRanks: { startups: 12 }, isInvestor: true,
  }),
  makePerson('michael-seibel', 'Michael Seibel', 'مایکل سایبل', 'Managing Director, Y Combinator', 'شریک ارشد وای کامبینیتر و هم‌بنیان‌گذار Twitch', 'مربی هزاران بنیان‌گذار مرحله اولیه در ساخت محصول حداقلی و رشد اولیه.', ['startups'], ['Founder', 'Investor'], ['Venture Capital'], {
    communities: ['اکوسیستم وای کامبینیتر'], organizations: [{ id: 'yc', name: 'Y Combinator', role: 'Managing Director', isCurrent: true }], birthDate: '1982-10-07', nationality: 'ایالات متحده', careerStartYear: 2007, editorialRanks: { startups: 13 }, isInvestor: true,
  }),
  makePerson('vinod-khosla', 'Vinod Khosla', 'وینود خوسلا', 'Founder, Khosla Ventures', 'بنیان‌گذار خوسلا ونچرز و هم‌بنیان‌گذار سان مایکروسیستمز', 'سرمایه‌گذار جسور در انرژی پاک، زیست‌فناوری، هوش مصنوعی و فناوری‌های پرریسک.', ['startups', 'ai'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    birthDate: '1955-01-28', nationality: 'ایالات متحده / هند', netWorthUsdBillions: 7.4, careerStartYear: 1982, editorialRanks: { startups: 14 }, isInvestor: true,
  }),
  makePerson('bill-gurley', 'Bill Gurley', 'بیل گرلی', 'General Partner, Benchmark', 'شریک ارشد بنچمارک', 'سرمایه‌گذار اولیه Uber، Zillow و OpenTable و تحلیلگر بازارهای دونفره و انضباط سرمایه.', ['startups', 'finance'], ['Venture Capitalist'], ['Venture Capital'], {
    birthDate: '1966-05-10', nationality: 'ایالات متحده', careerStartYear: 1993, editorialRanks: { startups: 15 }, isInvestor: true,
  }),
  makePerson('brad-feld', 'Brad Feld', 'برد فلد', 'Co-Founder, Foundry Group & Techstars', 'هم‌بنیان‌گذار فاندری گروپ و تک‌استارز', 'نویسنده کتاب مرجع «تامین مالی خطرپذیر» (Venture Deals) و تحلیلگر اکوسیستم‌های استارتاپی.', ['startups'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    birthDate: '1965-12-01', nationality: 'ایالات متحده', careerStartYear: 1987, editorialRanks: { startups: 16 }, isInvestor: true,
  }),
  makePerson('fred-wilson', 'Fred Wilson', 'فرد ویلسون', 'Co-Founder, Union Square Ventures', 'هم‌بنیان‌گذار یونیون اسکوئر ونچرز', 'سرمایه‌گذار اولیه توییتر، تامبلر، کوین‌بیس و نویسنده یکی از قدیمی‌ترین وبلاگ‌های VC.', ['startups', 'finance'], ['Venture Capitalist'], ['Venture Capital'], {
    birthDate: '1961-08-20', nationality: 'ایالات متحده', careerStartYear: 1987, editorialRanks: { startups: 17 }, isInvestor: true,
  }),
  makePerson('roelof-botha', 'Roelof Botha', 'رولوف بوتا', 'Managing Partner, Sequoia Capital', 'شریک مدیر سکویا کپیتال', 'مدیر مالی پیشین پی‌پال و راهبر سرمایه‌گذاری‌های سکویا در یوتیوب، اسکوئر و مونگودی‌بی.', ['startups', 'finance'], ['Venture Capitalist'], ['Venture Capital'], {
    organizations: [{ id: 'sequoia', name: 'Sequoia Capital', role: 'Steward / Managing Partner', isCurrent: true }], birthDate: '1973-09-19', nationality: 'آفریقای جنوبی / ایالات متحده', careerStartYear: 2000, editorialRanks: { startups: 20 }, isInvestor: true,
  }),
  makePerson('doug-leone', 'Doug Leone', 'داگ لئونه', 'Global Managing Partner Emeritus, Sequoia Capital', 'شریک باسابقه سکویا کپیتال', 'از معماران توسعه جهانی سکویا کپیتال و پرورش بنیان‌گذاران شرکت‌های بزرگ سازمانی.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    organizations: [{ id: 'sequoia', name: 'Sequoia Capital', role: 'Partner', isCurrent: true }], birthDate: '1957-07-04', nationality: 'ایالات متحده / ایتالیا', netWorthUsdBillions: 8.6, careerStartYear: 1988, editorialRanks: { startups: 21 }, isInvestor: true,
  }),
  makePerson('michael-moritz', 'Michael Moritz', 'مایکل موریتز', 'Former Partner, Sequoia Capital', 'شریک باسابقه پیشین سکویا کپیتال', 'سرمایه‌گذار اولیه گوگل، یاهو، پی‌پال و استرایپ.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    organizations: [{ id: 'sequoia', name: 'Sequoia Capital', role: 'Former Partner', isCurrent: false }], birthDate: '1954-09-12', nationality: 'بریتانیا', netWorthUsdBillions: 6.2, careerStartYear: 1986, editorialRanks: { startups: 22 }, isInvestor: true,
  }),
  makePerson('alfred-lin', 'Alfred Lin', 'آلفرد لین', 'Partner, Sequoia Capital', 'شریک سکویا کپیتال', 'مدیر عملیاتی پیشین Zappos و سرمایه‌گذار Airbnb، DoorDash و OpenAI.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    organizations: [{ id: 'sequoia', name: 'Sequoia Capital', role: 'Partner', isCurrent: true }], birthDate: '1972-01-01', nationality: 'ایالات متحده / تایوان', careerStartYear: 1996, editorialRanks: { startups: 23 }, isInvestor: true,
  }),
  makePerson('sarah-guo', 'Sarah Guo', 'سارا گوئو', 'Founder, Conviction', 'بنیان‌گذار صندوق کانویکشن', 'سرمایه‌گذار متمرکز بر استارتاپ‌های نرم‌افزاری و بومی هوش مصنوعی (AI-native).', ['startups', 'ai'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    nationality: 'ایالات متحده', careerStartYear: 2013, editorialRanks: { startups: 24 }, isInvestor: true,
  }),
  makePerson('elad-gil', 'Elad Gil', 'الاد گیل', 'Solo GP & Author, High Growth Handbook', 'سرمایه‌گذار مستقل و نویسنده راهنمای رشد سریع', 'سرمایه‌گذار مرحله رشد در Stripe، Airbnb، Figma، Perplexity و Harvey.', ['startups', 'ai'], ['Investor', 'Venture Capitalist'], ['Venture Capital', 'Growth Investing'], {
    nationality: 'ایالات متحده', careerStartYear: 2004, editorialRanks: { startups: 26 }, isInvestor: true,
  }),
  makePerson('naval-ravikant', 'Naval Ravikant', 'ناوال راویکانت', 'Co-Founder, AngelList', 'هم‌بنیان‌گذار انجل‌لیست و متفکر ثروت‌سازی', 'مروج مفهوم اهرم‌های بدون مجوز (کد و رسانه)، سرمایه مشخص و کارآفرینی مستقل.', ['startups', 'finance'], ['Founder', 'Investor'], ['Venture Capital'], {
    birthDate: '1974-11-05', nationality: 'ایالات متحده / هند', careerStartYear: 1999, editorialRanks: { startups: 27 }, isInvestor: true,
  }),
  makePerson('balaji-srinivasan', 'Balaji Srinivasan', 'بالاجی سرینیواسان', 'Author & Former CTO, Coinbase', 'نویسنده دولت شبکه و مدیر فنی پیشین کوین‌بیس', 'نظریه‌پرداز شبکه‌های غیرمتمرکز، اقتصاد دیجیتال و جوامع فناوری‌پایه.', ['startups', 'technology', 'finance'], ['Founder', 'Investor'], ['Venture Capital'], {
    birthDate: '1980-05-24', nationality: 'ایالات متحده', careerStartYear: 2006, editorialRanks: { startups: 28 }, isInvestor: true,
  }),
  makePerson('john-collison', 'John Collison', 'جان کالیسون', 'Co-Founder & President, Stripe', 'هم‌بنیان‌گذار و رئیس استرایپ', 'هم‌بنیان‌گذار استرایپ و متمرکز بر توسعه تجارت اینترنتی جهانی.', ['startups', 'finance'], ['Founder'], [], {
    organizations: [{ id: 'stripe', name: 'Stripe', role: 'Co-Founder & President', isCurrent: true }], birthDate: '1990-08-06', nationality: 'ایرلند', netWorthUsdBillions: 7.2, careerStartYear: 2007, editorialRanks: { startups: 29 },
  }),
  makePerson('brian-chesky', 'Brian Chesky', 'برایان چسکی', 'Co-Founder & CEO, Airbnb', 'هم‌بنیان‌گذار و مدیرعامل ایربی‌ان‌بی', 'طراح صنعتی که مفهوم اقتصاد اشتراکی اقامت و «حالت بنیان‌گذار» (Founder Mode) را رواج داد.', ['startups'], ['Founder', 'CEO'], [], {
    communities: ['اکوسیستم وای کامبینیتر'], birthDate: '1981-08-29', nationality: 'ایالات متحده', netWorthUsdBillions: 9.8, careerStartYear: 2007, editorialRanks: { startups: 30 },
  }),
  makePerson('drew-houston', 'Drew Houston', 'درو هوستون', 'Co-Founder & CEO, Dropbox', 'هم‌بنیان‌گذار و مدیرعامل دراپ‌باکس', 'بنیان‌گذار دراپ‌باکس از دوره اولیه وای کامبینیتر.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    communities: ['اکوسیستم وای کامبینیتر'], birthDate: '1983-03-04', nationality: 'ایالات متحده', netWorthUsdBillions: 2.2, careerStartYear: 2007, editorialRanks: { startups: 31 },
  }),
  makePerson('daniel-ek', 'Daniel Ek', 'دانیل اک', 'Co-Founder & CEO, Spotify', 'هم‌بنیان‌گذار و مدیرعامل اسپاتیفای', 'کارآفرین سوئدی پیشگام استریم موسیقی و سرمایه‌گذار فناوری‌های عمیق اروپا.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1983-02-21', nationality: 'سوئد', netWorthUsdBillions: 6.8, careerStartYear: 2006, editorialRanks: { startups: 32 },
  }),
  makePerson('palmer-luckey', 'Palmer Luckey', 'پالمر لاکی', 'Founder, Anduril Industries & Oculus', 'بنیان‌گذار اندوریل و آکیولوس', 'بنیان‌گذار فناوری واقعیت مجازی آکیولوس و استارتاپ دفاعی مبتنی بر AI اندوریل.', ['startups', 'technology'], ['Founder'], [], {
    birthDate: '1992-09-19', nationality: 'ایالات متحده', netWorthUsdBillions: 2.4, careerStartYear: 2012, editorialRanks: { startups: 33 },
  }),
  makePerson('alexandr-wang', 'Alexandr Wang', 'الکساندر وانگ', 'Founder & CEO, Scale AI', 'بنیان‌گذار و مدیرعامل اسکیل AI', 'بنیان‌گذار زیرساخت داده و ارزیابی مدل‌های هوش مصنوعی برای آزمایشگاه‌های پیشرو.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    birthDate: '1997-01-18', nationality: 'ایالات متحده', netWorthUsdBillions: 2.0, careerStartYear: 2016, editorialRanks: { startups: 34, ai: 45 },
  }),
  makePerson('dylan-field', 'Dylan Field', 'دیلن فیلد', 'Co-Founder & CEO, Figma', 'هم‌بنیان‌گذار و مدیرعامل فیگما', 'پیشگام طراحی مشارکتی مبتنی بر مرورگر و ابزارهای طراحی محصول.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1992-01-01', nationality: 'ایالات متحده', netWorthUsdBillions: 2.2, careerStartYear: 2012, editorialRanks: { startups: 35 },
  }),
  makePerson('guillermo-rauch', 'Guillermo Rauch', 'گی‌یرمو راخ', 'Founder & CEO, Vercel', 'بنیان‌گذار و مدیرعامل ورسل', 'هم‌خالق Next.js و ابزارهای توسعه وب مدرن.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    nationality: 'آرژانتین / ایالات متحده', careerStartYear: 2010, editorialRanks: { startups: 36 },
  }),
  makePerson('tobias-lutke', 'Tobias Lütke', 'توبیاس لوتکه', 'Co-Founder & CEO, Shopify', 'هم‌بنیان‌گذار و مدیرعامل شاپیفای', 'معمار زیرساخت تجارت الکترونیک مستقل برای میلیون‌ها کسب‌وکار.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1980-07-16', nationality: 'آلمان / کانادا', netWorthUsdBillions: 7.5, careerStartYear: 2004, editorialRanks: { startups: 37 },
  }),
  makePerson('tony-fadell', 'Tony Fadell', 'تونی فادل', 'Founder, Nest & Principal, Build Collective', 'خالق آیپاد، بنیان‌گذار نست و نویسنده «بساز»', 'مبتکر سخت‌افزار و مربی بنیان‌گذاران در طراحی محصول.', ['startups', 'technology'], ['Founder', 'Investor'], [], {
    birthDate: '1969-03-22', nationality: 'ایالات متحده', careerStartYear: 1991, editorialRanks: { startups: 38 },
  }),
  makePerson('steve-blank', 'Steve Blank', 'استیو بلنک', 'Creator of Customer Development Methodology', 'مبدع روش توسعه مشتری و پدر استارتاپ ناب', 'استاد کارآفرینی استنفورد و بنیان‌گذار چند شرکت فناوری.', ['startups'], ['Founder', 'Researcher'], [], {
    birthDate: '1953-01-01', nationality: 'ایالات متحده', careerStartYear: 1978, editorialRanks: { startups: 39 },
  }),
  makePerson('eric-ries', 'Eric Ries', 'اریک ریس', 'Author, The Lean Startup', 'نویسنده «استارتاپ ناب»', 'مروج چرخه بساز-بسنج-بیاموز و محصول حداقلی پذیرفتنی (MVP).', ['startups'], ['Founder', 'Researcher'], [], {
    birthDate: '1978-09-22', nationality: 'ایالات متحده', careerStartYear: 2004, editorialRanks: { startups: 40 },
  }),
  makePerson('chamath-palihapitiya', 'Chamath Palihapitiya', 'چامات پالیهاپیتیا', 'Founder, Social Capital', 'بنیان‌گذار سوشال کپیتال', 'مدیر پیشین رشد فیس‌بوک و هم‌میزبان پادکست All-In.', ['startups', 'finance'], ['Investor', 'Venture Capitalist'], ['Venture Capital'], {
    birthDate: '1976-09-03', nationality: 'کانادا / ایالات متحده', netWorthUsdBillions: 1.2, careerStartYear: 2005, editorialRanks: { startups: 41 }, isInvestor: true,
  }),
  makePerson('david-sacks', 'David Sacks', 'دیوید ساکس', 'Co-Founder, Craft Ventures; Former COO, PayPal', 'هم‌بنیان‌گذار کرفت ونچرز و مدیر عملیاتی پیشین پی‌پال', 'بنیان‌گذار Yammer و سرمایه‌گذار شرکت‌های SaaS سازمانی.', ['startups'], ['Founder', 'Venture Capitalist'], ['Venture Capital'], {
    communities: ['مافیای پی‌پال'], birthDate: '1972-05-25', nationality: 'ایالات متحده', careerStartYear: 1999, editorialRanks: { startups: 42 }, isInvestor: true,
  }),
  makePerson('jason-calacanis', 'Jason Calacanis', 'جیسون کالاکانیس', 'Angel Investor & Host, This Week in Startups', 'سرمایه‌گذار فرشته اولیه اوبر و رابین‌هود', 'میزبان پادکست‌های استارتاپی و سرمایه‌گذار مرحله فرشته.', ['startups'], ['Investor'], ['Venture Capital'], {
    birthDate: '1970-11-28', nationality: 'ایالات متحده', careerStartYear: 1996, editorialRanks: { startups: 43 }, isInvestor: true,
  }),
  makePerson('keith-rabois', 'Keith Rabois', 'کیت رابوآ', 'Managing Director, Khosla Ventures', 'شریک مدیر خوسلا ونچرز', 'عضو اولیه پی‌پال و سرمایه‌گذار Stripe، DoorDash و Square.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    communities: ['مافیای پی‌پال'], birthDate: '1969-03-17', nationality: 'ایالات متحده', careerStartYear: 1998, editorialRanks: { startups: 44 }, isInvestor: true,
  }),
  makePerson('max-levchin', 'Max Levchin', 'مکس لوچین', 'Co-Founder, PayPal & CEO, Affirm', 'هم‌بنیان‌گذار پی‌پال و مدیرعامل افیرم', 'مبتکر سیستم‌های تشخیص تقلب مالی و زیرساخت فین‌تک.', ['startups', 'finance'], ['Founder', 'CEO'], [], {
    communities: ['مافیای پی‌پال'], birthDate: '1975-07-11', nationality: 'اوکراین / ایالات متحده', netWorthUsdBillions: 1.5, careerStartYear: 1998, editorialRanks: { startups: 45 },
  }),
  makePerson('alex-karp', 'Alex Karp', 'الکس کارپ', 'Co-Founder & CEO, Palantir Technologies', 'هم‌بنیان‌گذار و مدیرعامل پالانتیر', 'دکترای فلسفه اجتماعی و راهبر پلتفرم‌های تحلیل داده و هوش مصنوعی پالانتیر.', ['technology', 'ai', 'startups'], ['Founder', 'CEO'], [], {
    organizations: [{ id: 'palantir', name: 'Palantir Technologies', role: 'Co-Founder & CEO', isCurrent: true }], birthDate: '1967-10-02', nationality: 'ایالات متحده', netWorthUsdBillions: 7.8, careerStartYear: 2003, editorialRanks: { technology: 11 },
  }),
  makePerson('eric-schmidt', 'Eric Schmidt', 'اریک اشمیت', 'Former CEO, Google', 'مدیرعامل پیشین گوگل و سرمایه‌گذار فناوری', 'راهبر رشد تاریخی گوگل و تحلیلگر راهبرد رقابت فناوری و هوش مصنوعی.', ['ai', 'technology', 'startups'], ['CEO', 'Investor'], ['Venture Capital'], {
    birthDate: '1955-04-27', nationality: 'ایالات متحده', netWorthUsdBillions: 25.4, careerStartYear: 1983, editorialRanks: { ai: 46, technology: 12 }, isInvestor: true,
  }),
  makePerson('josh-wolfe', 'Josh Wolfe', 'جاش وولف', 'Co-Founder, Lux Capital', 'هم‌بنیان‌گذار لوکس کپیتال', 'سرمایه‌گذار در مرز علوم مواد، نیمه‌هادی، دفاعی و زیست‌فناوری.', ['startups', 'technology'], ['Venture Capitalist'], ['Venture Capital'], {
    nationality: 'ایالات متحده', careerStartYear: 2000, editorialRanks: { startups: 46 }, isInvestor: true,
  }),
  makePerson('mary-meeker', 'Mary Meeker', 'مری میکر', 'Founder, Bond Capital', 'بنیان‌گذار باند کپیتال و نویسنده گزارش‌های روندهای اینترنت', 'تحلیلگر سرشناس اقتصاد دیجیتال و سرمایه‌گذار مرحله رشد.', ['startups', 'finance'], ['Venture Capitalist', 'Researcher'], ['Growth Investing', 'Venture Capital'], {
    birthDate: '1959-09-01', nationality: 'ایالات متحده', careerStartYear: 1986, editorialRanks: { startups: 47 }, isInvestor: true,
  }),
  makePerson('brad-gerstner', 'Brad Gerstner', 'برد گرستنر', 'Founder & CEO, Altimeter Capital', 'بنیان‌گذار آلتیمیتر کپیتال', 'سرمایه‌گذار هم‌زمان در سهام عمومی فناوری و استارتاپ‌های رشد مثل OpenAI و Snowflake.', ['finance', 'startups', 'ai'], ['Investor', 'Hedge Fund Manager', 'Venture Capitalist'], ['Growth Investing', 'Venture Capital'], {
    birthDate: '1971-04-22', nationality: 'ایالات متحده', netWorthUsdBillions: 1.4, careerStartYear: 2008, editorialRanks: { finance: 43, startups: 48 }, isInvestor: true,
  }),
  makePerson('dan-loeb', 'Dan Loeb', 'دن لوب', 'Founder & CEO, Third Point', 'بنیان‌گذار ترد پوینت', 'مدیر صندوق پوشش ریسک رویدادمحور و سرمایه‌گذار کنشگر.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing', 'Macro Investing'], {
    birthDate: '1961-12-18', nationality: 'ایالات متحده', netWorthUsdBillions: 3.4, careerStartYear: 1995, editorialRanks: { finance: 44 }, isInvestor: true,
  }),
  makePerson('chase-coleman', 'Chase Coleman', 'چیس کلمن', 'Founder, Tiger Global Management', 'بنیان‌گذار تایگر گلوبال', 'شاگرد جولیان رابرتسون و سرمایه‌گذار بزرگ سهام فناوری و خطرپذیر.', ['finance', 'startups'], ['Investor', 'Hedge Fund Manager', 'Venture Capitalist'], ['Growth Investing', 'Venture Capital'], {
    birthDate: '1975-06-21', nationality: 'ایالات متحده', netWorthUsdBillions: 5.7, careerStartYear: 2001, editorialRanks: { finance: 45 }, isInvestor: true,
  }),
  makePerson('philippe-laffont', 'Philippe Laffont', 'فیلیپ لافونت', 'Founder, Coatue Management', 'بنیان‌گذار کوتو منیجمنت', 'مدیر صندوق سرمایه‌گذاری متمرکز بر شرکت‌های نرم‌افزاری، نیمه‌هادی و هوش مصنوعی.', ['finance', 'startups', 'ai'], ['Investor', 'Hedge Fund Manager'], ['Growth Investing'], {
    birthDate: '1967-01-01', nationality: 'بلژیک / ایالات متحده', netWorthUsdBillions: 6.5, careerStartYear: 1999, editorialRanks: { finance: 46 }, isInvestor: true,
  }),
  makePerson('gabe-plotkin', 'Andreas Halvorsen', 'آندریاس هالورسن', 'Co-Founder & CEO, Viking Global', 'هم‌بنیان‌گذار وایکینگ گلوبال', 'از موفق‌ترین مدیران صندوق‌های ببر (Tiger Cubs) با تحلیل بنیادی عمیق.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Value Investing', 'Growth Investing'], {
    birthDate: '1961-05-09', nationality: 'نروژ', netWorthUsdBillions: 7.4, careerStartYear: 1999, editorialRanks: { finance: 47 }, isInvestor: true,
  }),
  makePerson('david-tepper', 'David Tepper', 'دیوید تپر', 'Founder, Appaloosa Management', 'بنیان‌گذار آپالوسا منیجمنت', 'متخصص سرمایه‌گذاری در بدهی‌های مضطرب و چرخه‌های تغییر وضعیت اقتصاد کلان.', ['finance'], ['Investor', 'Hedge Fund Manager'], ['Macro Investing', 'Value Investing'], {
    birthDate: '1957-09-11', nationality: 'ایالات متحده', netWorthUsdBillions: 21.3, careerStartYear: 1993, editorialRanks: { finance: 48 }, isInvestor: true,
  }),
  makePerson('bruce-flatt', 'Bruce Flatt', 'بروس فلت', 'CEO, Brookfield Corporation', 'مدیرعامل بروکفیلد', 'مدیر دارایی‌های واقعی جهانی شامل زیرساخت، انرژی تجدیدپذیر و دیتاسنتر.', ['finance'], ['CEO', 'Investor'], ['Value Investing', 'Long-term Investing'], {
    birthDate: '1965-05-05', nationality: 'کانادا', netWorthUsdBillions: 4.5, careerStartYear: 1990, editorialRanks: { finance: 49 }, isInvestor: true,
  }),
  makePerson('mark-leonard', 'Mark Leonard', 'مارک لئونارد', 'President, Constellation Software', 'رئیس کانستلیشن سافت‌ور', 'مبدع مدل تجمیع غیرمتمرکز صدها شرکت نرم‌افزار عمودی با بازده مرکب استثنایی.', ['finance', 'technology'], ['Founder', 'CEO', 'Investor'], ['Long-term Investing', 'Value Investing'], {
    birthDate: '1956-01-01', nationality: 'کانادا', careerStartYear: 1995, editorialRanks: { finance: 50 }, isInvestor: true,
  }),
  makePerson('tomasz-tunguz', 'Tomasz Tunguz', 'توماش تونگوز', 'General Partner, Theory Ventures', 'شریک مدیر تئوری ونچرز', 'تحلیلگر داده‌محور اقتصاد SaaS و نرم‌افزارهای سازمانی.', ['startups', 'ai'], ['Venture Capitalist', 'Researcher'], ['Venture Capital'], {
    nationality: 'ایالات متحده', careerStartYear: 2008, editorialRanks: { startups: 49 }, isInvestor: true,
  }),
  makePerson('ben-thompson', 'Ben Thompson', 'بن تامپسون', 'Founder, Stratechery', 'بنیان‌گذار و نویسنده استراتکری', 'تحلیلگر سرشناس استراتژی فناوری، تئوری تجمیع (Aggregation Theory) و زنجیره ارزش AI.', ['technology', 'startups', 'ai'], ['Researcher'], [], {
    nationality: 'ایالات متحده / تایوان', careerStartYear: 2013, officialWebsite: 'https://stratechery.com', editorialRanks: { technology: 13, startups: 50 },
  }),
  makePerson('matt-levine', 'Matt Levine', 'مت لوین', 'Columnist, Bloomberg Opinion (Money Stuff)', 'ستون‌نویس بلومبرگ (Money Stuff)', 'تحلیلگر روزانه ساختار بازارهای مالی، مقررات بورس، معاملات نهادی و حقوق شرکت‌ها.', ['finance'], ['Researcher'], [], {
    nationality: 'ایالات متحده', careerStartYear: 2006, editorialRanks: { finance: 51 },
  }),
  makePerson('jason-zweig', 'Jason Zweig', 'جیسون زوئیگ', 'Columnist, The Wall Street Journal', 'ستون‌نویس وال‌استریت ژورنال', 'مفسر سرمایه‌گذاری رفتاری و ویراستار نسخه مدرن «سرمایه‌گذار هوشمند» گراهام.', ['finance'], ['Researcher'], ['Value Investing'], {
    birthDate: '1959-01-01', nationality: 'ایالات متحده', careerStartYear: 1987, editorialRanks: { finance: 52 },
  }),
  makePerson('michael-batnick', 'Michael Batnick', 'مایکل باتنیک', 'Managing Partner, Ritholtz Wealth Management', 'شریک مدیر ریتولتز', 'تحلیلگر داده‌های تاریخی بازار و هم‌میزبان پادکست Animal Spirits.', ['finance'], ['Portfolio Manager', 'Researcher'], ['Long-term Investing'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 53 },
  }),
  makePerson('li-lu', 'Li Lu', 'لی لو', 'Founder, Himalaya Capital', 'بنیان‌گذار هیمالیا کپیتال', 'سرمایه‌گذار ارزشی در آمریکا و آسیا و از معدود مدیران بیرونی مورد اعتماد چارلی مانگر.', ['finance'], ['Investor', 'Portfolio Manager'], ['Value Investing', 'Long-term Investing'], {
    communities: ['مکتب سرمایه‌گذاری ارزشی'], birthDate: '1966-04-06', nationality: 'ایالات متحده / چین', careerStartYear: 1997, editorialRanks: { finance: 54 }, isInvestor: true,
  }),
  makePerson('tom-gayner', 'Tom Gayner', 'تام گینر', 'CEO, Markel Group', 'مدیرعامل مارکل گروپ', 'مدیر سرمایه‌گذاری شرکت بیمه و هلدینگ مارکل با الگوی تخصیص سرمایه مشابه برکشایر.', ['finance'], ['CEO', 'Investor'], ['Value Investing'], {
    birthDate: '1961-01-01', nationality: 'ایالات متحده', careerStartYear: 1990, editorialRanks: { finance: 55 }, isInvestor: true,
  }),
  makePerson('chris-sacca', 'Chris Sacca', 'کریس ساکا', 'Co-Founder, Lowercase Capital', 'بنیان‌گذار لاورکیس کپیتال و لاورکربن', 'سرمایه‌گذار اولیه توییتر، اوبر، اینستاگرام و استرایپ و فعال در فناوری اقلیم.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    birthDate: '1975-05-12', nationality: 'ایالات متحده', netWorthUsdBillions: 1.2, careerStartYear: 2007, editorialRanks: { startups: 51 }, isInvestor: true,
  }),
  makePerson('esther-dyson', 'Esther Dyson', 'استر دایسون', 'Angel Investor & Founder, Wellville', 'سرمایه‌گذار فرشته و تحلیلگر فناوری', 'پیشگام سرمایه‌گذاری در سلامت، فضا و فناوری اطلاعات.', ['startups', 'technology'], ['Investor'], ['Venture Capital'], {
    birthDate: '1951-07-14', nationality: 'ایالات متحده', editorialRanks: { startups: 52 }, isInvestor: true,
  }),
  makePerson('john-doerr', 'John Doerr', 'جان دور', 'Chairman, Kleiner Perkins', 'رئیس کلاینر پرکینز', 'سرمایه‌گذار اولیه گوگل و آمازون و مروج نظام هدف‌گذاری OKR.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    birthDate: '1951-06-29', nationality: 'ایالات متحده', netWorthUsdBillions: 15.0, careerStartYear: 1980, editorialRanks: { startups: 53 }, isInvestor: true,
  }),
  makePerson('aileen-lee', 'Aileen Lee', 'آیلین لی', 'Founder, Cowboy Ventures', 'بنیان‌گذار کابوی ونچرز', 'مبدع اصطلاح «تک‌شاخ» (Unicorn) در اکوسیستم سرمایه‌گذاری خطرپذیر.', ['startups'], ['Venture Capitalist', 'Founder'], ['Venture Capital'], {
    nationality: 'ایالات متحده', careerStartYear: 2012, editorialRanks: { startups: 54 }, isInvestor: true,
  }),
  makePerson('garry-kasparov', 'Garry Kasparov', 'گری کاسپاروف', 'Author & AI Strategy Thinker', 'قهرمان شطرنج جهان و نویسنده «تفکر عمیق»', 'تحلیلگر تعامل انسان و ماشین و همکاری هوشمند (Centaur Model).', ['ai'], ['Researcher'], [], {
    birthDate: '1963-04-13', nationality: 'کرواسی / روسیه', editorialRanks: { ai: 47 },
  }),
  makePerson('lex-fridman', 'Lex Fridman', 'لکس فریدمن', 'Research Scientist & Podcast Host', 'پژوهشگر MIT و میزبان پادکست لکس فریدمن', 'مصاحبه‌گر عمیق با رهبران هوش مصنوعی، فیزیک، اقتصاد و استارتاپ.', ['ai', 'technology'], ['Researcher'], [], {
    birthDate: '1983-08-15', nationality: 'ایالات متحده', socialAccounts: { youtube: 'https://youtube.com/@lexfridman' }, editorialRanks: { ai: 48 },
  }),
  makePerson('dwarkesh-patel', 'Dwarkesh Patel', 'دوارکش پاتل', 'Host, Dwarkesh Podcast', 'میزبان پادکست دوارکش', 'مصاحبه‌گر تحلیلی با پژوهشگران ارشد AI، اقتصاددانان و بنیان‌گذاران درباره مقیاس‌پذیری و تاریخ.', ['ai', 'technology', 'startups'], ['Researcher'], [], {
    nationality: 'ایالات متحده', officialWebsite: 'https://www.dwarkeshpatel.com', socialAccounts: { youtube: 'https://youtube.com/@DwarkeshPatel' }, editorialRanks: { ai: 49 },
  }),
  makePerson('patrick-oshaughnessy', 'Patrick O’Shaughnessy', 'پاتریک اوشانسی', 'CEO, Positive Sum & Host, Invest Like the Best', 'مدیرعامل پازیتیو سام و میزبان پادکست Invest Like the Best', 'مصاحبه‌گر برجسته با مدیران سرمایه‌گذاری، بنیان‌گذاران و تحلیلگران کسب‌وکار.', ['finance', 'startups'], ['Investor', 'Portfolio Manager'], ['Quantitative Investing', 'Venture Capital'], {
    nationality: 'ایالات متحده', editorialRanks: { finance: 56, startups: 55 }, isInvestor: true,
  }),
  makePerson('champlain-taleb-friend', 'Vitalik Buterin', 'ویتالیک بوترین', 'Co-Founder, Ethereum', 'هم‌بنیان‌گذار اتریوم', 'نظریه‌پرداز سیستم‌های غیرمتمرکز، رمزنگاری و مکانیسم‌های حکمرانی دیجیتال.', ['technology', 'finance'], ['Founder', 'Researcher'], [], {
    birthDate: '1994-01-31', nationality: 'کانادا / روسیه', careerStartYear: 2013, officialWebsite: 'https://vitalik.eth.limo', editorialRanks: { technology: 14 },
  }),
  makePerson('brian-armstrong', 'Brian Armstrong', 'برایان آرمسترانگ', 'Co-Founder & CEO, Coinbase', 'هم‌بنیان‌گذار و مدیرعامل کوین‌بیس', 'بنیان‌گذار بزرگ‌ترین صرافی رمزارز سهامی عام در آمریکا.', ['startups', 'finance'], ['Founder', 'CEO'], [], {
    birthDate: '1983-01-25', nationality: 'ایالات متحده', netWorthUsdBillions: 11.2, careerStartYear: 2012, editorialRanks: { startups: 56, finance: 57 },
  }),
  makePerson('jesse-pollak', 'Amjad Masad', 'امجد مسد', 'Co-Founder & CEO, Replit', 'هم‌بنیان‌گذار و مدیرعامل رپلیت', 'پیشگام محیط‌های توسعه ابری و کدنویسی مبتنی بر ایجنت‌های هوش مصنوعی.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    birthDate: '1987-01-01', nationality: 'اردن / ایالات متحده', careerStartYear: 2016, editorialRanks: { startups: 57, ai: 50 },
  }),
  makePerson('ali-ghodsi', 'Ali Ghodsi', 'علی قدسی', 'Co-Founder & CEO, Databricks', 'هم‌بنیان‌گذار و مدیرعامل دیتابریکس', 'از خالقان Apache Spark و رهبر پلتفرم یکپارچه داده و هوش مصنوعی سازمانی.', ['ai', 'startups', 'technology'], ['Founder', 'CEO', 'Researcher'], [], {
    birthDate: '1978-01-01', nationality: 'ایران / سوئد / ایالات متحده', netWorthUsdBillions: 2.1, careerStartYear: 2013, editorialRanks: { ai: 51, startups: 58 },
  }),
  makePerson('arash-ferdowsi', 'Arash Ferdowsi', 'آرش فردوسی', 'Co-Founder, Dropbox', 'هم‌بنیان‌گذار دراپ‌باکس', 'معمار فنی و هم‌بنیان‌گذار سرویس ذخیره‌سازی ابری دراپ‌باکس.', ['startups', 'technology'], ['Founder'], [], {
    communities: ['اکوسیستم وای کامبینیتر'], birthDate: '1985-10-07', nationality: 'ایالات متحده', netWorthUsdBillions: 1.1, careerStartYear: 2007, editorialRanks: { startups: 59 },
  }),
  makePerson('dara-khosrowshahi', 'Dara Khosrowshahi', 'دارا خسروشاهی', 'CEO, Uber', 'مدیرعامل اوبر', 'مدیر اجرایی با سابقه رهبری اکسپدیا و تحول عملیاتی و سودآوری اوبر.', ['startups', 'technology', 'finance'], ['CEO'], [], {
    birthDate: '1969-05-28', nationality: 'ایران / ایالات متحده', careerStartYear: 1998, editorialRanks: { startups: 60 },
  }),
  makePerson('hamid-moghadam', 'Hamid Moghadam', 'حمید مقدم', 'Co-Founder & CEO, Prologis', 'هم‌بنیان‌گذار و مدیرعامل پرولوجیس', 'رهبر بزرگ‌ترین شرکت املاک لجستیکی و زنجیره تامین جهان.', ['finance', 'startups'], ['Founder', 'CEO'], ['Long-term Investing'], {
    birthDate: '1956-08-26', nationality: 'ایران / ایالات متحده', careerStartYear: 1983, editorialRanks: { finance: 58 },
  }),
  makePerson('pierre-omidyar', 'Pierre Omidyar', 'پیر امیدیار', 'Founder, eBay', 'بنیان‌گذار ای‌بی و شبکه امیدیار', 'پیشگام بازارهای آنلاین دوطرفه و کارآفرینی اجتماعی.', ['startups', 'technology'], ['Founder', 'Investor'], [], {
    birthDate: '1967-06-21', nationality: 'فرانسه / ایالات متحده', netWorthUsdBillions: 8.5, careerStartYear: 1995, editorialRanks: { startups: 61 },
  }),
  makePerson('farzad-nazem', 'Anousheh Ansari', 'انوشه انصاری', 'CEO, XPRIZE Foundation', 'مدیرعامل بنیاد ایکس‌پرایز و کارآفرین فضا', 'هم‌بنیان‌گذار Telecom Technologies و رهبر رقابت‌های نوآوری علمی.', ['technology', 'startups'], ['Founder', 'CEO'], [], {
    birthDate: '1966-09-12', nationality: 'ایران / ایالات متحده', careerStartYear: 1993, editorialRanks: { technology: 15 },
  }),
  makePerson('pejman-nozad', 'Pejman Nozad', 'پژمان نوزاد', 'Founding Managing Partner, Pear VC', 'بنیان‌گذار صندوق پیر وی‌سی', 'سرمایه‌گذار بذر در DoorDash، Guardant Health و Gusto.', ['startups'], ['Venture Capitalist'], ['Venture Capital'], {
    nationality: 'ایران / ایالات متحده', careerStartYear: 2013, editorialRanks: { startups: 62 }, isInvestor: true,
  }),
  makePerson('sal-khan', 'Sal Khan', 'سلمان خان', 'Founder, Khan Academy', 'بنیان‌گذار آکادمی خان', 'پیشگام آموزش رایگان جهانی و کاربرد معلم‌های هوشمند AI در یادگیری.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    birthDate: '1976-10-11', nationality: 'ایالات متحده', careerStartYear: 2008, editorialRanks: { ai: 52 },
  }),
  makePerson('sebastian-bubeck', 'Sébastien Bubeck', 'سباستین بوبک', 'VP of AI Research, OpenAI; Former Microsoft Research', 'معاون پژوهش در اوپن‌ای‌آی', 'پژوهشگر مدل‌های کوچک کارآمد (Phi) و تحلیلگر نشانه‌های استدلال در مدل‌های بزرگ.', ['ai'], ['Researcher'], [], {
    organizations: [{ id: 'openai', name: 'OpenAI', role: 'Research Lead', isCurrent: true }], nationality: 'فرانسه', editorialRanks: { ai: 53 },
  }),
  makePerson('jason-wei', 'Jason Wei', 'جیسون وی', 'AI Researcher, OpenAI', 'پژوهشگر زنجیره تفکر (Chain-of-Thought) و قوانین مقیاس‌پذیری', 'از پژوهشگران کلیدی کشف قابلیت‌های نوظهور و استدلال مرحله‌ای در مدل‌های زبانی.', ['ai'], ['Researcher'], [], {
    organizations: [{ id: 'openai', name: 'OpenAI', role: 'Researcher', isCurrent: true }], nationality: 'ایالات متحده', editorialRanks: { ai: 54 },
  }),
  makePerson('hyung-won-chung', 'Hyung Won Chung', 'هیونگ وون چانگ', 'AI Researcher, OpenAI', 'پژوهشگر اوپن‌ای‌آی و هم‌خالق Flan', 'متخصص آموزش دستوری و تعمیم‌پذیری در مدل‌های زبانی بزرگ.', ['ai'], ['Researcher'], [], {
    organizations: [{ id: 'openai', name: 'OpenAI', role: 'Researcher', isCurrent: true }], nationality: 'کره جنوبی', editorialRanks: { ai: 55 },
  }),
  makePerson('tri-dao', 'Tri Dao', 'تری دائو', 'Chief Scientist, Together AI & Creator of FlashAttention', 'خالق FlashAttention و دانشمند ارشد توگدر AI', 'پژوهشگر بهینه‌سازی سخت‌افزاری توجه و معماری‌های فضای حالت (Mamba).', ['ai'], ['Researcher', 'Founder'], [], {
    nationality: 'ویتنام / ایالات متحده', editorialRanks: { ai: 56 },
  }),
  makePerson('vipul-ved-prakash', 'Vipul Ved Prakash', 'ویپول ود پراکاش', 'Co-Founder & CEO, Together AI', 'هم‌بنیان‌گذار توگدر AI', 'سازنده زیرساخت ابری آموزش و استنتاج مدل‌های متن‌باز.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    nationality: 'هند / ایالات متحده', editorialRanks: { ai: 57 },
  }),
  makePerson('harrison-chase', 'Harrison Chase', 'هریسون چیس', 'Co-Founder & CEO, LangChain', 'هم‌بنیان‌گذار و مدیرعامل لنگ‌چین', 'سازنده اکوسیستم توسعه برنامه‌های کاربردی و ایجنت‌های مبتنی بر LLM.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    nationality: 'ایالات متحده', editorialRanks: { ai: 58, startups: 63 },
  }),
  makePerson('jerry-liu', 'Jerry Liu', 'جری لیو', 'Co-Founder & CEO, LlamaIndex', 'هم‌بنیان‌گذار لامااندکس', 'پیشگام اتصال داده‌های سازمانی و معماری RAG به مدل‌های زبانی.', ['ai', 'startups'], ['Founder', 'CEO'], [], {
    nationality: 'ایالات متحده', editorialRanks: { ai: 59 },
  }),
  makePerson('ben-evans', 'Benedict Evans', 'بندیکت اوانز', 'Independent Tech Analyst', 'تحلیلگر مستقل فناوری', 'نویسنده ارائه‌های سالانه روندهای کلان فناوری، اکوسیستم موبایل و تاثیر هوش مصنوعی.', ['technology', 'ai', 'startups'], ['Researcher'], [], {
    nationality: 'بریتانیا', officialWebsite: 'https://www.ben-evans.com', editorialRanks: { technology: 16 },
  }),
  makePerson('ashlee-vance', 'Packy McCormick', 'پکی مک‌کورمیک', 'Author, Not Boring', 'نویسنده خبرنامه Not Boring و سرمایه‌گذار', 'تحلیلگر استراتژی شرکت‌های فناوری نوظهور و فناوری‌های سخت.', ['startups', 'technology'], ['Researcher', 'Investor'], ['Venture Capital'], {
    nationality: 'ایالات متحده', editorialRanks: { startups: 64 }, isInvestor: true,
  }),
  makePerson('lenny-rachitsky', 'Lenny Rachitsky', 'لنی راچیتسکی', 'Author, Lenny’s Newsletter & Podcast', 'نویسنده خبرنامه و پادکست محصول لنی', 'مرجع تخصصی مدیریت محصول، رشد استارتاپ‌ها و کشف تناسب محصول و بازار.', ['startups'], ['Researcher', 'Investor'], [], {
    nationality: 'ایالات متحده', editorialRanks: { startups: 65 },
  }),
  makePerson('shreyas-doshi', 'Shreyas Doshi', 'شریاس دوشی', 'Product Advisor; Former Stripe & Twitter', 'مشاور ارشد مدیریت محصول', 'تحلیلگر تفکر راهبردی محصول، اهرم‌های تاثیر و طراحی سازمانی.', ['startups', 'technology'], ['Researcher'], [], {
    nationality: 'ایالات متحده', editorialRanks: { startups: 66 },
  }),
  makePerson('julie-zhuo', 'Julie Zhuo', 'جولی ژو', 'Co-Founder, Sundial; Former VP Design, Facebook', 'معاون پیشین طراحی فیس‌بوک', 'نویسنده «ساخت مدیر» و پژوهشگر تعامل داده و طراحی محصول.', ['startups', 'technology'], ['Founder'], [], {
    nationality: 'ایالات متحده', editorialRanks: { startups: 67 },
  }),
  makePerson('aaron-levie', 'Aaron Levie', 'آرون لوی', 'Co-Founder & CEO, Box', 'هم‌بنیان‌گذار و مدیرعامل باکس', 'تحلیلگر پرکار تحول نرم‌افزارهای سازمانی با هوش مصنوعی.', ['startups', 'ai', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1984-12-27', nationality: 'ایالات متحده', careerStartYear: 2005, editorialRanks: { startups: 68, ai: 60 },
  }),
  makePerson('sheryl-sandberg', 'Sheryl Sandberg', 'شریل سندبرگ', 'Founder, Lean In; Former COO, Meta', 'مدیر عملیاتی پیشین متا', 'راهبر مقیاس‌گذاری تجاری فیس‌بوک و گوگل و نویسنده «به پیش».', ['technology', 'startups'], ['CEO'], [], {
    birthDate: '1969-08-28', nationality: 'ایالات متحده', netWorthUsdBillions: 2.0, careerStartYear: 1995, editorialRanks: { technology: 17 },
  }),
  makePerson('reed-hastings', 'Reed Hastings', 'رید هیستینگز', 'Co-Founder & Executive Chairman, Netflix', 'هم‌بنیان‌گذار نتفلیکس', 'مبدع فرهنگ آزادی و مسئولیت در شرکت‌های فناوری و پیشگام استریم.', ['startups', 'technology'], ['Founder', 'CEO'], [], {
    birthDate: '1960-10-08', nationality: 'ایالات متحده', netWorthUsdBillions: 4.8, careerStartYear: 1991, editorialRanks: { startups: 69 },
  }),
  makePerson('jeff-bezos', 'Jeff Bezos', 'جف بزوس', 'Founder & Executive Chair, Amazon; Founder, Blue Origin', 'بنیان‌گذار آمازون و بلو اوریجین', 'معمار مدل مشتری‌محوری افراطی، رایانش ابری AWS و تفکر روز اول (Day 1).', ['startups', 'technology', 'finance'], ['Founder', 'CEO', 'Investor'], ['Long-term Investing'], {
    birthDate: '1964-01-12', nationality: 'ایالات متحده', netWorthUsdBillions: 220.0, netWorthSource: { name: 'Bloomberg Billionaires Index', url: 'https://www.bloomberg.com/billionaires/', date: '2026-11-15' }, careerStartYear: 1986, editorialRanks: { startups: 70, technology: 18 }, isInvestor: true,
  }),
  makePerson('bill-gates', 'Bill Gates', 'بیل گیتس', 'Co-Founder, Microsoft & Gates Foundation', 'هم‌بنیان‌گذار مایکروسافت', 'معمار صنعت نرم‌افزار شخصی و سرمایه‌گذار در انرژی هسته‌ای پیشرفته و سلامت جهانی.', ['technology', 'ai', 'finance'], ['Founder', 'Investor'], ['Long-term Investing'], {
    birthDate: '1955-10-28', nationality: 'ایالات متحده', netWorthUsdBillions: 108.0, netWorthSource: { name: 'Forbes', url: 'https://www.forbes.com/profile/bill-gates/', date: '2026-10-15' }, careerStartYear: 1975, editorialRanks: { technology: 19 }, isInvestor: true,
  }),
  makePerson('masayoshi-son', 'Masayoshi Son', 'ماسایوشی سون', 'Founder & CEO, SoftBank Group', 'بنیان‌گذار سافت‌بانک', 'سرمایه‌گذار کلان فناوری در آرم، علی‌بابا و زیرساخت‌های ابرهوش.', ['finance', 'startups', 'ai'], ['Founder', 'CEO', 'Venture Capitalist'], ['Venture Capital', 'Growth Investing'], {
    birthDate: '1957-08-11', nationality: 'ژاپن', netWorthUsdBillions: 28.0, careerStartYear: 1981, editorialRanks: { finance: 59, startups: 71 }, isInvestor: true,
  }),
  makePerson('peter-diamandis', 'Peter Diamandis', 'پیتر دیاماندیس', 'Founder, XPRIZE & Singularity University', 'بنیان‌گذار دانشگاه سینگولاریتی و ایکس‌پرایز', 'متفکر نمایی فناوری، طول عمر و سرمایه‌گذاری در اقتصاد فراوانی.', ['technology', 'ai', 'startups'], ['Founder', 'Investor'], ['Venture Capital'], {
    birthDate: '1961-05-20', nationality: 'ایالات متحده', careerStartYear: 1989, editorialRanks: { technology: 20 }, isInvestor: true,
  }),
  makePerson('ray-kurzweil', 'Ray Kurzweil', 'ری کرزویل', 'Futurist & Principal Researcher, Google', 'آینده‌پژوه و پژوهشگر ارشد گوگل', 'نویسنده «تکینگی نزدیک است» و مبتکر حوزه‌های بازشناسی الگو و گفتار.', ['ai', 'technology'], ['Researcher'], [], {
    birthDate: '1948-02-12', nationality: 'ایالات متحده', careerStartYear: 1974, editorialRanks: { technology: 21 },
  }),
  makePerson('paul-krugman', 'Paul Krugman', 'پل کروگمن', 'Nobel Laureate Economist', 'برنده جایزه نوبل اقتصاد', 'اقتصاددان کلان و تحلیلگر تجارت بین‌الملل، سیاست مالی و نرخ بهره.', ['finance'], ['Economist', 'Researcher'], ['Macro Investing'], {
    birthDate: '1953-02-28', nationality: 'ایالات متحده', careerStartYear: 1977, editorialRanks: { finance: 60 },
  }),
  makePerson('larry-summers', 'Larry Summers', 'لری سامرز', 'Former U.S. Treasury Secretary & Harvard President', 'وزیر خزانه‌داری پیشین آمریکا و اقتصاددان', 'اقتصاددان کلان و تحلیلگر تورم ساختاری و سیاست‌های فدرال رزرو.', ['finance'], ['Economist'], ['Macro Investing'], {
    birthDate: '1954-11-30', nationality: 'ایالات متحده', careerStartYear: 1979, editorialRanks: { finance: 61 },
  }),
  makePerson('tyler-cowen', 'Tyler Cowen', 'تایلر کوئن', 'Professor of Economics & Host, Conversations with Tyler', 'استاد اقتصاد جرج میسون و نویسنده مارجینال رولوشن', 'اقتصاددان، نویسنده و مدیر برنامه Emergent Ventures برای حمایت از استعدادهای خلاق.', ['finance', 'ai', 'startups'], ['Economist', 'Researcher'], [], {
    birthDate: '1962-01-21', nationality: 'ایالات متحده', officialWebsite: 'https://marginalrevolution.com', editorialRanks: { finance: 62 },
  }),
  makePerson('emily-oster', 'Kelsey Piper', 'کلسی پایپر', 'Senior Writer, Future Perfect', 'نویسنده ارشد حوزه پیشرفت علمی و ایمنی AI', 'تحلیلگر ارزیابی ریسک‌های بلندمدت فناوری و سیاست‌گذاری علمی.', ['ai', 'technology'], ['Researcher'], [], {
    nationality: 'ایالات متحده', editorialRanks: { ai: 61 },
  }),
];

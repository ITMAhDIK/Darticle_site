import type { CompanyOutcome, ContentType, InvestmentCategory, UnifiedEntityType } from '../types/darticle';

export const DOMAIN_LABELS_FA: Record<string, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
  macro: 'اقتصاد کلان',
  venture: 'سرمایه‌گذاری خطرپذیر',
};

export function formatDomainFa(domain: string): string {
  return DOMAIN_LABELS_FA[domain] || domain;
}

export function formatEntityTypeFa(t?: UnifiedEntityType | string): string {
  switch (t) {
    case 'person':
      return 'متفکر / فرد';
    case 'company':
      return 'شرکت';
    case 'research_lab':
      return 'آزمایشگاه پژوهشی';
    case 'investment_firm':
      return 'شرکت سرمایه‌گذاری';
    case 'fund':
      return 'صندوق سرمایه‌گذاری';
    case 'institution':
      return 'نهاد علمی و پژوهشی';
    case 'organization':
      return 'سازمان';
    default:
      return 'موجودیت';
  }
}

export function formatContentTypeFa(t: ContentType | string): string {
  switch (t) {
    case 'article':
      return 'مقاله و یادداشت';
    case 'interview':
      return 'مصاحبه';
    case 'podcast':
      return 'پادکست';
    case 'tweet':
    case 'thread':
      return 'رشته‌توییت / یادداشت کوتاه';
    default:
      return t;
  }
}

export function formatCompanyOutcomeFa(outcome?: CompanyOutcome | string): string {
  switch (outcome) {
    case 'still_operating':
      return 'فعال و در حال کار';
    case 'acquired':
      return 'خریداری‌شده (تملک)';
    case 'merged':
      return 'ادغام‌شده';
    case 'publicly_listed':
      return 'عرضه عمومی در بورس';
    case 'shut_down':
      return 'متوقف یا منحل‌شده';
    case 'bankrupt':
      return 'ورشکسته';
    case 'rebranded':
      return 'تغییر نام و ساختار';
    default:
      return 'نامشخص';
  }
}

export function formatInvestmentCategoryFa(cat: InvestmentCategory | string): string {
  switch (cat) {
    case 'direct':
      return 'سرمایه‌گذاری مستقیم';
    case 'angel':
      return 'فرشته کسب‌وکار';
    case 'fund_investment':
      return 'از طریق صندوق';
    case 'affiliated_firm':
      return 'از طریق نهاد وابسته';
    default:
      return 'نوع نامشخص';
  }
}

export function formatDateFa(isoOrDate?: string | null): string {
  if (!isoOrDate) return 'نامشخص';
  if (/^\d{4}$/.test(isoOrDate.trim())) return isoOrDate.trim();
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  try {
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
  } catch {
    return isoOrDate.slice(0, 10);
  }
}

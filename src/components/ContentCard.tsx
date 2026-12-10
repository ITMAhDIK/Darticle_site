import { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  EyeOff,
  Heart,
  ThumbsDown,
  UserX,
} from 'lucide-react';
import type { ContentItem, DomainSlug } from '../types/darticle';

const DOMAIN_LABELS: Record<DomainSlug, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
};

const TYPE_LABELS: Record<string, string> = {
  article: 'مقاله',
  interview: 'مصاحبه',
  tweet: 'توییت',
  thread: 'رشته‌توییت',
  podcast: 'پادکست',
};

const ROLE_LABELS: Record<string, string> = {
  author: 'نویسنده',
  co_author: 'هم‌نویسنده',
  interview_guest: 'مهمان مصاحبه',
  interview_host: 'میزبان',
  publisher: 'ناشر',
};

export function formatPersianDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

interface ContentCardProps {
  item: ContentItem;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleLike: (contentId: string) => void;
  onToggleSave: (contentId: string) => void;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => void;
  onHidePerson: (personId: string) => void;
  onOpenOriginal?: (contentId: string) => void;
}

export function ContentCard({
  item,
  onSelectPerson,
  onSelectTopic,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
  onOpenOriginal,
}: ContentCardProps) {
  const [expandedDetails, setExpandedDetails] = useState(false);

  return (
    <article className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 md:p-6 transition-colors">
      {/* Unboxed inline metadata line (Zero-Pill discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF] mb-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onSelectPerson(item.authorId)}
            className="text-right font-semibold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700 dark:hover:text-blue-400 transition-colors break-words"
          >
            {item.authorNameFa}
            <span className="font-normal text-[#57534E] dark:text-[#9CA3AF] mr-1.5">
              ({item.authorName})
            </span>
          </button>
          {item.authorVerificationStatus === 'unverified' && (
            <span className="text-amber-700 dark:text-amber-400 font-medium">
              · تاییدنشده
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span>{ROLE_LABELS[item.attributionRole] ?? item.attributionRole}</span>
          <span aria-hidden="true">·</span>
          <span>{TYPE_LABELS[item.contentType] ?? item.contentType}</span>
          <span aria-hidden="true">·</span>
          <span>{item.domains.map((d) => DOMAIN_LABELS[d] ?? d).join('، ')}</span>
          <span aria-hidden="true">·</span>
          <time className="tabular-nums" dateTime={item.publishedAt}>
            {formatPersianDate(item.publishedAt)}
          </time>
        </div>
        {item.limitedMetadataOnly && (
          <span className="text-amber-700 dark:text-amber-400 text-[11px]">
            خلاصه بر اساس فراداده محدود
          </span>
        )}
      </div>

      {/* Headline + Original Title */}
      <div className="mb-3 min-w-0">
        <h3 className="text-lg md:text-xl font-semibold text-[#18181B] dark:text-[#F3F4F6] leading-snug break-words">
          {item.persianTitle}
        </h3>
        <p
          dir="ltr"
          className="text-xs font-editorial-latin text-[#57534E] dark:text-[#9CA3AF] mt-1 text-right truncate"
        >
          {item.originalTitle}
        </p>
      </div>

      {/* Concise 2-4 sentence Persian summary */}
      <p className="text-[15px] leading-relaxed text-[#27272A] dark:text-[#E5E7EB] mb-4 break-words">
        {item.persianSummary}
      </p>

      {/* Key Takeaways (max 3) */}
      {item.keyTakeaways.length > 0 && (
        <div className="border-t border-[#E5E0D8]/70 dark:border-[#1F2937] pt-3 mb-4">
          <div className="text-xs font-semibold text-[#57534E] dark:text-[#9CA3AF] mb-2">
            نکات کلیدی
          </div>
          <ul className="space-y-1.5 text-sm text-[#27272A] dark:text-[#D1D5DB]">
            {item.keyTakeaways.slice(0, 3).map((pt, idx) => (
              <li key={idx} className="flex items-start gap-2 min-w-0">
                <span className="text-blue-700 dark:text-blue-400 font-mono-tabular text-xs mt-1 shrink-0">
                  0{idx + 1}.
                </span>
                <span className="min-w-0 flex-1 break-words">{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Optional Interview Timestamps or Terminology Toggle */}
      {(item.terminology.length > 0 || (item.timestamps && item.timestamps.length > 0)) && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setExpandedDetails((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            {expandedDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {expandedDetails
              ? 'بستن اصطلاحات و زمان‌بندی'
              : `نمایش ${item.timestamps && item.timestamps.length > 0 ? 'نقاط زمانی مصاحبه و ' : ''}اصطلاحات تخصصی`}
          </button>

          {expandedDetails && (
            <div className="mt-3 pt-3 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] grid gap-3 md:grid-cols-2 text-xs">
              {item.timestamps && item.timestamps.length > 0 && (
                <div>
                  <div className="font-semibold text-[#57534E] dark:text-[#9CA3AF] mb-1.5">
                    نقاط کلیدی زمان مصاحبه
                  </div>
                  <ul className="space-y-1">
                    {item.timestamps.map((ts, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="font-mono-tabular text-blue-700 dark:text-blue-400">{ts.time}</span>
                        <span className="text-[#27272A] dark:text-[#D1D5DB]">{ts.labelFa}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {item.terminology.length > 0 && (
                <div>
                  <div className="font-semibold text-[#57534E] dark:text-[#9CA3AF] mb-1.5">
                    واژه‌نامه ضروری
                  </div>
                  <dl className="space-y-1">
                    {item.terminology.map((t, i) => (
                      <div key={i}>
                        <dt className="font-semibold text-[#18181B] dark:text-[#F3F4F6] inline">
                          {t.term}:{' '}
                        </dt>
                        <dd className="text-[#57534E] dark:text-[#9CA3AF] inline">{t.explanationFa}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Topics & Reason (Clean unboxed links) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF] pb-3 mb-3 border-b border-[#E5E0D8]/70 dark:border-[#1F2937]">
        <div className="flex flex-wrap items-center gap-2">
          <span>موضوعات:</span>
          {item.topicIds.map((tid, idx) => (
            <span key={tid} className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectTopic(tid)}
                className="text-[#18181B] dark:text-[#E5E7EB] hover:text-blue-700 dark:hover:text-blue-400 underline decoration-[#D6CEBE] dark:decoration-[#374151] underline-offset-4"
              >
                {item.topicNamesFa[idx] ?? tid}
              </button>
              {idx < item.topicIds.length - 1 && <span aria-hidden="true">/</span>}
            </span>
          ))}
        </div>
        {item.relevanceReasons && item.relevanceReasons.length > 0 && (
          <span className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
            {item.relevanceReasons[0]}
          </span>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(item.id)}
            aria-label={`پسندیدن ${item.persianTitle}`}
            aria-pressed={Boolean(item.userLiked)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              item.userLiked
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                : 'border-[#E5E0D8] dark:border-[#374151] text-[#57534E] dark:text-[#D1D5DB] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${item.userLiked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{item.likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            aria-label={`ذخیره خصوصی ${item.persianTitle}`}
            aria-pressed={Boolean(item.userSaved)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              item.userSaved
                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300'
                : 'border-[#E5E0D8] dark:border-[#374151] text-[#57534E] dark:text-[#D1D5DB] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${item.userSaved ? 'fill-current' : ''}`} />
            <span>{item.userSaved ? 'ذخیره‌شده' : 'ذخیره'}</span>
          </button>

          <button
            type="button"
            onClick={() => onFeedback(item.id, 'not_interested')}
            aria-label={`عدم علاقه به ${item.persianTitle}`}
            title="کم‌اهمیت‌سازی موضوعات مشابه"
            className="p-2 rounded-lg border border-transparent hover:border-[#E5E0D8] dark:hover:border-[#374151] text-[#78716C] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6] transition-colors"
          >
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onFeedback(item.id, 'hidden')}
            aria-label={`پنهان کردن محتوای ${item.persianTitle}`}
            title="پنهان کردن این محتوا"
            className="p-2 rounded-lg border border-transparent hover:border-[#E5E0D8] dark:hover:border-[#374151] text-[#78716C] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6] transition-colors"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onHidePerson(item.authorId)}
            aria-label={`پنهان کردن مطالب ${item.authorNameFa}`}
            title={`پنهان کردن تمام مطالب ${item.authorNameFa}`}
            className="p-2 rounded-lg border border-transparent hover:border-[#E5E0D8] dark:hover:border-[#374151] text-[#78716C] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6] transition-colors"
          >
            <UserX className="w-3.5 h-3.5" />
          </button>
        </div>

        <a
          href={item.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenOriginal?.(item.id)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>مشاهده منبع اصلی</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
}

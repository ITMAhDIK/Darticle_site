import React from 'react';
import { Bookmark, ExternalLink, Heart, Sparkles, UserCheck, UserPlus } from 'lucide-react';
import type { ContentItem } from '../types/darticle';
import { formatContentTypeFa, formatDateFa, formatDomainFa, formatEntityTypeFa } from '../utils/labels';
import { EntityAvatar } from './EntityAvatar';

interface ContentCardProps {
  item: ContentItem;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleFollowAuthor: (entityId: string) => void;
  onLike: (contentId: string) => void;
  onSave: (contentId: string) => void;
  onOpenSource: (contentId: string, url: string) => void;
  showNotInterested?: boolean;
  onNotInterested?: (scopeType: 'content' | 'entity', targetId: string) => void;
}

export const ContentCard: React.FC<ContentCardProps> = ({
  item,
  onSelectEntity,
  onSelectTopic,
  onToggleFollowAuthor,
  onLike,
  onSave,
  onOpenSource,
  showNotInterested = false,
  onNotInterested,
}) => {
  return (
    <article className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 transition-colors hover:border-stone-300 dark:hover:border-slate-700">
      {/* Unboxed Editorial Kicker Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400 mb-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {item.feedSource && (
            <>
              <span
                className={
                  item.feedSource === 'following'
                    ? 'font-medium text-blue-800 dark:text-blue-400'
                    : 'font-medium text-amber-800 dark:text-amber-400'
                }
              >
                {item.feedSource === 'following' ? 'دنبال‌شده' : 'پیشنهادی'}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{formatContentTypeFa(item.contentType)}</span>
          <span aria-hidden="true">·</span>
          <span>{item.domains.map(formatDomainFa).join(' / ')}</span>
          <span aria-hidden="true">·</span>
          <time className="font-mono-tabular">{formatDateFa(item.publishedAt)}</time>
        </div>

        <button
          type="button"
          onClick={() => onToggleFollowAuthor(item.authorId)}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            item.authorFollowed
              ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
              : 'border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
          }`}
        >
          {item.authorFollowed ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
          <span>{item.authorFollowed ? 'دنبال می‌کنید' : 'دنبال کردن'}</span>
        </button>
      </div>

      {/* Author Byline */}
      <div className="flex flex-wrap items-center gap-2 mb-2.5 text-sm">
        <button
          type="button"
          onClick={() => onSelectEntity(item.authorId)}
          className="inline-flex items-center gap-2 font-semibold text-stone-900 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-400 transition-colors text-right"
        >
          <EntityAvatar
            nameFa={item.authorNameFa}
            name={item.authorName}
            imageUrl={item.authorImageUrl}
            entityType={item.authorEntityType}
            size="xs"
          />
          <span>{item.authorNameFa}</span>
        </button>
        <span className="text-xs text-stone-400 dark:text-slate-500 font-editorial-latin" dir="ltr">
          {item.authorName}
        </span>
        {item.authorEntityType && item.authorEntityType !== 'person' && (
          <span className="text-xs text-stone-500 dark:text-slate-400">
            · {formatEntityTypeFa(item.authorEntityType)}
          </span>
        )}
        {item.authorVerificationStatus === 'unverified' && (
          <span className="text-xs text-amber-700 dark:text-amber-400">· تاییدنشده</span>
        )}
      </div>

      {/* Persian & Original Titles (Persian title directly opens canonical external source) */}
      <h3 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-slate-50 leading-snug mb-1.5">
        <a
          href={item.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenSource(item.id, item.canonicalUrl)}
          className="group inline-flex items-baseline gap-1.5 hover:text-blue-800 dark:hover:text-blue-400 transition-colors"
        >
          <span>{item.persianTitle}</span>
          <ExternalLink
            className="w-3.5 h-3.5 text-stone-400 group-hover:text-blue-700 dark:group-hover:text-blue-400 shrink-0 translate-y-0.5 transition-colors"
            aria-hidden="true"
          />
        </a>
      </h3>
      <p className="text-xs text-stone-500 dark:text-slate-400 font-editorial-latin mb-3 truncate" dir="ltr">
        {item.originalTitle}
      </p>

      {/* Signal-Backed Reason (strictly real backend explanation, no hallucinated score) */}
      {item.relevanceReasons && item.relevanceReasons.length > 0 && (
        <p className="text-xs text-stone-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
          <span>{item.relevanceReasons.join(' · ')}</span>
        </p>
      )}

      {/* Persian Editorial Summary */}
      <p className="text-sm sm:text-[15px] text-stone-700 dark:text-slate-300 leading-relaxed mb-4">
        {item.persianSummary}
      </p>

      {/* Key Takeaways */}
      {item.keyTakeaways.length > 0 && (
        <ul className="space-y-1.5 text-xs sm:text-sm text-stone-600 dark:text-slate-300 border-t border-stone-100 dark:border-slate-800/80 pt-3 mb-4">
          {item.keyTakeaways.map((point, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono-tabular text-stone-400 dark:text-slate-500 select-none">
                {idx + 1}.
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Interactive Topics & Terminology */}
      {item.topicIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {item.topicIds.map((tid, idx) => (
            <button
              key={tid}
              type="button"
              onClick={() => onSelectTopic(tid)}
              className="text-xs text-stone-600 dark:text-slate-300 hover:text-blue-800 dark:hover:text-blue-300 border border-stone-200 dark:border-slate-700 rounded-md px-2.5 py-1 transition-colors"
            >
              # {item.topicNamesFa[idx] || tid}
            </button>
          ))}
        </div>
      )}

      {/* Action Bar: Like, Strictly Private Save, Original Source, Optional Explore-Only Not Interested */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onLike(item.id)}
            aria-label={`پسندیدن ${item.persianTitle}`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              item.userLiked
                ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${item.userLiked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{item.likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onSave(item.id)}
            aria-label={`ذخیره خصوصی ${item.persianTitle}`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              item.userSaved
                ? 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${item.userSaved ? 'fill-current' : ''}`} />
            <span>{item.userSaved ? 'ذخیره خصوصی شد' : 'ذخیره خصوصی'}</span>
          </button>

          {showNotInterested && onNotInterested && (
            <button
              type="button"
              onClick={() => onNotInterested('content', item.id)}
              className="text-xs text-stone-400 dark:text-slate-500 hover:text-stone-700 dark:hover:text-slate-300 px-2 py-1.5 rounded-md transition-colors"
              title="فقط پیشنهادهای کاوش را تنظیم می‌کند و محتوا را از جستجو یا خانه پنهان نمی‌کند"
            >
              عدم تمایل
            </button>
          )}
        </div>

        <a
          href={item.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenSource(item.id, item.canonicalUrl)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 dark:text-blue-400 hover:underline whitespace-nowrap"
        >
          <span>مطالعه منبع اصلی</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
};

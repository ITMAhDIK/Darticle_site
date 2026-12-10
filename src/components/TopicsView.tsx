import { useEffect, useState } from 'react';
import { ExternalLink, Scale } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, Topic, TopicPosition } from '../types/darticle';
import { ContentCard, formatPersianDate } from './ContentCard';

const STANCE_LABELS: Record<string, string> = {
  positive: 'موضع موافق / خوش‌بین',
  negative: 'موضع منتقد / هشداردهنده',
  conditional: 'موضع مشروط',
  neutral: 'موضع خنثی / تحلیلی',
};

interface TopicDetailResponse {
  topic: Topic;
  relatedTopics: Topic[];
  childrenTopics: Topic[];
  content: ContentItem[];
  positions: TopicPosition[];
  organizations: Array<{ id: string; name: string; name_fa: string; org_type: string }>;
  analysisMeta: { sourceCount: number; periodLabel: string };
}

interface TopicsViewProps {
  topics: Topic[];
  selectedTopicId: string | null;
  onSelectTopicId: (id: string) => void;
  onSelectPerson: (personId: string) => void;
  onToggleLike: (contentId: string) => void;
  onToggleSave: (contentId: string) => void;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => void;
  onHidePerson: (personId: string) => void;
}

export function TopicsView({
  topics,
  selectedTopicId,
  onSelectTopicId,
  onSelectPerson,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
}: TopicsViewProps) {
  const activeId = selectedTopicId || 'ai-agents';
  const [detail, setDetail] = useState<TopicDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<TopicDetailResponse>(`/api/v1/topics/${encodeURIComponent(activeId)}`)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  const roots = topics.filter((t) => !t.parentId);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
          هوش موضوعی و کشف ایده‌ها (Topic Intelligence)
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
          بررسی مستقل هر موضوع: مقایسه مواضع موافق، منتقد و مشروط متفکران بر پایه اسناد و نقل‌قول‌های معتبر.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Hierarchical Topic Tree */}
        <aside className="lg:col-span-4 min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold">درخت موضوعات</h2>
          <div className="space-y-4">
            {roots.map((root) => {
              const children = topics.filter((t) => t.parentId === root.id);
              return (
                <div key={root.id} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectTopicId(root.id)}
                    className={`w-full text-right text-xs font-bold px-2.5 py-1.5 rounded-lg transition-colors ${
                      activeId === root.id
                        ? 'bg-blue-700 text-white'
                        : 'text-[#18181B] dark:text-[#F3F4F6] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]'
                    }`}
                  >
                    {root.nameFa}
                  </button>
                  <ul className="pr-3 space-y-1">
                    {children.map((child) => (
                      <li key={child.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTopicId(child.id)}
                          className={`w-full text-right flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                            activeId === child.id
                              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                              : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6]'
                          }`}
                        >
                          <span>{child.nameFa}</span>
                          <span className="tabular-nums text-[11px]">{child.contentCount ?? 0}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Topic Intelligence & Consensus vs Disagreement */}
        <section className="lg:col-span-8 min-w-0 space-y-6">
          {loading || !detail ? (
            <div className="h-64 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] animate-pulse" />
          ) : (
            <>
              <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
                      {detail.topic.nameFa}
                    </h2>
                    <div dir="ltr" className="text-xs font-editorial-latin text-[#57534E] text-right">
                      {detail.topic.nameEn}
                    </div>
                  </div>
                  <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] tabular-nums">
                    منابع بررسی‌شده: {detail.analysisMeta.sourceCount} سند · {detail.analysisMeta.periodLabel}
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#27272A] dark:text-[#D1D5DB]">
                  {detail.topic.descriptionFa}
                </p>

                {detail.relatedTopics.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    <span>ایده‌ها و خوشه‌های مرتبط:</span>
                    {detail.relatedTopics.map((rt, i) => (
                      <span key={rt.id} className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTopicId(rt.id)}
                          className="text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          {rt.nameFa}
                        </button>
                        {i < detail.relatedTopics.length - 1 && <span aria-hidden="true">/</span>}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Consensus vs Disagreement Panel */}
              <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Scale className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    <span>اجماع در برابر اختلاف نظر (مستند به شواهد)</span>
                  </h3>
                  <span className="text-xs text-[#57534E] dark:text-[#9CA3AF] tabular-nums">
                    {detail.positions.length} موضع ثبت‌شده
                  </span>
                </div>

                {detail.positions.length === 0 ? (
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    هنوز موضعی برای این موضوع ثبت نشده است؛ دارتیکل اجماع مصنوعی تولید نمی‌کند.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {detail.positions.map((pos) => (
                      <div
                        key={pos.id}
                        className="min-w-0 p-4 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] bg-[#F9F7F3]/60 dark:bg-[#0B0F17]/60 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onSelectPerson(pos.personId)}
                            className="font-bold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700"
                          >
                            {pos.personNameFa}
                          </button>
                          <span
                            className={`font-medium ${
                              pos.stance === 'positive'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : pos.stance === 'negative'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {STANCE_LABELS[pos.stance] ?? pos.stance}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#27272A] dark:text-[#D1D5DB] break-words">
                          {pos.summaryFa}
                        </p>
                        <blockquote
                          dir="ltr"
                          className="text-[11px] font-editorial-latin italic text-[#57534E] dark:text-[#9CA3AF] text-left pt-1 break-words"
                        >
                          “{pos.evidenceQuote}”
                        </blockquote>
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                          <span>
                            {pos.isDirectStatement ? 'بیان مستقیم' : 'استنباط تحلیلی'} ·{' '}
                            {formatPersianDate(pos.publishedAt)}
                          </span>
                          <a
                            href={pos.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <span>سند</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Topic Content */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6]">
                  مطالب منتشرشده درباره {detail.topic.nameFa}
                </h3>
                {detail.content.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onSelectPerson={onSelectPerson}
                    onSelectTopic={onSelectTopicId}
                    onToggleLike={onToggleLike}
                    onToggleSave={onToggleSave}
                    onFeedback={onFeedback}
                    onHidePerson={onHidePerson}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

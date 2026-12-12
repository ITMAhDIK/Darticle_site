import React, { useEffect, useState } from 'react';
import { Compass, Plus, UserPlus } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, UserProfile } from '../types/darticle';
import { ContentCard } from './ContentCard';

interface HomeViewProps {
  user: UserProfile | null;
  onOpenAuth: () => void;
  onNavigate: (tab: 'explore' | 'topics' | 'my_world') => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onLike: (contentId: string) => Promise<void>;
  onSave: (contentId: string) => Promise<void>;
  onOpenSource: (contentId: string, url: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  onOpenAuth,
  onNavigate,
  onSelectEntity,
  onSelectTopic,
  onToggleFollowEntity,
  onLike,
  onSave,
  onOpenSource,
}) => {
  const [domain, setDomain] = useState('all');
  const [contentType, setContentType] = useState('all');
  const [items, setItems] = useState<ContentItem[]>([]);
  const [meta, setMeta] = useState({ followedCount: 0, recommendedCount: 0, isEmptyOnboarding: false });
  const [loading, setLoading] = useState(true);

  const loadHome = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (domain !== 'all') qs.set('domain', domain);
      if (contentType !== 'all') qs.set('contentType', contentType);
      const res = await apiFetch<{
        items: ContentItem[];
        followedCount: number;
        recommendedCount: number;
        isEmptyOnboarding: boolean;
      }>(`/api/v1/home?${qs.toString()}`);
      setItems(res.items);
      setMeta({
        followedCount: res.followedCount,
        recommendedCount: res.recommendedCount,
        isEmptyOnboarding: res.isEmptyOnboarding,
      });
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHome();
  }, [user?.id, domain, contentType]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs text-stone-500 dark:text-slate-400 mb-1">
            جریان اختصاصی مطالب از افراد، سازمان‌ها و موضوعات دنبال‌شده شما
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-50">
            خانه تحلیلی شما
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
            {[
              ['all', 'همه حوزه‌ها'],
              ['ai', 'هوش مصنوعی'],
              ['finance', 'مالی'],
              ['startups', 'استارتاپ‌ها'],
              ['technology', 'فناوری'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDomain(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  domain === val
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="فیلتر نوع محتوا"
            value={contentType}
            onChange={(e) => setContentType(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">همه قالب‌ها</option>
            <option value="article">مقالات</option>
            <option value="interview">مصاحبه‌ها</option>
            <option value="tweet">توییت‌ها</option>
          </select>
        </div>
      </div>

      {!user || meta.isEmptyOnboarding ? (
        <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center max-w-2xl mx-auto">
          <h2 className="text-xl font-bold text-stone-900 dark:text-slate-100 mb-2">
            جریان خانه شما بر پایه انتخاب‌های شخصی شکل می‌گیرد
          </h2>
          <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed mb-6">
            برای پر شدن صفحه خانه، می‌توانید افراد، شرکت‌ها، آزمایشگاه‌های پژوهشی یا موضوعات کلیدی را دنبال کنید. در بخش کاوش نیز پیشنهادهای هوشمند بر اساس علایق شما آماده است.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-medium transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>ورود / شروع سریع مهمان</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-stone-200 dark:border-slate-700 text-sm font-medium hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>مرور بخش کاوش</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('topics')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-stone-200 dark:border-slate-700 text-sm font-medium hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>دنبال کردن موضوعات</span>
            </button>
          </div>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-44 rounded-xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
            <span>
              <strong className="tabular-nums text-stone-900 dark:text-slate-200">{meta.followedCount}</strong> مطلب از دنبال‌شده‌ها ·{' '}
              <strong className="tabular-nums text-stone-900 dark:text-slate-200">{meta.recommendedCount}</strong> پیشنهاد موضوعی
            </span>
          </div>
          {items.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              onSelectEntity={onSelectEntity}
              onSelectTopic={onSelectTopic}
              onToggleFollowAuthor={async (eid) => {
                await onToggleFollowEntity(eid);
                void loadHome();
              }}
              onLike={async (cid) => {
                await onLike(cid);
                void loadHome();
              }}
              onSave={async (cid) => {
                await onSave(cid);
                void loadHome();
              }}
              onOpenSource={onOpenSource}
            />
          ))}
        </div>
      )}
    </div>
  );
};

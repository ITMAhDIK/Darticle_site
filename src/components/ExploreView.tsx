import React, { useEffect, useState } from 'react';
import { Building2, Sparkles, UserCheck, UserPlus, XCircle } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, Person, Topic, UserProfile } from '../types/darticle';
import { formatDomainFa, formatEntityTypeFa } from '../utils/labels';
import { ContentCard } from './ContentCard';
import { EntityAvatar } from './EntityAvatar';

interface ScoredExploreEntity {
  entity: Person;
  exploreScore: number;
  reasons: string[];
  alreadyFollowed: boolean;
}

interface ExploreResponse {
  recommendedForYou: ScoredExploreEntity[];
  sections: {
    importantPeople: ScoredExploreEntity[];
    aiLeaders: ScoredExploreEntity[];
    investors: ScoredExploreEntity[];
    founders: ScoredExploreEntity[];
    companiesAndLabs: ScoredExploreEntity[];
    fundsAndVcs: ScoredExploreEntity[];
  };
  recommendedContent: ContentItem[];
  trendingTopics: Topic[];
}

interface ExploreViewProps {
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onToggleFollowTopic: (topicId: string) => Promise<void>;
  onLike: (contentId: string) => Promise<void>;
  onSave: (contentId: string) => Promise<void>;
  onOpenSource: (contentId: string, url: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  user,
  onOpenAuth,
  onSelectEntity,
  onSelectTopic,
  onToggleFollowEntity,
  onToggleFollowTopic,
  onLike,
  onSave,
  onOpenSource,
}) => {
  const [domain, setDomain] = useState('all');
  const [activeShelf, setActiveShelf] = useState<
    'recommended' | 'importantPeople' | 'aiLeaders' | 'investors' | 'founders' | 'companiesAndLabs' | 'fundsAndVcs'
  >('recommended');
  const [data, setData] = useState<ExploreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadExplore = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (domain !== 'all') qs.set('domain', domain);
      const res = await apiFetch<ExploreResponse>(`/api/v1/explore?${qs.toString()}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadExplore();
  }, [user?.id, domain]);

  const handleNotInterested = async (scopeType: 'entity' | 'topic' | 'content', targetId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiFetch('/api/v1/explore/not-interested', {
        method: 'POST',
        body: JSON.stringify({ scopeType, targetId, action: 'add' }),
      });
      setToast('تنظیم «عدم تمایل» فقط برای کاوش ثبت شد (از پروفایل خود می‌توانید آن را برگردانید).');
      void loadExplore();
    } catch {
      // ignore
    }
  };

  const activeEntities = !data
    ? []
    : activeShelf === 'recommended'
      ? data.recommendedForYou
      : data.sections[activeShelf] || [];

  return (
    <div className="space-y-8">
      {/* Editorial Hero Section */}
      <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-800 dark:text-blue-400 mb-2">
              موتور کشف ترکیبی دارتیکل ۲.۰
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-50 leading-snug mb-2">
              کاوش اندیشمندان، شرکت‌های کلیدی، آزمایشگاه‌ها و صندوق‌ها
            </h1>
            <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
              پیشنهادهای این بخش بر اساس شبکه ارتباطات مستند، اعتبار حرفه‌ای و موضوعات مورد علاقه شما محاسبه می‌شوند و مستقل از فهرست دنبال‌شده‌های خانه هستند.
            </p>
          </div>

          <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg shrink-0">
            {[
              ['all', 'همه حوزه‌ها'],
              ['ai', 'هوش مصنوعی'],
              ['finance', 'بازارهای مالی'],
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
        </div>
      </section>

      {toast && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-stone-100 dark:bg-slate-800 text-xs text-stone-700 dark:text-slate-200">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-stone-500 hover:text-stone-900">
            بستن
          </button>
        </div>
      )}

      {/* Entity Discovery Shelves */}
      <section className="space-y-4">
        <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
          {[
            ['recommended', 'پیشنهادی برای شما'],
            ['importantPeople', 'چهره‌های مرجع'],
            ['aiLeaders', 'رهبران هوش مصنوعی'],
            ['investors', 'سرمایه‌گذاران'],
            ['founders', 'بنیان‌گذاران'],
            ['companiesAndLabs', 'شرکت‌ها و آزمایشگاه‌ها'],
            ['fundsAndVcs', 'صندوق‌ها و VCها'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveShelf(key as typeof activeShelf)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                activeShelf === key
                  ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                  : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : activeEntities.length === 0 ? (
          <div className="p-8 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
            در این بخش با فیلتر فعلی موردی یافت نشد.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeEntities.map(({ entity, reasons, alreadyFollowed }) => (
              <div
                key={entity.id}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="text-xs text-stone-500 dark:text-slate-400">
                      {formatEntityTypeFa(entity.entityType)} · {entity.domains.map(formatDomainFa).join(' / ')}
                    </div>
                    {!alreadyFollowed && (
                      <button
                        type="button"
                        onClick={() => void handleNotInterested('entity', entity.id)}
                        title="عدم نمایش در پیشنهادهای کاوش"
                        className="text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 p-1"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectEntity(entity.id)}
                    className="text-right w-full group flex items-center gap-3 mb-2"
                  >
                    <EntityAvatar
                      nameFa={entity.nameFa}
                      name={entity.name}
                      imageUrl={entity.imageUrl}
                      entityType={entity.entityType}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-stone-900 dark:text-slate-100 group-hover:text-blue-800 dark:group-hover:text-blue-400 transition-colors flex items-center gap-1.5 truncate">
                        {entity.entityType !== 'person' && !entity.imageUrl && (
                          <Building2 className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                        )}
                        <span className="truncate">{entity.nameFa}</span>
                      </h3>
                      <div className="text-xs text-stone-400 font-editorial-latin truncate" dir="ltr">
                        {entity.name}
                      </div>
                    </div>
                  </button>

                  <p className="text-xs font-medium text-stone-700 dark:text-slate-300 mb-2">
                    {entity.titleFa}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {entity.shortBioFa}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-slate-800">
                  {reasons.length > 0 && (
                    <div className="text-[11px] text-stone-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span className="truncate">{reasons[0]}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectEntity(entity.id)}
                      className="text-xs font-medium text-blue-800 dark:text-blue-400 hover:underline"
                    >
                      مشاهده پروفایل کامل
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onToggleFollowEntity(entity.id);
                        void loadExplore();
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        alreadyFollowed
                          ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                          : 'border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {alreadyFollowed ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                      <span>{alreadyFollowed ? 'دنبال می‌شود' : 'دنبال کردن'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Trending Topics Strip */}
      {data && data.trendingTopics.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">موضوعات فعال و پربحث</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.trendingTopics.slice(0, 8).map((t) => (
              <div
                key={t.id}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectTopic(t.id)}
                  className="text-right min-w-0"
                >
                  <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate hover:text-blue-800">
                    {t.nameFa}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    {formatDomainFa(String(t.domain))} · <span className="tabular-nums">{t.contentCount ?? 0}</span> مطلب
                  </div>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onToggleFollowTopic(t.id);
                    void loadExplore();
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border whitespace-nowrap shrink-0 ${
                    t.isFollowed
                      ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                      : 'border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300'
                  }`}
                >
                  {t.isFollowed ? 'دنبال می‌شود' : 'دنبال'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Content Discovery Stream */}
      {data && data.recommendedContent.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
            تحلیل‌ها و منابع پیشنهادی برای کاوش
          </h2>
          <div className="space-y-4">
            {data.recommendedContent.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onSelectEntity={onSelectEntity}
                onSelectTopic={onSelectTopic}
                onToggleFollowAuthor={async (eid) => {
                  await onToggleFollowEntity(eid);
                  void loadExplore();
                }}
                onLike={async (cid) => {
                  await onLike(cid);
                  void loadExplore();
                }}
                onSave={async (cid) => {
                  await onSave(cid);
                  void loadExplore();
                }}
                onOpenSource={onOpenSource}
                showNotInterested
                onNotInterested={handleNotInterested}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

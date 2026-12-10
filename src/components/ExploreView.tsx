import { useState } from 'react';
import { ArrowUpLeft, Layers, Sparkles } from 'lucide-react';
import type { CollectionItem, ContentItem, Person, Topic } from '../types/darticle';
import { ContentCard } from './ContentCard';

interface ExploreViewProps {
  items: ContentItem[];
  loading: boolean;
  tab: 'for_you' | 'latest' | 'most_liked';
  domainFilter: string;
  typeFilter: string;
  dateFilter: string;
  topicFilter: string;
  topics: Topic[];
  newKols: Person[];
  collections: CollectionItem[];
  onChangeTab: (tab: 'for_you' | 'latest' | 'most_liked') => void;
  onChangeDomain: (domain: string) => void;
  onChangeType: (type: string) => void;
  onChangeDate: (date: string) => void;
  onChangeTopic: (topicId: string) => void;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onSelectCollection: () => void;
  onToggleLike: (contentId: string) => void;
  onToggleSave: (contentId: string) => void;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => void;
  onHidePerson: (personId: string) => void;
  onOpenOriginal: (contentId: string) => void;
}

export function ExploreView({
  items,
  loading,
  tab,
  domainFilter,
  typeFilter,
  dateFilter,
  topicFilter,
  topics,
  newKols,
  collections,
  onChangeTab,
  onChangeDomain,
  onChangeType,
  onChangeDate,
  onChangeTopic,
  onSelectPerson,
  onSelectTopic,
  onSelectCollection,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
  onOpenOriginal,
}: ExploreViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const leadItem = items[0];
  const restItems = items.slice(1);

  return (
    <div className="space-y-8">
      {/* Editorial Masthead Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E5E0D8] dark:border-[#1F2937] bg-[#18181B] min-h-[15rem] md:min-h-[16rem] flex flex-col justify-end">
        {!heroImgError ? (
          <img
            src="/src/assets/images/darticle_editorial_hero_1796917312527.jpg"
            alt="تحریریه و رصدخانه دانش دارتیکل"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950" />
        )}
        <div className="relative z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/25 p-5 sm:p-6 md:p-8 flex flex-col justify-end min-h-[15rem] md:min-h-[16rem]">
          <div className="w-full max-w-3xl text-right">
            <p className="text-xs text-stone-300 mb-2">
              پلتفرم هوش دانش · بازارهای مالی · هوش مصنوعی · استارتاپ‌ها
            </p>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug text-balance">
              ایده‌ها، تحلیل‌ها و پیوندهای پنهان میان متفکران تاثیرگذار جهان
            </h1>
            <p className="text-xs sm:text-sm text-stone-200 mt-2 max-w-2xl leading-relaxed">
              خلاصه‌سازی دقیق فارسی با حفظ لینک منبع اصلی، رتبه‌بندی شخصی‌سازی‌شده در هر حوزه و کشف همگرایی یا اختلاف نظر کارشناسان.
            </p>
          </div>
        </div>
      </section>

      {/* Primary Controls Bar: Feed Tabs + Filters */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
          {[
            { id: 'for_you', label: 'برای شما' },
            { id: 'latest', label: 'تازه‌ترین‌ها' },
            { id: 'most_liked', label: 'محبوب‌ترین‌ها' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id as 'for_you' | 'latest' | 'most_liked')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <label className="sr-only" htmlFor="explore-domain-filter">فیلتر حوزه</label>
          <select
            id="explore-domain-filter"
            value={domainFilter}
            onChange={(e) => onChangeDomain(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] max-w-full min-w-0"
          >
            <option value="all">همه حوزه‌ها</option>
            <option value="ai">هوش مصنوعی</option>
            <option value="finance">بازارهای مالی</option>
            <option value="startups">استارتاپ‌ها</option>
            <option value="technology">فناوری</option>
          </select>

          <label className="sr-only" htmlFor="explore-type-filter">فیلتر نوع محتوا</label>
          <select
            id="explore-type-filter"
            value={typeFilter}
            onChange={(e) => onChangeType(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] max-w-full min-w-0"
          >
            <option value="all">همه قالب‌ها</option>
            <option value="article">مقاله</option>
            <option value="interview">مصاحبه</option>
            <option value="tweet">توییت و رشته‌توییت</option>
          </select>

          <label className="sr-only" htmlFor="explore-topic-filter">فیلتر موضوع</label>
          <select
            id="explore-topic-filter"
            value={topicFilter}
            onChange={(e) => onChangeTopic(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] max-w-full min-w-0"
          >
            <option value="all">همه موضوعات</option>
            {topics.map((tp) => (
              <option key={tp.id} value={tp.id}>
                {tp.nameFa}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="explore-date-filter">بازه زمانی</label>
          <select
            id="explore-date-filter"
            value={dateFilter}
            onChange={(e) => onChangeDate(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] max-w-full min-w-0"
          >
            <option value="all">کل بازه انتشار</option>
            <option value="24h">۲۴ ساعت اخیر</option>
            <option value="7d">۷ روز اخیر</option>
          </select>
        </div>
      </section>

      {/* Main Two-Column Editorial Canvas (Main Feed + Intelligence Rail) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-5">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((k) => (
                <div
                  key={k}
                  className="h-48 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] bg-white/60 dark:bg-[#111827]/60 animate-pulse"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-[#18181B] dark:text-[#F3F4F6]">
                محتوایی با فیلترهای انتخاب‌شده یافت نشد.
              </p>
              <button
                type="button"
                onClick={() => {
                  onChangeDomain('all');
                  onChangeType('all');
                  onChangeTopic('all');
                  onChangeDate('all');
                }}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors"
              >
                بازنشانی فیلترها
              </button>
            </div>
          ) : (
            <>
              {leadItem && (
                <div>
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>گزیده اول خوراک شما</span>
                  </div>
                  <ContentCard
                    item={leadItem}
                    onSelectPerson={onSelectPerson}
                    onSelectTopic={onSelectTopic}
                    onToggleLike={onToggleLike}
                    onToggleSave={onToggleSave}
                    onFeedback={onFeedback}
                    onHidePerson={onHidePerson}
                    onOpenOriginal={onOpenOriginal}
                  />
                </div>
              )}

              {restItems.map((item) => (
                <ContentCard
                  key={item.id}
                  item={item}
                  onSelectPerson={onSelectPerson}
                  onSelectTopic={onSelectTopic}
                  onToggleLike={onToggleLike}
                  onToggleSave={onToggleSave}
                  onFeedback={onFeedback}
                  onHidePerson={onHidePerson}
                  onOpenOriginal={onOpenOriginal}
                />
              ))}
            </>
          )}
        </div>

        {/* Right Intelligence Margin Rail */}
        <aside className="lg:col-span-4 min-w-0 space-y-6">
          {/* Trending Topics */}
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6] pb-3 mb-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
              موضوعات داغ و فعال
            </h2>
            <ul className="divide-y divide-[#E5E0D8]/60 dark:divide-[#1F2937]">
              {topics
                .filter((t) => (t.contentCount ?? 0) > 0)
                .slice(0, 6)
                .map((topic) => (
                  <li key={topic.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectTopic(topic.id)}
                      className="min-w-0 text-right text-sm font-medium text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                    >
                      {topic.nameFa}
                    </button>
                    <span className="text-xs tabular-nums text-[#57534E] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
                      {topic.contentCount} سند · {topic.kolCount} متفکر
                    </span>
                  </li>
                ))}
            </ul>
          </div>

          {/* Suggested Collections */}
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
              <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>مجموعه‌های پیشنهادی</span>
              </h2>
              <button
                type="button"
                onClick={onSelectCollection}
                className="text-xs text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
              >
                <span>مشاهده همه</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-3">
              {collections.slice(0, 3).map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={onSelectCollection}
                  className="w-full text-right group block pb-3 border-b last:border-b-0 border-[#E5E0D8]/60 dark:border-[#1F2937]"
                >
                  <div className="text-sm font-semibold text-[#18181B] dark:text-[#F3F4F6] group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                    {col.name}
                  </div>
                  <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-1 tabular-nums">
                    {col.personIds.length} متفکر · {col.followerCount} دنبال‌کننده
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Featured / New KOLs */}
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5">
            <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6] pb-3 mb-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
              متفکران تازه‌افزوده‌شده و شاخص
            </h2>
            <ul className="space-y-3">
              {newKols.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPerson(p.id)}
                    className="w-full text-right flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#18181B] dark:text-[#F3F4F6] group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                        {p.nameFa}
                      </div>
                      <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] truncate">
                        {p.titleFa}
                      </div>
                    </div>
                    <span className="text-[11px] text-[#78716C] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
                      {p.verificationStatus === 'verified' ? 'تاییدشده' : 'تاییدنشده'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

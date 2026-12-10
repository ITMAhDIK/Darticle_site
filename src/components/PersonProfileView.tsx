import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  GitCompare,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, DomainSlug, Person, RelationshipEdge } from '../types/darticle';
import { ContentCard, formatPersianDate } from './ContentCard';

const DOMAIN_LABELS: Record<DomainSlug, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
};

interface PersonProfileResponse {
  person: Person;
  articles: ContentItem[];
  interviews: ContentItem[];
  tweets: ContentItem[];
  relationships: RelationshipEdge[];
  scorecard: {
    editorialRanks: Partial<Record<DomainSlug, number>>;
    totalPublishedItems: number;
    totalPublicLikes: number;
    relationshipCount: number;
    topicCoverageCount: number;
  };
}

interface PersonProfileViewProps {
  personId: string;
  backLabel?: string;
  onBack: () => void;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onCompareWith: (personId: string) => void;
  onAddToUniverse: (personId: string) => void;
  onToggleLike: (contentId: string) => void;
  onToggleSave: (contentId: string) => void;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => void;
  onHidePerson: (personId: string) => void;
}

export function PersonProfileView({
  personId,
  backLabel,
  onBack,
  onSelectPerson,
  onSelectTopic,
  onCompareWith,
  onAddToUniverse,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
}: PersonProfileViewProps) {
  const [data, setData] = useState<PersonProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'articles' | 'interviews' | 'tweets' | 'timeline'>('articles');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<PersonProfileResponse>(`/api/v1/people/${encodeURIComponent(personId)}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personId]);

  if (loading) {
    return <div className="h-72 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] animate-pulse" />;
  }
  if (!data) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm">پروفایل متفکر یافت نشد.</p>
        <button type="button" onClick={onBack} className="mt-3 text-xs text-blue-700 hover:underline">
          بازگشت
        </button>
      </div>
    );
  }

  const { person, articles, interviews, tweets, relationships, scorecard } = data;
  const tabContent =
    activeTab === 'articles' ? articles : activeTab === 'interviews' ? interviews : tweets;

  return (
    <div className="space-y-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          data-testid="profile-back-btn"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{backLabel ?? 'بازگشت به فهرست'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddToUniverse(person.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>افزودن به جهان من</span>
          </button>
          <button
            type="button"
            onClick={() => onCompareWith(person.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800"
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>مقایسه</span>
          </button>
        </div>
      </div>

      {/* Research Identity Header */}
      <section className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-2xl p-4 sm:p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-2xl md:text-3xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
                {person.nameFa}
              </h1>
              <span dir="ltr" className="text-base font-editorial-latin text-[#57534E] dark:text-[#9CA3AF]">
                {person.name}
              </span>
              {person.verificationStatus === 'verified' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>هویت تاییدشده</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>پروفایل تاییدنشده</span>
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-[#27272A] dark:text-[#E5E7EB]">
              {person.titleFa} <span className="text-[#78716C] mx-1">·</span>{' '}
              <span dir="ltr" className="text-xs text-[#57534E] dark:text-[#9CA3AF]">{person.title}</span>
            </p>
            <p className="text-sm leading-relaxed text-[#57534E] dark:text-[#D1D5DB] mt-3 max-w-3xl">
              {person.shortBioFa}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs shrink-0">
            {person.officialWebsite && (
              <a
                href={person.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
              >
                <span>وب‌سایت رسمی</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {person.socialAccounts.x && (
              <a
                href={person.socialAccounts.x}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
              >
                <span>حساب X</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Multi-Dimensional Taxonomy & Provenance Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-[#E5E0D8] dark:border-[#1F2937] text-xs">
          <div>
            <div className="text-[#78716C] dark:text-[#9CA3AF] mb-1">حوزه‌های فعالیت</div>
            <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">
              {person.domains.map((d) => DOMAIN_LABELS[d] ?? d).join(' · ')}
            </div>
            <div className="text-[#57534E] dark:text-[#9CA3AF] mt-1">
              نقش‌ها: {person.roles.join(' / ')}
            </div>
          </div>

          <div>
            <div className="text-[#78716C] dark:text-[#9CA3AF] mb-1">سن و پیشینه</div>
            <div className="font-semibold tabular-nums text-[#18181B] dark:text-[#F3F4F6]">
              {person.age !== null ? `${person.age} سال` : 'یافت نشد'}
              {person.nationality ? ` · ${person.nationality}` : ''}
            </div>
            <div className="text-[#57534E] dark:text-[#9CA3AF] mt-1 tabular-nums">
              شروع فعالیت: {person.careerStartYear ?? 'یافت نشد'}
            </div>
          </div>

          <div>
            <div className="text-[#78716C] dark:text-[#9CA3AF] mb-1">برآورد دارایی خالص</div>
            <div className="font-semibold tabular-nums text-[#18181B] dark:text-[#F3F4F6]">
              {person.netWorthUsdBillions !== null
                ? `${person.netWorthUsdBillions.toFixed(1)} میلیارد دلار`
                : 'یافت نشد'}
            </div>
            {person.netWorthProvenance?.sourceName && (
              <div className="text-[11px] text-[#57534E] dark:text-[#9CA3AF] mt-1">
                منبع: {person.netWorthProvenance.sourceName} ({person.netWorthProvenance.effectiveDate})
              </div>
            )}
          </div>

          <div>
            <div className="text-[#78716C] dark:text-[#9CA3AF] mb-1">کارنامه در دارتیکل (تحریریه مجزا از لایک)</div>
            <div className="font-semibold tabular-nums text-[#18181B] dark:text-[#F3F4F6]">
              {scorecard.totalPublishedItems} سند · {scorecard.relationshipCount} پیوند شبکه
            </div>
            <div className="text-[#57534E] dark:text-[#9CA3AF] mt-1 tabular-nums">
              {Object.entries(scorecard.editorialRanks)
                .map(([d, r]) => `رتبه تحریریه ${DOMAIN_LABELS[d as DomainSlug] ?? d}: #${r}`)
                .join(' · ') || 'رتبه تحریریه ثبت‌نشده'}
            </div>
          </div>
        </div>

        {/* Conditional Investment Profile */}
        {person.investmentProfile?.isInvestor && (
          <div className="pt-5 border-t border-[#E5E0D8] dark:border-[#1F2937] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#18181B] dark:text-[#F3F4F6]">پروفایل سرمایه‌گذاری</span>
              <span className="text-[#78716C] dark:text-[#9CA3AF]">
                {person.investmentProfile.analysisType === 'public_disclosure'
                  ? 'مستند به اظهارات و افشای عمومی'
                  : 'سنتز تحلیلی هوش مصنوعی'}
              </span>
            </div>
            <p className="text-sm text-[#27272A] dark:text-[#D1D5DB]">
              {person.investmentProfile.philosophyFa}
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-[#57534E] dark:text-[#9CA3AF] pt-1">
              <span>افق سرمایه‌گذاری: {person.investmentProfile.horizon}</span>
              <span>دارایی‌های ترجیحی: {person.investmentProfile.preferredAssets.join('، ')}</span>
              {person.strategies.length > 0 && <span>استراتژی‌ها: {person.strategies.join(' · ')}</span>}
            </div>
          </div>
        )}
      </section>

      {/* Content & Timeline Tabs */}
      <section className="space-y-4">
        <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
          {[
            { id: 'articles', label: `مقالات (${articles.length})` },
            { id: 'interviews', label: `مصاحبه‌ها (${interviews.length})` },
            { id: 'tweets', label: `توییت‌ها (${tweets.length})` },
            { id: 'timeline', label: `خط زمانی دیدگاه‌ها و روابط (${(person.beliefsTimeline?.length ?? 0) + relationships.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                  : 'text-[#57534E] dark:text-[#9CA3AF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'timeline' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6]">
                روند زمانی باورها و مواضع مستند
              </h2>
              {!person.beliefsTimeline || person.beliefsTimeline.length === 0 ? (
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                  موضع موضوعی مستقیمی پس از تاریخ راه‌اندازی ثبت نشده است.
                </p>
              ) : (
                <ul className="space-y-4">
                  {person.beliefsTimeline.map((b) => (
                    <li key={b.id} className="pb-4 border-b last:border-b-0 border-[#E5E0D8]/60 dark:border-[#1F2937]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#9CA3AF] mb-1">
                        <button
                          type="button"
                          onClick={() => onSelectTopic(b.topicId)}
                          className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          {b.topicNameFa}
                        </button>
                        <span className="tabular-nums">{formatPersianDate(b.date)}</span>
                      </div>
                      <p className="text-sm text-[#18181B] dark:text-[#F3F4F6] mb-1.5 break-words">{b.summaryFa}</p>
                      <a
                        href={b.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#57534E] hover:text-blue-700 inline-flex items-center gap-1 break-words max-w-full"
                      >
                        <span className="break-words">منبع: {b.sourceTitle}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6]">
                پیوندها و عضویت‌های سازمانی تاییدشده
              </h2>
              {relationships.length === 0 ? (
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">رابطه‌ای در شبکه جهانی ثبت نشده است.</p>
              ) : (
                <ul className="space-y-3">
                  {relationships.map((rel) => {
                    const otherId = rel.sourceId === person.id ? rel.targetId : rel.sourceId;
                    const otherIsPerson = (rel.sourceId === person.id ? rel.targetType : rel.sourceType) === 'person';
                    return (
                      <li
                        key={rel.id}
                        className="pb-3 border-b last:border-b-0 border-[#E5E0D8]/60 dark:border-[#1F2937] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">
                            {rel.relationshipLabelFa}
                          </span>
                          <span className="text-[#78716C]">{rel.status === 'confirmed' ? 'تاییدشده' : 'مستند'}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[#57534E] dark:text-[#9CA3AF]">
                          {otherIsPerson ? (
                            <button
                              type="button"
                              onClick={() => onSelectPerson(otherId)}
                              className="text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              مشاهده پروفایل: {otherId}
                            </button>
                          ) : (
                            <span>نهاد/سازمان: {otherId}</span>
                          )}
                          {rel.evidenceUrl && (
                            <a
                              href={rel.evidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:underline"
                            >
                              <span>مدرک</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : tabContent.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-8 text-center text-xs text-[#57534E] dark:text-[#9CA3AF]">
            محتوایی در این بخش پس از تاریخ فعال‌سازی منبع ثبت نشده است (دارتیکل بازگردانی تاریخی انجام نمی‌دهد).
          </div>
        ) : (
          <div className="space-y-4">
            {tabContent.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onSelectPerson={onSelectPerson}
                onSelectTopic={onSelectTopic}
                onToggleLike={onToggleLike}
                onToggleSave={onToggleSave}
                onFeedback={onFeedback}
                onHidePerson={onHidePerson}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

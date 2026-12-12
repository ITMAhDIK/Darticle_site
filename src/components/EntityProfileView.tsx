import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Edit3,
  ExternalLink,
  GitBranch,
  TrendingUp,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type {
  CareerEventRecord,
  ContentItem,
  InvestmentRecord,
  Person,
  RelationshipEdge,
  UserProfile,
} from '../types/darticle';
import {
  formatCompanyOutcomeFa,
  formatDateFa,
  formatDomainFa,
  formatEntityTypeFa,
  formatInvestmentCategoryFa,
} from '../utils/labels';
import { ContentCard } from './ContentCard';
import { EntityAvatar } from './EntityAvatar';
import { EditorialLoader } from './EditorialLoader';

interface CareerGraphPayload {
  nodes: Array<{
    id: string;
    label: string;
    roleLabelFa: string;
    nodeType: 'center' | 'company' | 'person';
    companyOutcome: string;
    startDate: string | null;
    endDate: string | null;
    isCurrent: boolean;
    x: number;
    y: number;
  }>;
  edges: Array<{
    id: string;
    sourceId: string;
    targetId: string;
    labelFa: string;
    period: string;
  }>;
}

interface EntityDetailResponse {
  entity: Person;
  articles: ContentItem[];
  interviews: ContentItem[];
  tweets: ContentItem[];
  careerEvents: CareerEventRecord[];
  careerGraph: CareerGraphPayload;
  investments: InvestmentRecord[];
  relationships: RelationshipEdge[];
}

interface EntityProfileViewProps {
  entityId: string;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onBack: () => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onLike: (contentId: string) => Promise<void>;
  onSave: (contentId: string) => Promise<void>;
  onOpenSource: (contentId: string, url: string) => void;
}

type ProfileTab = 'articles' | 'interviews' | 'tweets' | 'career' | 'investments' | 'timeline';

export const EntityProfileView: React.FC<EntityProfileViewProps> = ({
  entityId,
  user,
  onOpenAuth,
  onBack,
  onSelectEntity,
  onSelectTopic,
  onToggleFollowEntity,
  onLike,
  onSave,
  onOpenSource,
}) => {
  const [data, setData] = useState<EntityDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProfileTab>('career');
  const [investmentFilter, setInvestmentFilter] = useState<'all' | 'direct' | 'fund_investment' | 'affiliated_firm'>('all');
  const [selectedCareerNodeId, setSelectedCareerNodeId] = useState<string | null>(null);

  // Propose Edit Modal
  const [proposeOpen, setProposeOpen] = useState(false);
  const [editTitleFa, setEditTitleFa] = useState('');
  const [editBioFa, setEditBioFa] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editSourceUrl, setEditSourceUrl] = useState('');
  const [editRationaleFa, setEditRationaleFa] = useState('');
  const [proposeMsg, setProposeMsg] = useState<string | null>(null);
  const [proposeErr, setProposeErr] = useState<string | null>(null);

  const loadEntity = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<EntityDetailResponse>(`/api/v1/entities/${encodeURIComponent(entityId)}`);
      setData(res);
      setEditTitleFa(res.entity.titleFa || '');
      setEditBioFa(res.entity.shortBioFa || '');
      setEditWebsite(res.entity.officialWebsite || '');
      if (res.articles.length > 0) {
        setActiveTab('articles');
      } else if (res.careerEvents.length > 0 || res.entity.lifeStoryFa) {
        setActiveTab('career');
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEntity();
  }, [entityId, user?.id]);

  useEffect(() => {
    if (!proposeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProposeOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proposeOpen]);

  const filteredInvestments = useMemo(() => {
    if (!data) return [];
    const list = [...data.investments].sort((a, b) => a.investmentDate.localeCompare(b.investmentDate));
    if (investmentFilter === 'all') return list;
    return list.filter((inv) => inv.investmentType === investmentFilter);
  }, [data, investmentFilter]);

  const handleProposeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProposeErr(null);
    setProposeMsg(null);
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!data) return;

    const proposedChanges: Record<string, unknown> = {};
    if (editTitleFa.trim() && editTitleFa.trim() !== data.entity.titleFa) {
      proposedChanges.titleFa = editTitleFa.trim();
    }
    if (editBioFa.trim() && editBioFa.trim() !== data.entity.shortBioFa) {
      proposedChanges.shortBioFa = editBioFa.trim();
    }
    if (editWebsite.trim() && editWebsite.trim() !== (data.entity.officialWebsite || '')) {
      proposedChanges.officialWebsite = editWebsite.trim();
    }

    if (Object.keys(proposedChanges).length === 0) {
      setProposeErr('حداقل یک فیلد را نسبت به مقدار فعلی تغییر دهید.');
      return;
    }

    try {
      await apiFetch(`/api/v1/entities/${encodeURIComponent(data.entity.id)}/propose-edit`, {
        method: 'POST',
        body: JSON.stringify({
          proposedChanges,
          sourceUrls: [editSourceUrl.trim()],
          rationaleFa: editRationaleFa.trim(),
        }),
      });
      setProposeMsg('پیشنهاد ویرایش همراه با لینک منبع برای بررسی و تایید به صندوق سوپرادمین ارسال شد.');
      setEditSourceUrl('');
      setEditRationaleFa('');
    } catch (err) {
      setProposeErr(err instanceof Error ? err.message : 'ثبت پیشنهاد ویرایش ناموفق بود.');
    }
  };

  if (loading) {
    return <EditorialLoader label="در حال بارگذاری نمایه، سرمایه‌گذاری‌ها و اسناد..." />;
  }

  if (!data) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <p className="text-sm text-stone-600 dark:text-slate-400 mb-4">پروفایل مورد نظر یافت نشد.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700"
        >
          بازگشت
        </button>
      </div>
    );
  }

  const { entity } = data;
  const selectedCareerNode = data.careerGraph.nodes.find((n) => n.id === selectedCareerNodeId);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت</span>
      </button>

      {/* Entity Header */}
      <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5 max-w-3xl">
            <EntityAvatar
              nameFa={entity.nameFa}
              name={entity.name}
              imageUrl={entity.imageUrl}
              entityType={entity.entityType}
              size="xl"
              className="mt-1"
            />
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-slate-400">
                <span>{formatEntityTypeFa(entity.entityType)}</span>
                <span aria-hidden="true">·</span>
                <span>{entity.domains.map(formatDomainFa).join(' / ')}</span>
                {entity.verificationStatus === 'unverified' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 dark:text-amber-400 font-medium">تاییدنشده (در انتظار بررسی)</span>
                  </>
                )}
                {entity.orgStatus && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{entity.orgStatus}</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-50">
                  {entity.nameFa}
                </h1>
                <span className="text-sm text-stone-500 dark:text-slate-400 font-editorial-latin" dir="ltr">
                  {entity.name}
                </span>
              </div>

              <p className="text-sm font-medium text-stone-700 dark:text-slate-300">{entity.titleFa}</p>
              <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed pt-1">
                {entity.shortBioFa}
              </p>

            {/* Factual Provenance Metadata Row (never fabricated) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-stone-500 dark:text-slate-400">
              {entity.nationality && <span>ملیت: {entity.nationality}</span>}
              {entity.age !== null && (
                <span>
                  سن: <span className="tabular-nums">{entity.age}</span> سال
                </span>
              )}
              {entity.foundedDate && (
                <span>
                  بنیان‌گذاری: <span className="font-mono-tabular">{entity.foundedDate}</span>
                </span>
              )}
              {entity.headquarters && <span>مقر: {entity.headquarters}</span>}
              {entity.followerCount !== undefined && (
                <span>
                  دنبال‌کننده در دارتیکل: <span className="tabular-nums">{entity.followerCount}</span>
                </span>
              )}
            </div>

            {/* Verified External Source Links */}
            {entity.sourceLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {entity.sourceLinks.map((lnk, idx) => (
                  <a
                    key={idx}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-800 dark:text-blue-400 hover:underline"
                  >
                    <span>{lnk.label || lnk.sourceType}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await onToggleFollowEntity(entity.id);
                void loadEntity();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                entity.isFollowed
                  ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                  : 'bg-blue-800 hover:bg-blue-900 border-blue-800 text-white'
              }`}
            >
              {entity.isFollowed ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{entity.isFollowed ? 'دنبال می‌شود' : 'دنبال کردن'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProposeMsg(null);
                setProposeErr(null);
                setProposeOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>پیشنهاد اصلاح پروفایل</span>
            </button>
          </div>
        </div>
      </section>

      {/* Profile Tabs */}
      <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
        {[
          ['articles', `مقالات (${data.articles.length})`],
          ['interviews', `مصاحبه‌ها (${data.interviews.length})`],
          ['tweets', `توییت‌ها (${data.tweets.length})`],
          ['career', 'مسیر زندگی و شغلی'],
          ['investments', `سرمایه‌گذاری‌ها (${data.investments.length})`],
          ['timeline', `دیدگاه‌ها و روابط (${entity.beliefsTimeline.length + data.relationships.length})`],
        ].map(([tabId, label]) => (
          <button
            key={tabId}
            type="button"
            onClick={() => setActiveTab(tabId as ProfileTab)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tabId
                ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                : 'text-stone-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'articles' && (
        <div className="space-y-4">
          {data.articles.length === 0 ? (
            <div className="p-6 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
              مقاله‌ای پس از تاریخ راه‌اندازی برای این پروفایل ثبت نشده است.
            </div>
          ) : (
            data.articles.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onSelectEntity={onSelectEntity}
                onSelectTopic={onSelectTopic}
                onToggleFollowAuthor={async (eid) => {
                  await onToggleFollowEntity(eid);
                  void loadEntity();
                }}
                onLike={async (cid) => {
                  await onLike(cid);
                  void loadEntity();
                }}
                onSave={async (cid) => {
                  await onSave(cid);
                  void loadEntity();
                }}
                onOpenSource={onOpenSource}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'interviews' && (
        <div className="space-y-4">
          {data.interviews.length === 0 ? (
            <div className="p-6 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
              مصاحبه‌ای برای این پروفایل ثبت نشده است.
            </div>
          ) : (
            data.interviews.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onSelectEntity={onSelectEntity}
                onSelectTopic={onSelectTopic}
                onToggleFollowAuthor={async (eid) => {
                  await onToggleFollowEntity(eid);
                  void loadEntity();
                }}
                onLike={async (cid) => {
                  await onLike(cid);
                  void loadEntity();
                }}
                onSave={async (cid) => {
                  await onSave(cid);
                  void loadEntity();
                }}
                onOpenSource={onOpenSource}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'tweets' && (
        <div className="space-y-4">
          {data.tweets.length === 0 ? (
            <div className="p-6 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
              رشته‌توییت یا یادداشت کوتاهی برای این پروفایل ثبت نشده است.
            </div>
          ) : (
            data.tweets.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                onSelectEntity={onSelectEntity}
                onSelectTopic={onSelectTopic}
                onToggleFollowAuthor={async (eid) => {
                  await onToggleFollowEntity(eid);
                  void loadEntity();
                }}
                onLike={async (cid) => {
                  await onLike(cid);
                  void loadEntity();
                }}
                onSave={async (cid) => {
                  await onSave(cid);
                  void loadEntity();
                }}
                onOpenSource={onOpenSource}
              />
            ))
          )}
        </div>
      )}

      {activeTab === 'career' && (
        <div className="space-y-6">
          {/* Organization Specific Details when entity is company/lab/fund */}
          {entity.entityType !== 'person' && (
            <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-slate-100 mb-2">
                  بنیان‌گذاران و محصولات کلیدی
                </h3>
                {entity.founders && entity.founders.length > 0 && (
                  <div className="mb-3 text-xs text-stone-600 dark:text-slate-300 space-y-1">
                    {entity.founders.map((f, i) => (
                      <div key={i}>
                        {f.id ? (
                          <button
                            type="button"
                            onClick={() => onSelectEntity(f.id!)}
                            className="text-blue-800 dark:text-blue-400 hover:underline font-medium"
                          >
                            {f.nameFa || f.name}
                          </button>
                        ) : (
                          <span>{f.nameFa || f.name}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {entity.products && entity.products.length > 0 && (
                  <p className="text-xs text-stone-600 dark:text-slate-400">
                    محصولات و حوزه‌ها: {entity.products.join(' · ')}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-slate-100 mb-2">
                  پژوهش‌ها، مدل‌ها و تملک‌ها
                </h3>
                {entity.majorModels && entity.majorModels.length > 0 && (
                  <p className="text-xs text-stone-600 dark:text-slate-300 mb-2">
                    مدل‌های شاخص: {entity.majorModels.join(' · ')}
                  </p>
                )}
                {entity.researchAreas && entity.researchAreas.length > 0 && (
                  <p className="text-xs text-stone-600 dark:text-slate-400 mb-2">
                    محورهای پژوهشی: {entity.researchAreas.join(' · ')}
                  </p>
                )}
                {entity.acquisitions && entity.acquisitions.length > 0 && (
                  <p className="text-xs text-stone-600 dark:text-slate-400">
                    تملک‌ها: {entity.acquisitions.map((a) => `${a.target}${a.year ? ` (${a.year})` : ''}`).join(' · ')}
                  </p>
                )}
              </div>
            </section>
          )}

          {/* Interactive Career & Company Journey SVG Graph */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-blue-800 dark:text-blue-400" />
                <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                  گراف تعاملی مسیر شغلی و سرنوشت شرکت‌ها
                </h3>
              </div>
              <span className="text-xs text-stone-500 dark:text-slate-400">
                برای مشاهده نقش، بازه زمانی و وضعیت شرکت روی هر گره کلیک کنید
              </span>
            </div>

            <div className="border border-stone-200 dark:border-slate-800 rounded-xl bg-[#F9F7F3] dark:bg-[#0B0F17] overflow-hidden">
              <svg
                viewBox="0 0 680 330"
                className="w-full h-[260px] sm:h-[320px] select-none"
                aria-label="گراف مسیر شغلی و شرکت‌ها"
              >
                {data.careerGraph.edges.map((e, idx) => {
                  const src = data.careerGraph.nodes.find((n) => n.id === e.sourceId);
                  const tgt = data.careerGraph.nodes.find((n) => n.id === e.targetId);
                  if (!src || !tgt) return null;
                  const dx = tgt.x - src.x;
                  const dy = tgt.y - src.y;
                  const isMostlyVertical = Math.abs(dy) > Math.abs(dx);
                  const side = idx % 2 === 0 ? 1 : -1;
                  const cx = (src.x + tgt.x) / 2 + (isMostlyVertical ? side * 56 : 0);
                  const cy = (src.y + tgt.y) / 2 + (isMostlyVertical ? 0 : -24);
                  const labelX = 0.25 * src.x + 0.5 * cx + 0.25 * tgt.x + (isMostlyVertical ? side * 26 : 0);
                  const labelY = 0.25 * src.y + 0.5 * cy + 0.25 * tgt.y + (isMostlyVertical ? 3 : -8);
                  return (
                    <g key={e.id}>
                      <path
                        d={`M ${src.x} ${src.y} Q ${cx} ${cy} ${tgt.x} ${tgt.y}`}
                        fill="none"
                        stroke="currentColor"
                        className="text-stone-300 dark:text-slate-700"
                        strokeWidth={1.6}
                      />
                      {e.period && (
                        <text
                          x={labelX}
                          y={labelY}
                          textAnchor="middle"
                          style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
                          className="fill-stone-500 dark:fill-slate-400 text-[9px] font-mono-tabular"
                        >
                          {e.period}
                        </text>
                      )}
                    </g>
                  );
                })}

                {data.careerGraph.nodes.map((node) => {
                  const isCenter = node.nodeType === 'center';
                  const isSelected = selectedCareerNodeId === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedCareerNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isCenter ? 24 : 17}
                        className={
                          isCenter
                            ? 'fill-blue-800 dark:fill-blue-600'
                            : isSelected
                              ? 'fill-amber-600'
                              : node.isCurrent
                                ? 'fill-emerald-700 dark:fill-emerald-600'
                                : 'fill-stone-600 dark:fill-slate-600'
                        }
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                      <text
                        x={node.x}
                        y={node.y + (isCenter ? 38 : 30)}
                        textAnchor="middle"
                        className="fill-stone-900 dark:fill-slate-100 text-[11px] font-semibold"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedCareerNode && (
              <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-800/70 border border-stone-200 dark:border-slate-700 text-xs space-y-1">
                <div className="font-bold text-stone-900 dark:text-slate-100">{selectedCareerNode.label}</div>
                <div className="text-stone-600 dark:text-slate-300">{selectedCareerNode.roleLabelFa}</div>
                <div className="text-stone-500 dark:text-slate-400">
                  وضعیت شرکت: {formatCompanyOutcomeFa(selectedCareerNode.companyOutcome)}
                  {selectedCareerNode.startDate ? ` · از ${selectedCareerNode.startDate}` : ''}
                  {selectedCareerNode.endDate ? ` تا ${selectedCareerNode.endDate}` : selectedCareerNode.isCurrent ? ' تاکنون' : ''}
                </div>
              </div>
            )}
          </section>

          {/* Detailed Chronological Career & Company Outcomes List */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
              سوابق اجرایی، بنیان‌گذاری و سرنوشت سازمان‌ها
            </h3>
            {data.careerEvents.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                رویداد شغلی تفصیلی ثبت‌شده‌ای وجود ندارد؛ می‌توانید از طریق دکمه «پیشنهاد اصلاح پروفایل» با ذکر منبع پیشنهاد دهید.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-slate-800">
                {data.careerEvents.map((ce) => (
                  <div key={ce.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {ce.organizationId ? (
                          <button
                            type="button"
                            onClick={() => onSelectEntity(ce.organizationId!)}
                            className="text-sm font-bold text-blue-800 dark:text-blue-400 hover:underline flex items-center gap-1"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{ce.organizationNameFa}</span>
                          </button>
                        ) : (
                          <span className="text-sm font-bold text-stone-900 dark:text-slate-100">
                            {ce.organizationNameFa}
                          </span>
                        )}
                        <span className="text-xs text-stone-500 dark:text-slate-400">· {ce.roleTitleFa}</span>
                      </div>
                      {ce.summaryFa && (
                        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">{ce.summaryFa}</p>
                      )}
                      {ce.outcomeNoteFa && (
                        <p className="text-xs text-stone-500 dark:text-slate-400">
                          وضعیت و سرنوشت: <strong className="text-stone-700 dark:text-slate-200">{formatCompanyOutcomeFa(ce.companyOutcome)}</strong> — {ce.outcomeNoteFa}
                        </p>
                      )}
                    </div>
                    <div className="text-xs font-mono-tabular text-stone-500 dark:text-slate-400 shrink-0">
                      {ce.startDate ? (
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                          {ce.startDate}
                        </span>
                      ) : (
                        'نامشخص'
                      )}
                      {' — '}
                      {ce.endDate ? (
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                          {ce.endDate}
                        </span>
                      ) : ce.isCurrent ? (
                        'اکنون'
                      ) : (
                        'نامشخص'
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'investments' && (
        <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-800 dark:text-blue-400" />
              <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                تایم‌لاین سرمایه‌گذاری‌ها (مرتب‌سازی از قدیمی‌ترین به جدیدترین)
              </h3>
            </div>

            <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
              {[
                ['all', 'همه'],
                ['direct', 'مستقیم / فرشته'],
                ['fund_investment', 'صندوق'],
                ['affiliated_firm', 'نهاد وابسته'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setInvestmentFilter(val as typeof investmentFilter)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    investmentFilter === val
                      ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                      : 'text-stone-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredInvestments.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-slate-400 py-4 text-center">
              سابقه سرمایه‌گذاری مستندی با این فیلتر ثبت نشده است.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-slate-800">
              {filteredInvestments.map((inv) => (
                <div key={inv.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-xs font-semibold text-blue-800 dark:text-blue-400">
                        {inv.investmentDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      {inv.targetEntityId ? (
                        <button
                          type="button"
                          onClick={() => onSelectEntity(inv.targetEntityId!)}
                          className="text-sm font-bold text-stone-900 dark:text-slate-100 hover:text-blue-800 hover:underline"
                        >
                          {inv.targetNameFa}
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-stone-900 dark:text-slate-100">
                          {inv.targetNameFa}
                        </span>
                      )}
                      <span className="text-xs text-stone-500 dark:text-slate-400">
                        ({formatInvestmentCategoryFa(inv.investmentType)})
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 dark:text-slate-400">
                      {inv.vehicleName && <span>از طریق: {inv.vehicleName} · </span>}
                      {inv.roundOrStage && <span>مرحله: {inv.roundOrStage} · </span>}
                      {inv.amountDisplay && <span>مبلغ اعلام‌شده: {inv.amountDisplay} · </span>}
                      <span>وضعیت: {inv.status}</span>
                      {inv.verificationStatus && (
                        <span>
                          {' '}
                          ·{' '}
                          {inv.verificationStatus === 'verified'
                            ? 'تاییدشده'
                            : inv.verificationStatus === 'disputed'
                              ? 'مورد اختلاف'
                              : 'در انتظار بررسی'}
                        </span>
                      )}
                    </div>
                    {inv.notesFa && (
                      <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">{inv.notesFa}</p>
                    )}
                  </div>
                  {inv.sourceUrl && (
                    <a
                      href={inv.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-800 dark:text-blue-400 hover:underline shrink-0"
                    >
                      <span>{inv.sourceName || 'منبع'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
              مواضع و دیدگاه‌های موضوعی مستند
            </h3>
            {entity.beliefsTimeline.length === 0 ? (
              <p className="text-xs text-stone-500">موضعی در این بخش ثبت نشده است.</p>
            ) : (
              <div className="space-y-4">
                {entity.beliefsTimeline.map((b) => (
                  <div key={b.id} className="border-b border-stone-100 dark:border-slate-800 pb-3 last:border-0">
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                      <button
                        type="button"
                        onClick={() => onSelectTopic(b.topicId)}
                        className="font-medium text-blue-800 dark:text-blue-400 hover:underline"
                      >
                        {b.topicNameFa}
                      </button>
                      <span className="font-mono-tabular">{formatDateFa(b.date)}</span>
                    </div>
                    <p className="text-xs text-stone-700 dark:text-slate-300 leading-relaxed">{b.summaryFa}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
              روابط مستند در گراف دانش
            </h3>
            {data.relationships.length === 0 ? (
              <p className="text-xs text-stone-500">رابطه مستقیمی ثبت نشده است.</p>
            ) : (
              <div className="space-y-3">
                {data.relationships.map((rel) => {
                  const otherId = rel.sourceId === entity.id ? rel.targetId : rel.sourceId;
                  return (
                    <div key={rel.id} className="border-b border-stone-100 dark:border-slate-800 pb-3 last:border-0 flex items-center justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectEntity(otherId)}
                          className="text-xs font-bold text-blue-800 dark:text-blue-400 hover:underline"
                        >
                          {rel.otherNameFa || otherId}
                        </button>
                        <p className="text-xs text-stone-600 dark:text-slate-300">{rel.relationshipLabelFa}</p>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-stone-400">
                        {rel.startDate || ''} {rel.endDate ? `– ${rel.endDate}` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Propose Edit Modal */}
      {proposeOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[85dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                پیشنهاد اصلاح یا تکمیل اطلاعات «{entity.nameFa}»
              </h3>
              <button
                type="button"
                onClick={() => setProposeOpen(false)}
                aria-label="بستن"
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {proposeMsg && (
              <div className="mb-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-300">
                {proposeMsg}
              </div>
            )}
            {proposeErr && (
              <div className="mb-3 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                {proposeErr}
              </div>
            )}

            <form onSubmit={handleProposeEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  سمت یا عنوان پیشنهادی
                </label>
                <input
                  type="text"
                  value={editTitleFa}
                  onChange={(e) => setEditTitleFa(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  معرفی کوتاه اصلاح‌شده
                </label>
                <textarea
                  rows={3}
                  value={editBioFa}
                  onChange={(e) => setEditBioFa(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  وب‌سایت رسمی
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  لینک منبع معتبر (الزامی)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  required
                  value={editSourceUrl}
                  onChange={(e) => setEditSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  توضیح و مستندات برای تحریریه
                </label>
                <textarea
                  rows={2}
                  value={editRationaleFa}
                  onChange={(e) => setEditRationaleFa(e.target.value)}
                  placeholder="دلیل تغییر و تطبیق با منبع رسمی..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProposeOpen(false)}
                  className="px-4 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700"
                >
                  بستن
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-800 hover:bg-blue-900 text-white"
                >
                  ارسال پیشنهاد برای بررسی
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

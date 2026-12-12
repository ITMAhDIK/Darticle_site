import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Hash, Plus, Search, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, Person, Topic, TopicPosition, UserProfile } from '../types/darticle';
import { formatDateFa, formatDomainFa } from '../utils/labels';
import { ContentCard } from './ContentCard';

interface TopicsViewProps {
  user: UserProfile | null;
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
  onSelectEntity: (entityId: string) => void;
  onToggleFollowTopic: (topicId: string) => Promise<void>;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onLike: (contentId: string) => Promise<void>;
  onSave: (contentId: string) => Promise<void>;
  onOpenSource: (contentId: string, url: string) => void;
  onOpenAuth: () => void;
}

interface TopicDetailResponse {
  topic: Topic;
  relatedTopics: Topic[];
  childrenTopics: Topic[];
  content: ContentItem[];
  positions: TopicPosition[];
  organizations: Person[];
}

export const TopicsView: React.FC<TopicsViewProps> = ({
  user,
  selectedTopicId,
  onSelectTopic,
  onSelectEntity,
  onToggleFollowTopic,
  onToggleFollowEntity,
  onLike,
  onSave,
  onOpenSource,
  onOpenAuth,
}) => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [detail, setDetail] = useState<TopicDetailResponse | null>(null);
  const [proposeOpen, setProposeOpen] = useState(false);
  const [propFa, setPropFa] = useState('');
  const [propEn, setPropEn] = useState('');
  const [propDomain, setPropDomain] = useState('ai');
  const [propDesc, setPropDesc] = useState('');
  const [propMsg, setPropMsg] = useState<string | null>(null);

  const loadTopics = async () => {
    try {
      const res = await apiFetch<{ items: Topic[] }>('/api/v1/topics');
      setTopics(res.items);
      if (!selectedTopicId && res.items.length > 0) {
        onSelectTopic(res.items[0].id);
      }
    } catch {
      // ignore
    }
  };

  const loadTopicDetail = async (tid: string) => {
    try {
      const res = await apiFetch<TopicDetailResponse>(`/api/v1/topics/${encodeURIComponent(tid)}`);
      setDetail(res);
    } catch {
      setDetail(null);
    }
  };

  useEffect(() => {
    void loadTopics();
  }, [user?.id]);

  useEffect(() => {
    if (selectedTopicId) {
      void loadTopicDetail(selectedTopicId);
    }
  }, [selectedTopicId, user?.id]);

  useEffect(() => {
    if (!proposeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProposeOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proposeOpen]);

  const filteredTopics = topics.filter((t) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.trim().toLowerCase();
    return t.nameFa.toLowerCase().includes(q) || t.nameEn.toLowerCase().includes(q);
  });

  const handleProposeTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    try {
      await apiFetch('/api/v1/taxonomies/propose', {
        method: 'POST',
        body: JSON.stringify({
          proposalType: 'topic',
          nameFa: propFa.trim(),
          nameEn: propEn.trim(),
          domain: propDomain,
          descriptionFa: propDesc.trim(),
        }),
      });
      setPropMsg('پیشنهاد موضوع جدید برای بررسی سوپرادمین ارسال شد.');
      setPropFa('');
      setPropEn('');
      setPropDesc('');
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Search + Propose Official Topic */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs text-stone-500 dark:text-slate-400 mb-1">
            درخت موضوعات تحلیلی، مواضع مستند و مقایسه هم‌نظری یا اختلاف دیدگاه متفکران
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-50">موضوعات و منظرها</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="فیلتر موضوعات..."
              className="pr-8 pl-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setPropMsg(null);
              setProposeOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>پیشنهاد موضوع عمومی</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Topic Tree Navigation */}
        <aside className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          {filteredTopics.map((t) => {
            const isActive = t.id === selectedTopicId;
            return (
              <div
                key={t.id}
                className={`p-3 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                  isActive ? 'bg-blue-50/70 dark:bg-blue-950/40' : 'hover:bg-stone-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTopic(t.id)}
                  className="text-right min-w-0 flex-1"
                >
                  <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>{t.nameFa}</span>
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400">
                    {formatDomainFa(String(t.domain))} · <span className="tabular-nums">{t.contentCount ?? 0}</span> مطلب
                  </div>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onToggleFollowTopic(t.id);
                    void loadTopics();
                    if (selectedTopicId) void loadTopicDetail(selectedTopicId);
                  }}
                  aria-label={`دنبال کردن موضوع ${t.nameFa}`}
                  className={`p-1.5 rounded-md border text-xs shrink-0 ${
                    t.isFollowed
                      ? 'border-blue-600 text-blue-700 dark:text-blue-300'
                      : 'border-stone-200 dark:border-slate-700 text-stone-500'
                  }`}
                >
                  {t.isFollowed ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </aside>

        {/* Active Topic Consensus vs Disagreement & Content */}
        <div className="lg:col-span-2 space-y-6">
          {detail && (
            <>
              <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-stone-500 dark:text-slate-400 mb-1">
                      {formatDomainFa(String(detail.topic.domain))} ·{' '}
                      <span className="font-editorial-latin" dir="ltr">
                        {detail.topic.nameEn}
                      </span>
                    </p>
                    <h2 className="text-xl font-bold text-stone-900 dark:text-slate-100">
                      {detail.topic.nameFa}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await onToggleFollowTopic(detail.topic.id);
                      void loadTopics();
                      void loadTopicDetail(detail.topic.id);
                    }}
                    className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors ${
                      detail.topic.isFollowed
                        ? 'border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                        : 'bg-blue-800 text-white border-blue-800'
                    }`}
                  >
                    {detail.topic.isFollowed ? 'موضوع دنبال می‌شود' : 'دنبال کردن موضوع'}
                  </button>
                </div>

                <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                  {detail.topic.descriptionFa}
                </p>

                {detail.relatedTopics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <span className="text-xs text-stone-500">موضوعات مرتبط:</span>
                    {detail.relatedTopics.map((rt) => (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() => onSelectTopic(rt.id)}
                        className="text-xs text-blue-800 dark:text-blue-400 hover:underline"
                      >
                        # {rt.nameFa}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Consensus vs Disagreement Cards */}
              {detail.positions.length > 0 && (
                <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                    نقشه هم‌نظری و اختلاف‌نظر متفکران (مبتنی بر نقل‌قول مستند)
                  </h3>
                  <div className="space-y-4">
                    {detail.positions.map((pos) => (
                      <div
                        key={pos.id}
                        className="p-4 rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-100 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectEntity(pos.personId)}
                              className="text-sm font-bold text-blue-800 dark:text-blue-400 hover:underline"
                            >
                              {pos.personNameFa || pos.personId}
                            </button>
                            <span className="text-xs text-stone-500">
                              ·{' '}
                              {pos.stance === 'support'
                                ? 'موافق'
                                : pos.stance === 'oppose'
                                  ? 'مخالف / منتقد'
                                  : 'رویکرد میانه و مشروط'}
                            </span>
                          </div>
                          <span className="text-xs font-mono-tabular text-stone-400">
                            {formatDateFa(pos.publishedAt)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                          {pos.summaryFa}
                        </p>
                        <blockquote
                          dir="ltr"
                          className="text-xs font-editorial-latin italic text-stone-500 dark:text-slate-400 border-t border-stone-200/70 dark:border-slate-700 pt-2"
                        >
                          “{pos.evidenceQuote}”
                        </blockquote>
                        <a
                          href={pos.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-blue-800 dark:text-blue-400 hover:underline"
                        >
                          <span>{pos.sourceTitle}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Content Items in Topic */}
              <div className="space-y-4">
                {detail.content.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onSelectEntity={onSelectEntity}
                    onSelectTopic={onSelectTopic}
                    onToggleFollowAuthor={async (eid) => {
                      await onToggleFollowEntity(eid);
                      if (selectedTopicId) void loadTopicDetail(selectedTopicId);
                    }}
                    onLike={async (cid) => {
                      await onLike(cid);
                      if (selectedTopicId) void loadTopicDetail(selectedTopicId);
                    }}
                    onSave={async (cid) => {
                      await onSave(cid);
                      if (selectedTopicId) void loadTopicDetail(selectedTopicId);
                    }}
                    onOpenSource={onOpenSource}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Propose Official Topic Modal */}
      {proposeOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[85dvh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                پیشنهاد موضوع عمومی به تحریریه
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

            {propMsg && (
              <div className="mb-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-300">
                {propMsg}
              </div>
            )}

            <form onSubmit={handleProposeTopic} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">عنوان فارسی</label>
                <input
                  type="text"
                  required
                  value={propFa}
                  onChange={(e) => setPropFa(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">عنوان انگلیسی</label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={propEn}
                  onChange={(e) => setPropEn(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">حوزه</label>
                <select
                  value={propDomain}
                  onChange={(e) => setPropDomain(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="ai">هوش مصنوعی</option>
                  <option value="finance">بازارهای مالی</option>
                  <option value="startups">استارتاپ‌ها</option>
                  <option value="technology">فناوری</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">توضیح</label>
                <textarea
                  rows={2}
                  value={propDesc}
                  onChange={(e) => setPropDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setProposeOpen(false)} className="px-4 py-2 text-xs rounded-lg border">
                  انصراف
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-800 text-white">
                  ارسال پیشنهاد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

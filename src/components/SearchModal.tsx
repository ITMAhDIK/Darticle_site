import React, { useEffect, useState } from 'react';
import { FileText, Hash, Search, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, Person, Topic } from '../types/darticle';
import { formatEntityTypeFa } from '../utils/labels';
import { EntityAvatar } from './EntityAvatar';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectEntity,
  onSelectTopic,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    entities: Person[];
    topics: Topic[];
    content: ContentItem[];
  }>({ entities: [], topics: [], content: [] });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const q = query.trim();
    if (!q) {
      setResults({ entities: [], topics: [], content: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ entities: Person[]; topics: Topic[]; content: ContentItem[] }>(
          `/api/v1/search?q=${encodeURIComponent(q)}`
        );
        setResults(res);
      } catch {
        // ignore search error
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[85dvh] overflow-hidden flex flex-col shadow-xl">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-stone-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی دوزبانه در افراد، شرکت‌ها، آزمایشگاه‌ها، صندوق‌ها، موضوعات و مقالات..."
            className="flex-1 bg-transparent text-sm text-stone-900 dark:text-slate-100 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جستجو"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-5">
          {!query.trim() && (
            <p className="text-xs text-stone-500 dark:text-slate-400 text-center py-6">
              نام فارسی یا انگلیسی را وارد کنید (مثلاً وارن بافت، OpenAI، NVIDIA، Sequoia، ارزش یا AI Agents).
            </p>
          )}
          {loading && <p className="text-xs text-stone-500 text-center py-4">در حال جستجو...</p>}

          {results.entities.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-stone-500 dark:text-slate-400 mb-2">
                افراد، شرکت‌ها، آزمایشگاه‌ها و صندوق‌ها
              </h4>
              <div className="divide-y divide-stone-100 dark:divide-slate-800 border border-stone-200 dark:border-slate-800 rounded-xl">
                {results.entities.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => {
                      onSelectEntity(ent.id);
                      onClose();
                    }}
                    className="w-full text-right px-4 py-3 hover:bg-stone-50 dark:hover:bg-slate-800/60 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EntityAvatar
                        nameFa={ent.nameFa}
                        name={ent.name}
                        imageUrl={ent.imageUrl}
                        entityType={ent.entityType}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                          {ent.nameFa}{' '}
                          <span className="text-xs font-normal text-stone-400 font-editorial-latin" dir="ltr">
                            {ent.name}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                          {formatEntityTypeFa(ent.entityType)} · {ent.titleFa}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.topics.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-stone-500 dark:text-slate-400 mb-2">موضوعات</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {results.topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectTopic(t.id);
                      onClose();
                    }}
                    className="text-right p-3 rounded-xl border border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/60 flex items-center gap-2 transition-colors"
                  >
                    <Hash className="w-4 h-4 text-stone-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-stone-900 dark:text-slate-100 truncate">
                        {t.nameFa}
                      </div>
                      <div className="text-xs text-stone-500 truncate">{t.nameEn}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.content.length > 0 && (
            <section>
              <h4 className="text-xs font-semibold text-stone-500 dark:text-slate-400 mb-2">محتوا و تحلیل‌ها</h4>
              <div className="space-y-2">
                {results.content.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectEntity(c.authorId);
                      onClose();
                    }}
                    className="w-full text-right p-3 rounded-xl border border-stone-200 dark:border-slate-800 hover:bg-stone-50 dark:hover:bg-slate-800/60 flex items-start gap-2.5 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-stone-900 dark:text-slate-100">{c.persianTitle}</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                        {c.authorNameFa} · {c.topicNamesFa.slice(0, 2).join('، ')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {query.trim() &&
            !loading &&
            results.entities.length === 0 &&
            results.topics.length === 0 &&
            results.content.length === 0 && (
              <p className="text-xs text-stone-500 text-center py-6">نتیجه‌ای برای عبارت مورد نظر یافت نشد.</p>
            )}
        </div>
      </div>
    </div>
  );
};

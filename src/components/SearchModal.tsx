import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { CollectionItem, ContentItem, Person, Topic } from '../types/darticle';

interface SearchResult {
  people: Person[];
  organizations: Array<{ id: string; name: string; nameFa: string; orgType: string }>;
  content: ContentItem[];
  topics: Topic[];
  collections: CollectionItem[];
}

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenCollections: () => void;
}

export function SearchModal({
  open,
  onClose,
  onSelectPerson,
  onSelectTopic,
  onOpenCollections,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult | null>(null);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<SearchResult>(`/api/v1/search?q=${encodeURIComponent(query.trim())}`).then(setResults);
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="جستجوی یکپارچه دارتیکل"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center p-4 pt-16"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E5E0D8] dark:border-[#1F2937]">
          <Search className="w-4 h-4 text-[#78716C]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو میان متفکران، شرکت‌ها، موضوعات، مقالات و مجموعه‌ها (فارسی یا انگلیسی)..."
            className="flex-1 bg-transparent text-sm outline-none text-[#18181B] dark:text-[#F3F4F6]"
          />
          <button
            type="button"
            aria-label="بستن جستجو"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-5 space-y-5 text-xs">
          {!query.trim() ? (
            <p className="text-[#57534E] dark:text-[#9CA3AF] text-center py-6">
              نام متفکر (مثل بافت، Elon Musk)، موضوع (ایجنت‌ها، نرخ بهره) یا سازمان (OpenAI، Berkshire) را وارد کنید.
            </p>
          ) : !results ? (
            <p className="text-[#57534E] text-center py-6">در حال جستجو...</p>
          ) : (
            <>
              {results.people.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">متفکران</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.people.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectPerson(p.id);
                          onClose();
                        }}
                        className="text-right p-2.5 rounded-lg border border-[#E5E0D8] dark:border-[#1F2937] hover:border-blue-600"
                      >
                        <div className="font-bold text-[#18181B] dark:text-[#F3F4F6]">{p.nameFa}</div>
                        <div className="text-[11px] text-[#57534E]">{p.name} · {p.titleFa}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.topics.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">موضوعات</h3>
                  <div className="flex flex-wrap gap-2">
                    {results.topics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTopic(t.id);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] hover:border-blue-600 font-medium"
                      >
                        {t.nameFa} ({t.nameEn})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.content.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">مقالات، مصاحبه‌ها و توییت‌ها</h3>
                  <ul className="space-y-2">
                    {results.content.map((c) => (
                      <li key={c.id} className="p-2.5 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17]">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPerson(c.authorId);
                            onClose();
                          }}
                          className="text-right font-semibold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700"
                        >
                          {c.persianTitle}
                        </button>
                        <div className="text-[11px] text-[#57534E] mt-0.5">{c.authorNameFa}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {results.organizations.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">سازمان‌ها و صندوق‌ها</h3>
                  <div className="flex flex-wrap gap-2">
                    {results.organizations.map((o) => (
                      <span key={o.id} className="px-2.5 py-1 rounded border border-[#E5E0D8] dark:border-[#374151]">
                        {o.nameFa} ({o.orgType})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {results.collections.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">مجموعه‌ها</h3>
                  {results.collections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        onOpenCollections();
                        onClose();
                      }}
                      className="block w-full text-right p-2 rounded hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
                    >
                      {col.name}
                    </button>
                  ))}
                </div>
              )}

              {results.people.length === 0 &&
                results.topics.length === 0 &&
                results.content.length === 0 &&
                results.organizations.length === 0 && (
                  <p className="text-center text-[#57534E] py-6">نتیجه‌ای یافت نشد.</p>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

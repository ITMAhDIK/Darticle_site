import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { Person, UnifiedEntityType } from '../types/darticle';

interface AddEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (entity: Person) => void;
}

export const AddEntityModal: React.FC<AddEntityModalProps> = ({ isOpen, onClose, onCreated }) => {
  const [entityType, setEntityType] = useState<UnifiedEntityType>('person');
  const [nameFa, setNameFa] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [shortBioFa, setShortBioFa] = useState('');
  const [domains, setDomains] = useState<string[]>(['ai']);
  const [customDomainName, setCustomDomainName] = useState('');
  const [customTopicName, setCustomTopicName] = useState('');
  const [xNumericId, setXNumericId] = useState('');
  const [links, setLinks] = useState<Array<{ url: string; sourceType: string }>>([
    { url: '', sourceType: 'website' },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validLinks = links.filter((l) => l.url.trim().length > 0);
    if (validLinks.length === 0) {
      setError('ثبت حداقل یک نشانی منبع یا شبکه اجتماعی عمومی معتبر الزامی است.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ entity: Person }>('/api/v1/entities', {
        method: 'POST',
        body: JSON.stringify({
          entityType,
          nameFa: nameFa.trim() || undefined,
          name: nameEn.trim() || undefined,
          shortBioFa: shortBioFa.trim() || undefined,
          domains,
          customDomainName: customDomainName.trim() || undefined,
          customTopicName: customTopicName.trim() || undefined,
          xNumericId: xNumericId.trim() || undefined,
          sourceLinks: validLinks,
        }),
      });
      onCreated(res.entity);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت موجودیت جدید');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[85dvh] overflow-y-auto p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
              افزودن فرد یا سازمان تاییدنشده
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
              پس از ثبت به فهرست شخصی شما اضافه می‌شود و برای بررسی به صف سوپرادمین ارسال می‌گردد.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره افزودن موجودیت"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
              نوع موجودیت
            </label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as UnifiedEntityType)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
            >
              <option value="person">فرد / پژوهشگر / سرمایه‌گذار</option>
              <option value="company">شرکت فناوری یا عمومی</option>
              <option value="research_lab">آزمایشگاه پژوهشی</option>
              <option value="investment_firm">شرکت سرمایه‌گذاری / VC</option>
              <option value="fund">صندوق سرمایه‌گذاری</option>
              <option value="institution">نهاد علمی / صنعتی</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                نام فارسی (اختیاری در صورت ورود انگلیسی)
              </label>
              <input
                type="text"
                value={nameFa}
                onChange={(e) => setNameFa(e.target.value)}
                placeholder="مثلاً آزمایشگاه مثال"
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                نام انگلیسی
              </label>
              <input
                type="text"
                dir="ltr"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Example Lab"
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
              لینک‌های منبع عمومی (حداقل یک لینک معتبر الزامی است)
            </label>
            <div className="space-y-2">
              {links.map((link, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={link.sourceType}
                    onChange={(e) =>
                      setLinks((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, sourceType: e.target.value } : l))
                      )
                    }
                    className="px-2.5 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="website">وب‌سایت</option>
                    <option value="x">X / Twitter</option>
                    <option value="youtube">YouTube</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="github">GitHub</option>
                    <option value="wikipedia">Wikipedia</option>
                  </select>
                  <input
                    type="url"
                    dir="ltr"
                    required={idx === 0}
                    value={link.url}
                    onChange={(e) =>
                      setLinks((prev) => prev.map((l, i) => (i === idx ? { ...l, url: e.target.value } : l)))
                    }
                    placeholder="https://example.org"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  {links.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="حذف لینک"
                      className="p-2 rounded-lg text-stone-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setLinks((prev) => [...prev, { url: '', sourceType: 'x' }])}
                className="inline-flex items-center gap-1 text-xs text-blue-800 dark:text-blue-400 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن لینک دیگر</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                حوزه شخصی اختصاصی شما (اختیاری)
              </label>
              <input
                type="text"
                value={customDomainName}
                onChange={(e) => setCustomDomainName(e.target.value)}
                placeholder="فقط در فضای شخصی شما ذخیره می‌شود"
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                موضوع شخصی یا شناسه عددی X (اختیاری)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customTopicName}
                  onChange={(e) => setCustomTopicName(e.target.value)}
                  placeholder="موضوع شخصی"
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={xNumericId}
                  onChange={(e) => setXNumericId(e.target.value.replace(/\D/g, ''))}
                  placeholder="X ID"
                  className="w-24 px-2 py-2 text-xs font-mono-tabular rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1.5">
              حوزه‌های رسمی مرتبط
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                ['ai', 'هوش مصنوعی'],
                ['finance', 'بازارهای مالی'],
                ['startups', 'استارتاپ‌ها'],
                ['technology', 'فناوری'],
              ].map(([slug, label]) => {
                const active = domains.includes(slug);
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() =>
                      setDomains((prev) =>
                        prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
                      )
                    }
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                      active
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300'
                        : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
              معرفی کوتاه
            </label>
            <textarea
              rows={2}
              value={shortBioFa}
              onChange={(e) => setShortBioFa(e.target.value)}
              placeholder="توضیح مختصر درباره این فرد یا سازمان..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-800 hover:bg-blue-900 text-white disabled:opacity-50"
            >
              {loading ? 'در حال ثبت...' : 'ثبت موجودیت تاییدنشده'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

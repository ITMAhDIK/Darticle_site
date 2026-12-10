import { useState } from 'react';
import { Plus, Search, ShieldCheck, ShieldAlert } from 'lucide-react';
import type { DomainSlug, Person } from '../types/darticle';

const DOMAIN_LABELS: Record<string, string> = {
  all: 'همه حوزه‌ها',
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
};

interface PeopleDirectoryViewProps {
  people: Person[];
  onSelectPerson: (personId: string) => void;
  onCreateUnverified: (payload: {
    name: string;
    nameFa: string;
    shortBioFa: string;
    domains: DomainSlug[];
    officialWebsite?: string;
  }) => Promise<void>;
}

export function PeopleDirectoryView({
  people,
  onSelectPerson,
  onCreateUnverified,
}: PeopleDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [role, setRole] = useState('all');
  const [verification, setVerification] = useState('all');
  const [sort, setSort] = useState<'editorial' | 'wealth' | 'experience'>('editorial');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newNameFa, setNewNameFa] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newDomain, setNewDomain] = useState<DomainSlug>('ai');
  const [newWebsite, setNewWebsite] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roles = Array.from(new Set(people.flatMap((p) => p.roles))).sort();

  const filtered = people
    .filter((p) => {
      if (domain !== 'all' && !p.domains.includes(domain as DomainSlug)) return false;
      if (role !== 'all' && !p.roles.includes(role)) return false;
      if (verification !== 'all' && p.verificationStatus !== verification) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.name} ${p.nameFa} ${p.title} ${p.titleFa} ${p.aliases.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === 'wealth') return (b.netWorthUsdBillions ?? -1) - (a.netWorthUsdBillions ?? -1);
      if (sort === 'experience') return (b.investmentExperienceYears ?? -1) - (a.investmentExperienceYears ?? -1);
      const targetDom = (domain === 'all' ? 'finance' : domain) as DomainSlug;
      const ra = a.editorialRanks[targetDom] ?? Math.min(...Object.values(a.editorialRanks).filter(Boolean), 999);
      const rb = b.editorialRanks[targetDom] ?? Math.min(...Object.values(b.editorialRanks).filter(Boolean), 999);
      return ra - rb || a.name.localeCompare(b.name);
    });

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim() || !newNameFa.trim()) {
      setFormError('نام انگلیسی و فارسی هر دو الزامی هستند.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateUnverified({
        name: newName.trim(),
        nameFa: newNameFa.trim(),
        shortBioFa: newBio.trim(),
        domains: [newDomain],
        officialWebsite: newWebsite.trim() || undefined,
      });
      setNewName('');
      setNewNameFa('');
      setNewBio('');
      setNewWebsite('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'خطا در ثبت پروفایل.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
            دایرکتوری متفکران و رهبران فکری
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1 tabular-nums">
            نمایش {filtered.length} از {people.length} متفکر در حوزه‌های هوش مصنوعی، بازارهای مالی و استارتاپ‌ها
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن متفکر جدید (تاییدنشده)</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6]">
              ثبت متفکر تاییدنشده در فضای شخصی و ارسال برای بررسی تحریریه
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#57534E] hover:text-[#18181B] dark:text-[#9CA3AF]"
            >
              انصراف
            </button>
          </div>
          {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="kol-name-fa">نام فارسی</label>
              <input
                id="kol-name-fa"
                value={newNameFa}
                onChange={(e) => setNewNameFa(e.target.value)}
                placeholder="مثلاً: الکساندر وانگ"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="kol-name-en">نام انگلیسی</label>
              <input
                id="kol-name-en"
                dir="ltr"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Jensen Huang"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="kol-domain">حوزه اصلی</label>
              <select
                id="kol-domain"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value as DomainSlug)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <option value="ai">هوش مصنوعی</option>
                <option value="finance">بازارهای مالی</option>
                <option value="startups">استارتاپ‌ها</option>
                <option value="technology">فناوری</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="kol-bio">معرفی کوتاه</label>
              <input
                id="kol-bio"
                value={newBio}
                onChange={(e) => setNewBio(e.target.value)}
                placeholder="تخصص، سازمان یا حوزه فعالیت..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="kol-site">وب‌سایت یا منبع رسمی (اختیاری)</label>
              <input
                id="kol-site"
                dir="ltr"
                value={newWebsite}
                onChange={(e) => setNewWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-blue-700 text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'در حال ثبت...' : 'ذخیره پروفایل تاییدنشده'}
          </button>
        </form>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative min-w-0">
          <Search className="w-4 h-4 text-[#78716C] absolute right-3 top-1/2 -translate-y-1/2" />
          <label htmlFor="people-search" className="sr-only">جستجوی نام یا عنوان</label>
          <input
            id="people-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام فارسی، انگلیسی یا لقب..."
            className="w-full pr-9 pl-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
          />
        </div>

        <select
          aria-label="فیلتر بر اساس حوزه"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
        >
          {Object.entries(DOMAIN_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>

        <select
          aria-label="فیلتر بر اساس نقش"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
        >
          <option value="all">همه نقش‌ها</option>
          {roles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <div className="flex gap-2 min-w-0">
          <select
            aria-label="وضعیت تایید"
            value={verification}
            onChange={(e) => setVerification(e.target.value)}
            className="w-1/2 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="verified">تاییدشده</option>
            <option value="unverified">تاییدنشده</option>
          </select>
          <select
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'editorial' | 'wealth' | 'experience')}
            className="w-1/2 min-w-0 px-2.5 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
          >
            <option value="editorial">رتبه تحریریه</option>
            <option value="wealth">ثروت برآوردی</option>
            <option value="experience">سابقه سرمایه‌گذاری</option>
          </select>
        </div>
      </div>

      {/* Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((person) => (
          <button
            key={person.id}
            type="button"
            onClick={() => onSelectPerson(person.id)}
            className="min-w-0 w-full text-right bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] hover:border-blue-700/50 dark:hover:border-blue-500/50 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="min-w-0 w-full">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-[#18181B] dark:text-[#F3F4F6] break-words">
                    {person.nameFa}
                  </h3>
                  <div dir="ltr" className="text-xs font-editorial-latin text-[#57534E] dark:text-[#9CA3AF] text-right truncate">
                    {person.name}
                  </div>
                </div>
                {person.verificationStatus === 'verified' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>تاییدشده</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>تاییدنشده</span>
                  </span>
                )}
              </div>

              <p className="text-xs font-medium text-[#27272A] dark:text-[#D1D5DB] mb-2">
                {person.titleFa}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed line-clamp-2">
                {person.shortBioFa}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E5E0D8]/60 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
              <span>{person.domains.map((d) => DOMAIN_LABELS[d] ?? d).join(' · ')}</span>
              <span className="tabular-nums">
                {person.netWorthUsdBillions !== null
                  ? `${person.netWorthUsdBillions.toFixed(1)}B$`
                  : 'ثروت: ثبت‌نشده'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

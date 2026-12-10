import { useEffect, useState } from 'react';
import {
  Check,
  Cpu,
  Pause,
  Play,
  Shield,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { apiFetch, setMemoryAdminToken } from '../api/client';
import type {
  AiConfig,
  AttributionRole,
  ContentItem,
  ContentType,
  ModerationItem,
  Person,
  RankingConfig,
  SourceConfig,
} from '../types/darticle';

interface AdminDashboardData {
  stats: {
    totalKols: number;
    verifiedKols: number;
    unverifiedKols: number;
    totalOrgs: number;
    totalContent: number;
    reviewContent: number;
    pendingModeration: number;
    activeSources: number;
    totalSources: number;
  };
  sources: Array<Record<string, unknown>>;
  moderationQueue: ModerationItem[];
  rankingConfigs: RankingConfig[];
  aiConfig: AiConfig;
  contentItems: ContentItem[];
  auditLogs: Array<{ id: string; action: string; targetId: string | null; createdAt: string }>;
}

interface AdminPanelViewProps {
  people: Person[];
  onDataChanged: () => Promise<void>;
}

export function AdminPanelView({ people, onDataChanged }: AdminPanelViewProps) {
  const [authStatus, setAuthStatus] = useState<{
    isAuthed: boolean;
    needsClaim: boolean;
    usesEnvPasscode: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'moderation' | 'kols' | 'ingest' | 'sources' | 'ai_ranking'>('overview');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Live Gemini Ingestion state
  const [ingestUrl, setIngestUrl] = useState('');
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestText, setIngestText] = useState('');
  const [ingestAuthor, setIngestAuthor] = useState('howard-marks');
  const [ingestType, setIngestType] = useState<ContentType>('article');
  const [ingestRole, setIngestRole] = useState<AttributionRole>('author');
  const [ingesting, setIngesting] = useState(false);

  // Editable AI Config & Ranking
  const [aiDraft, setAiDraft] = useState<AiConfig | null>(null);

  async function checkAdminStatus() {
    const st = await apiFetch<{ isAuthed: boolean; needsClaim: boolean; usesEnvPasscode: boolean }>(
      '/api/v1/admin/auth/status'
    );
    setAuthStatus(st);
    if (st.isAuthed) {
      await loadDashboard();
    }
  }

  async function loadDashboard() {
    const data = await apiFetch<AdminDashboardData>('/api/v1/admin/dashboard');
    setDashboard(data);
    setAiDraft(data.aiConfig);
  }

  useEffect(() => {
    checkAdminStatus();
  }, []);

  async function handleAdminAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = authStatus?.needsClaim ? '/api/v1/admin/auth/claim' : '/api/v1/admin/auth/login';
      const res = await apiFetch<{ ok: boolean; token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setMemoryAdminToken(res.token);
      setPasscode('');
      await checkAdminStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'خطا در ورود مدیریت.');
    }
  }

  async function handleResolveModeration(id: string, decision: 'approved' | 'rejected') {
    await apiFetch(`/api/v1/admin/moderation/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setStatusMsg(decision === 'approved' ? 'مورد تایید و در پایگاه جهانی ثبت شد.' : 'مورد رد شد.');
    await loadDashboard();
    await onDataChanged();
  }

  async function handleVerifyKol(personId: string, verificationStatus: 'verified' | 'rejected') {
    await apiFetch(`/api/v1/admin/people/${personId}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    });
    setStatusMsg('وضعیت تایید متفکر به‌روزرسانی شد.');
    await loadDashboard();
    await onDataChanged();
  }

  async function handleToggleSource(src: SourceConfig) {
    const nextStatus = src.status === 'active' ? 'paused' : 'active';
    await apiFetch(`/api/v1/admin/sources/${src.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadDashboard();
  }

  async function handleIngestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setIngesting(true);
    try {
      const res = await apiFetch<{ id: string; processed: { publicationStatus: string; overallConfidence: number } }>(
        '/api/v1/admin/content/ingest',
        {
          method: 'POST',
          body: JSON.stringify({
            sourceUrl: ingestUrl,
            originalTitle: ingestTitle,
            rawText: ingestText,
            authorId: ingestAuthor,
            contentType: ingestType,
            attributionRole: ingestRole,
            fetchFromUrl: !ingestText.trim(),
          }),
        }
      );
      setStatusMsg(
        `پردازش هوش مصنوعی انجام شد (${res.processed.publicationStatus === 'published' ? 'انتشار خودکار' : 'نگهداری برای بازبینی'} · امتیاز اطمینان: ${Math.round(
          res.processed.overallConfidence * 100
        )}٪).`
      );
      setIngestUrl('');
      setIngestTitle('');
      setIngestText('');
      await loadDashboard();
      await onDataChanged();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'خطا در خط لوله پردازش.');
    } finally {
      setIngesting(false);
    }
  }

  async function handleSaveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!aiDraft) return;
    await apiFetch('/api/v1/admin/ai-config', {
      method: 'PUT',
      body: JSON.stringify(aiDraft),
    });
    setStatusMsg('تنظیمات مرکز کنترل هوش مصنوعی ذخیره شد.');
    await loadDashboard();
  }

  async function handleSaveRanking(rc: RankingConfig) {
    await apiFetch(`/api/v1/admin/ranking-configs/${rc.domain}`, {
      method: 'PUT',
      body: JSON.stringify(rc),
    });
    setStatusMsg(`ضرایب رتبه‌بندی حوزه ${rc.domain} ذخیره شد.`);
    await loadDashboard();
  }

  if (!authStatus) {
    return <div className="h-48 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] animate-pulse" />;
  }

  if (!authStatus.isAuthed) {
    return (
      <div className="max-w-md mx-auto bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
          <Shield className="w-5 h-5" />
          <h1 className="text-lg font-bold text-[#18181B] dark:text-[#F3F4F6]">
            {authStatus.needsClaim ? 'راه‌اندازی اولیه رمز پنل مدیریت' : 'ورود به پنل مدیریت دارتیکل'}
          </h1>
        </div>
        <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
          {authStatus.needsClaim
            ? 'هنوز رمزی برای پنل مدیریت تنظیم نشده است. یک رمز حداقل ۶ کاراکتری تعیین کنید تا حساب مدیریت قفل و ایمن شود.'
            : 'رمز دسترسی مدیریت را وارد کنید.'}
        </p>
        {authError && <p className="text-xs text-rose-600">{authError}</p>}
        <form onSubmit={handleAdminAuth} className="space-y-3">
          <label htmlFor="admin-passcode-input" className="sr-only">رمز مدیریت</label>
          <input
            id="admin-passcode-input"
            type="password"
            dir="ltr"
            required
            minLength={6}
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Admin passcode (min 6 chars)"
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
          >
            {authStatus.needsClaim ? 'ثبت رمز و ورود به پنل' : 'ورود به پنل مدیریت'}
          </button>
        </form>
      </div>
    );
  }

  if (!dashboard) return null;

  const sources: SourceConfig[] = dashboard.sources.map((s) => ({
    id: String(s.id),
    name: String(s.name),
    sourceType: String(s.source_type) as SourceConfig['sourceType'],
    url: String(s.url),
    personId: s.person_id ? String(s.person_id) : null,
    status: String(s.status) as SourceConfig['status'],
    pollIntervalHours: Number(s.poll_interval_hours),
    activationWatermarkDate: String(s.activation_watermark_date),
    lastPolledAt: s.last_polled_at ? String(s.last_polled_at) : null,
    nextPollAt: s.next_poll_at ? String(s.next_poll_at) : null,
    discoveredCount: Number(s.discovered_count),
    successRate: Number(s.success_rate),
    lastError: s.last_error ? String(s.last_error) : null,
  }));

  const unverifiedKols = people.filter((p) => p.verificationStatus === 'unverified');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">پنل مدیریت و کنترل کیفیت دارتیکل</h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
            مدیریت متفکران، صف بررسی، منابع، خط لوله هوش مصنوعی Gemini و تنظیم ضرایب رتبه‌بندی.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await apiFetch('/api/v1/admin/auth/logout', { method: 'POST' });
            setMemoryAdminToken(null);
            await checkAdminStatus();
          }}
          className="px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151]"
        >
          خروج از مدیریت
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline">بستن</button>
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
        {[
          { id: 'overview', label: 'داشبورد و گزارش‌ها' },
          { id: 'moderation', label: `صف بررسی (${dashboard.stats.pendingModeration})` },
          { id: 'kols', label: `تایید متفکران (${unverifiedKols.length})` },
          { id: 'ingest', label: 'خط لوله هوش مصنوعی (Gemini)' },
          { id: 'sources', label: 'مدیریت منابع' },
          { id: 'ai_ranking', label: 'تنظیمات AI و رتبه‌بندی' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === t.id
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'کل متفکران', value: dashboard.stats.totalKols },
              { label: 'تاییدشده / در انتظار', value: `${dashboard.stats.verifiedKols} / ${dashboard.stats.unverifiedKols}` },
              { label: 'محتوای منتشرشده', value: dashboard.stats.totalContent },
              { label: 'منابع فعال', value: `${dashboard.stats.activeSources} از ${dashboard.stats.totalSources}` },
            ].map((stat, i) => (
              <div key={i} className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4">
                <div className="text-xs text-[#57534E] dark:text-[#9CA3AF]">{stat.label}</div>
                <div className="text-xl font-bold tabular-nums mt-1">{stat.value}</div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5">
            <h2 className="text-sm font-bold mb-3">لاگ ممیزی عملیات مدیریت</h2>
            <ul className="space-y-2 text-xs">
              {dashboard.auditLogs.length === 0 ? (
                <li className="text-[#57534E]">هنوز رویدادی ثبت نشده است.</li>
              ) : (
                dashboard.auditLogs.slice(0, 10).map((log) => (
                  <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b last:border-b-0 border-[#E5E0D8]/60 dark:border-[#1F2937]">
                    <span className="font-mono-tabular min-w-0 break-all">{log.action} {log.targetId ? `(${log.targetId})` : ''}</span>
                    <span className="text-[#78716C] tabular-nums shrink-0">{log.createdAt.slice(0, 16)}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'moderation' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold">پیشنهادهای ارسالی کاربران</h2>
          {dashboard.moderationQueue.length === 0 ? (
            <p className="text-xs text-[#57534E]">صف بررسی خالی است.</p>
          ) : (
            <ul className="space-y-3">
              {dashboard.moderationQueue.map((item) => (
                <li
                  key={item.id}
                  className="p-4 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold">{item.title}</div>
                    <div className="text-[#57534E] mt-1">
                      نوع: {item.itemType} · وضعیت: {item.status}
                    </div>
                  </div>
                  {item.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleResolveModeration(item.id, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تایید و انتشار جهانی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveModeration(item.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-700 text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>رد کردن</span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'kols' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold">پروفایل‌های تاییدنشده در انتظار ارتقا به دایرکتوری رسمی</h2>
          {unverifiedKols.length === 0 ? (
            <p className="text-xs text-[#57534E]">تمام متفکران فعلی تاییدشده هستند.</p>
          ) : (
            <ul className="space-y-3">
              {unverifiedKols.map((p) => (
                <li key={p.id} className="p-4 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold">{p.nameFa} ({p.name})</div>
                    <div className="text-[#57534E] mt-0.5 break-words">{p.shortBioFa}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleVerifyKol(p.id, 'verified')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white"
                    >
                      تایید رسمی
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyKol(p.id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-rose-700 text-white"
                    >
                      رد کردن
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'ingest' && (
        <form
          onSubmit={handleIngestSubmit}
          className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-bold">
              ورود و پردازش هوشمند محتوا با خط لوله Gemini ({dashboard.aiConfig.model})
            </h2>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
            محتوای جدید را وارد کنید تا خلاصه ۲ تا ۴ جمله‌ای فارسی، نکات کلیدی، موضوعات و امتیاز اطمینان چندبعدی محاسبه شود.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ing-author" className="block text-xs font-medium mb-1">متفکر منتسب</label>
              <select
                id="ing-author"
                value={ingestAuthor}
                onChange={(e) => setIngestAuthor(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                {people.slice(0, 60).map((p) => (
                  <option key={p.id} value={p.id}>{p.nameFa} ({p.name})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ing-type" className="block text-xs font-medium mb-1">نوع محتوا</label>
              <select
                id="ing-type"
                value={ingestType}
                onChange={(e) => setIngestType(e.target.value as ContentType)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <option value="article">مقاله</option>
                <option value="interview">مصاحبه</option>
                <option value="tweet">توییت / رشته‌توییت</option>
              </select>
            </div>
            <div>
              <label htmlFor="ing-role" className="block text-xs font-medium mb-1">نقش انتساب</label>
              <select
                id="ing-role"
                value={ingestRole}
                onChange={(e) => setIngestRole(e.target.value as AttributionRole)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <option value="author">نویسنده (Author)</option>
                <option value="interview_guest">مهمان مصاحبه (Guest)</option>
                <option value="interview_host">میزبان مصاحبه (Host)</option>
                <option value="mentioned">فقط ذکر نام (Mentioned — رد می‌شود)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ing-url" className="block text-xs font-medium mb-1">نشانی اصلی منبع (URL)</label>
              <input
                id="ing-url"
                dir="ltr"
                required
                value={ingestUrl}
                onChange={(e) => setIngestUrl(e.target.value)}
                placeholder="https://example.com/article"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label htmlFor="ing-title" className="block text-xs font-medium mb-1">عنوان اصلی</label>
              <input
                id="ing-title"
                dir="ltr"
                value={ingestTitle}
                onChange={(e) => setIngestTitle(e.target.value)}
                placeholder="Original English or source title..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ing-text" className="block text-xs font-medium mb-1">متن یا رونوشت منبع (اختیاری: در صورت خالی بودن از URL دریافت می‌شود)</label>
            <textarea
              id="ing-text"
              rows={4}
              value={ingestText}
              onChange={(e) => setIngestText(e.target.value)}
              placeholder="متن کامل مقاله یا رونوشت مصاحبه برای خلاصه‌سازی دقیق فارسی..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <button
            type="submit"
            disabled={ingesting}
            className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {ingesting ? 'در حال پردازش با Gemini...' : 'اجرای خط لوله پردازش و خلاصه‌سازی'}
          </button>
        </form>
      )}

      {activeTab === 'sources' && (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[#E5E0D8] dark:border-[#1F2937] text-[#57534E]">
              <tr>
                <th className="py-3 px-4">منبع</th>
                <th className="py-3 px-4">نوع</th>
                <th className="py-3 px-4">وضعیت</th>
                <th className="py-3 px-4">دوره بررسی</th>
                <th className="py-3 px-4">واترمارک شروع</th>
                <th className="py-3 px-4">نرخ موفقیت</th>
                <th className="py-3 px-4">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#1F2937]">
              {sources.map((src) => (
                <tr key={src.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold">{src.name}</div>
                    {src.lastError && <div className="text-[11px] text-rose-600 mt-0.5">{src.lastError}</div>}
                  </td>
                  <td className="py-3 px-4">{src.sourceType}</td>
                  <td className="py-3 px-4">{src.status === 'active' ? 'فعال' : 'متوقف'}</td>
                  <td className="py-3 px-4 tabular-nums">هر {src.pollIntervalHours} ساعت</td>
                  <td className="py-3 px-4 font-mono-tabular text-[11px]">{src.activationWatermarkDate.slice(0, 10)}</td>
                  <td className="py-3 px-4 tabular-nums">{Math.round(src.successRate * 100)}٪</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleSource(src)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E0D8] dark:border-[#374151]"
                    >
                      {src.status === 'active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{src.status === 'active' ? 'توقف' : 'فعال‌سازی'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'ai_ranking' && aiDraft && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveAiConfig}
            className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4 text-xs"
          >
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-700" />
              <span>مرکز کنترل هوش مصنوعی</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ai-model-inp" className="block mb-1">مدل فعال</label>
                <input
                  id="ai-model-inp"
                  dir="ltr"
                  value={aiDraft.model}
                  onChange={(e) => setAiDraft({ ...aiDraft, model: e.target.value })}
                  className="w-full px-3 py-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>
              <div>
                <label htmlFor="ai-ver-inp" className="block mb-1">نسخه پرامپت</label>
                <input
                  id="ai-ver-inp"
                  dir="ltr"
                  value={aiDraft.promptVersion}
                  onChange={(e) => setAiDraft({ ...aiDraft, promptVersion: e.target.value })}
                  className="w-full px-3 py-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>
              <div>
                <label htmlFor="ai-pub-th" className="block mb-1">آستانه انتشار خودکار</label>
                <input
                  id="ai-pub-th"
                  type="number"
                  step="0.05"
                  min="0.5"
                  max="1"
                  value={aiDraft.autoPublishConfidenceThreshold}
                  onChange={(e) =>
                    setAiDraft({ ...aiDraft, autoPublishConfidenceThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>
              <div>
                <label htmlFor="ai-rev-th" className="block mb-1">آستانه نگهداری برای بررسی</label>
                <input
                  id="ai-rev-th"
                  type="number"
                  step="0.05"
                  min="0.2"
                  max="0.9"
                  value={aiDraft.reviewConfidenceThreshold}
                  onChange={(e) => setAiDraft({ ...aiDraft, reviewConfidenceThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ai-sys-prompt" className="block mb-1">الگوی دستورالعمل خلاصه‌سازی فارسی</label>
              <textarea
                id="ai-sys-prompt"
                rows={4}
                value={aiDraft.systemPromptTemplate}
                onChange={(e) => setAiDraft({ ...aiDraft, systemPromptTemplate: e.target.value })}
                className="w-full px-3 py-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-700 text-white font-semibold">
              ذخیره پیکربندی AI
            </button>
          </form>

          <div className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4 text-xs">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-700" />
              <span>تنظیم ضرایب الگوریتم رتبه‌بندی خوراک «برای شما»</span>
            </h2>
            {dashboard.rankingConfigs.map((rc) => (
              <div key={rc.id} className="p-3.5 rounded-lg border border-[#E5E0D8] dark:border-[#1F2937] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">حوزه: {rc.domain}</span>
                  <button
                    type="button"
                    onClick={() => handleSaveRanking(rc)}
                    className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                  >
                    ذخیره ضرایب
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 tabular-nums">
                  <span>اولویت شخصی: {rc.personalPriorityWeight}</span>
                  <span>رتبه تحریریه: {rc.editorialPriorityWeight}</span>
                  <span>مرتبط‌بودن موضوع: {rc.topicRelevanceWeight}</span>
                  <span>کیفیت محتوا: {rc.contentQualityWeight}</span>
                  <span>تازگی انتشار: {rc.recencyWeight}</span>
                  <span>تطابق علاقه: {rc.interestMatchWeight}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

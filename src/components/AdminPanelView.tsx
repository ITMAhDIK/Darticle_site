import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  GitMerge,
  KeyRound,
  LogOut,
  Plus,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiFetch, setMemoryAdminToken } from '../api/client';
import type {
  AiConfig,
  ContentItem,
  EntityChangeProposal,
  Person,
  RankingConfig,
  UnifiedEntityType,
} from '../types/darticle';
import { formatDateFa, formatDomainFa, formatEntityTypeFa } from '../utils/labels';

interface AdminPanelViewProps {
  onExitAdmin: () => void;
}

interface AdminDashboardResponse {
  stats: Record<string, number>;
  diagnostics: {
    geminiApiConfigured: boolean;
    sessionSecretConfigured: boolean;
    nodeEnv: string;
    dbPathConfigured: boolean;
    sourceErrors: Array<Record<string, unknown>>;
  };
  entities: Person[];
  sources: Array<{
    id: string;
    name: string;
    source_type: string;
    status: string;
    poll_interval_hours: number;
    last_error: string | null;
  }>;
  moderationQueue: Array<{
    id: string;
    itemType: string;
    title: string;
    payload: Record<string, unknown>;
    status: string;
    createdAt: string;
  }>;
  changeProposals: EntityChangeProposal[];
  taxonomyProposals: Array<{
    id: string;
    proposalType: string;
    nameFa: string;
    nameEn: string;
    domain: string;
    descriptionFa: string;
    status: string;
    createdAt: string;
  }>;
  rankingConfigs: RankingConfig[];
  aiConfig: AiConfig;
  contentItems: ContentItem[];
  auditLogs: Array<{
    id: string;
    adminUserId: string;
    action: string;
    targetId: string | null;
    createdAt: string;
  }>;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ onExitAdmin }) => {
  const [authStatus, setAuthStatus] = useState<{
    checked: boolean;
    isAuthed: boolean;
    needsClaim: boolean;
  }>({ checked: false, isAuthed: false, needsClaim: false });
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'inbox' | 'entities' | 'content' | 'config'>('inbox');
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // New entity state
  const [newEntType, setNewEntType] = useState<UnifiedEntityType>('person');
  const [newEntNameFa, setNewEntNameFa] = useState('');
  const [newEntNameEn, setNewEntNameEn] = useState('');
  const [newEntTitleFa, setNewEntTitleFa] = useState('');
  const [newEntBioFa, setNewEntBioFa] = useState('');
  const [newEntWebsite, setNewEntWebsite] = useState('');

  // Merge duplicates state
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');

  // AI content ingestion state
  const [ingestUrl, setIngestUrl] = useState('');
  const [ingestAuthorId, setIngestAuthorId] = useState('');
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestText, setIngestText] = useState('');
  const [ingestFetchUrl, setIngestFetchUrl] = useState(true);
  const [ingesting, setIngesting] = useState(false);

  // Proposal note map
  const [noteByProposal, setNoteByProposal] = useState<Record<string, string>>({});

  const checkAdminAuth = async () => {
    try {
      const res = await apiFetch<{ isAuthed: boolean; needsClaim: boolean }>('/api/v1/admin/auth/status');
      setAuthStatus({ checked: true, isAuthed: res.isAuthed, needsClaim: res.needsClaim });
      if (res.isAuthed) {
        void loadDashboard();
      }
    } catch (err) {
      setAuthStatus({ checked: true, isAuthed: false, needsClaim: false });
      setAuthError(err instanceof Error ? err.message : 'خطا در بررسی دسترسی سوپرادمین');
    }
  };

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<AdminDashboardResponse>('/api/v1/admin/dashboard');
      setDashboard(res);
      if (!ingestAuthorId && res.entities.length > 0) {
        setIngestAuthorId(res.entities[0].id);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا در بارگذاری داشبورد ادمین');
    }
  };

  useEffect(() => {
    void checkAdminAuth();
  }, []);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const endpoint = authStatus.needsClaim ? '/api/v1/admin/auth/claim' : '/api/v1/admin/auth/login';
      const res = await apiFetch<{ ok: boolean; token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setMemoryAdminToken(res.token);
      setPasscode('');
      setAuthStatus({ checked: true, isAuthed: true, needsClaim: false });
      void loadDashboard();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'رمز سوپرادمین معتبر نیست.');
    }
  };

  const handleAdminLogout = async () => {
    try {
      await apiFetch('/api/v1/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setMemoryAdminToken(null);
    setDashboard(null);
    setAuthStatus({ checked: true, isAuthed: false, needsClaim: false });
  };

  const handleResolveChangeProposal = async (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'clarification_requested'
  ) => {
    setActionError(null);
    try {
      await apiFetch(`/api/v1/admin/proposals/${proposalId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, adminNoteFa: noteByProposal[proposalId] || '' }),
      });
      setStatusMessage('پیشنهاد ویرایش پروفایل تعیین تکلیف شد.');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا در ثبت تصمیم');
    }
  };

  const handleResolveModeration = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiFetch(`/api/v1/admin/moderation/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setStatusMessage('مورد صف بررسی تایید/رد شد.');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا');
    }
  };

  const handleResolveTaxonomy = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiFetch(`/api/v1/admin/taxonomy-proposals/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setStatusMessage('پیشنهاد موضوع بررسی شد.');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا');
    }
  };

  const handleCreateVerifiedEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      await apiFetch('/api/v1/admin/entities', {
        method: 'POST',
        body: JSON.stringify({
          entityType: newEntType,
          nameFa: newEntNameFa,
          name: newEntNameEn,
          titleFa: newEntTitleFa,
          shortBioFa: newEntBioFa,
          officialWebsite: newEntWebsite || undefined,
        }),
      });
      setNewEntNameFa('');
      setNewEntNameEn('');
      setNewEntTitleFa('');
      setNewEntBioFa('');
      setNewEntWebsite('');
      setStatusMessage('موجودیت جدید تاییدشده به پایگاه دانش اضافه شد.');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا در ثبت موجودیت');
    }
  };

  const handleMergeEntities = async () => {
    if (!mergeSourceId || !mergeTargetId) return;
    setActionError(null);
    try {
      await apiFetch('/api/v1/admin/entities/merge', {
        method: 'POST',
        body: JSON.stringify({ sourceEntityId: mergeSourceId, targetEntityId: mergeTargetId }),
      });
      setStatusMessage('دو موجودیت تکراری با موفقیت ادغام شدند.');
      setMergeSourceId('');
      setMergeTargetId('');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا در ادغام');
    }
  };

  const handleIngestContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIngesting(true);
    setActionError(null);
    try {
      await apiFetch('/api/v1/admin/content/ingest', {
        method: 'POST',
        body: JSON.stringify({
          sourceUrl: ingestUrl,
          authorId: ingestAuthorId,
          originalTitle: ingestTitle || undefined,
          rawText: ingestText || undefined,
          fetchFromUrl: ingestFetchUrl,
          contentType: 'article',
          attributionRole: 'author',
        }),
      });
      setIngestUrl('');
      setIngestTitle('');
      setIngestText('');
      setStatusMessage('محتوا با خط لوله هوش مصنوعی پردازش و ثبت شد.');
      void loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'خطا در پردازش محتوا');
    } finally {
      setIngesting(false);
    }
  };

  if (!authStatus.checked) {
    return <div className="p-12 text-center text-sm text-stone-500">در حال بررسی دسترسی سوپرادمین...</div>;
  }

  if (!authStatus.isAuthed) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-700" />
              <h1 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                {authStatus.needsClaim ? 'راه‌اندازی اولیه سوپرادمین دارتیکل' : 'ورود به کنسول تحریریه و سوپرادمین'}
              </h1>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="text-xs text-stone-500 hover:text-stone-900 flex items-center gap-1"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>بازگشت</span>
            </button>
          </div>

          <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed">
            {authStatus.needsClaim
              ? 'هنوز رمز سوپرادمین تنظیم نشده است. یک رمز حداقل ۶ کاراکتری برای قفل کردن این کنسول تعریف کنید.'
              : 'این بخش کاملاً ایزوله از ناوبری کاربران عادی است. برای ورود رمز سوپرادمین را وارد کنید.'}
          </p>

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">رمز سوپرادمین</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
                <input
                  type="password"
                  dir="ltr"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  minLength={6}
                  required
                  className="w-full pr-9 pl-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
              </div>
            </div>
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-stone-900 dark:bg-blue-700 text-white text-sm font-medium"
            >
              {authStatus.needsClaim ? 'تنظیم رمز و ورود' : 'ورود به کنسول مدیریت'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">بخش ایزوله‌شده سوپرادمین</p>
          <h1 className="text-xl font-bold text-stone-900 dark:text-slate-100">کنسول کنترل تحریریه و دانش دارتیکل</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-xs"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>خروج به فضای کاربری</span>
          </button>
          <button
            type="button"
            onClick={() => void handleAdminLogout()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs text-red-600"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج ادمین</span>
          </button>
        </div>
      </div>

      {dashboard && (
        <>
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              ['کاربران', dashboard.stats.totalUsers],
              ['کل موجودیت‌ها', dashboard.stats.totalEntities],
              ['محتوای منتشرشده', dashboard.stats.totalContent],
              ['پیشنهادهای ویرایش', dashboard.stats.pendingEditProposals],
              ['صف بررسی', dashboard.stats.pendingModeration],
              ['شبکه‌های خصوصی', dashboard.stats.personalNetworksCount],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl p-3.5"
              >
                <div className="text-xs text-stone-500">{label}</div>
                <div className="text-xl font-bold tabular-nums text-stone-900 dark:text-slate-100 mt-1">{val ?? 0}</div>
              </div>
            ))}
          </div>

          {statusMessage && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
              <span>{statusMessage}</span>
              <button type="button" onClick={() => setStatusMessage(null)}>
                بستن
              </button>
            </div>
          )}
          {actionError && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700">
              {actionError}
            </div>
          )}

          {/* Admin Section Tabs */}
          <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
            {[
              ['inbox', 'صندوق بررسی و پیشنهادهای ویرایش'],
              ['entities', 'مدیریت و ادغام موجودیت‌ها'],
              ['content', 'تزریق محتوای هوش مصنوعی'],
              ['config', 'منابع، رتبه‌بندی و وضعیت سرور'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key as typeof tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  tab === key
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'inbox' && (
            <div className="space-y-6">
              {/* Entity Profile Edit Proposals with Diff */}
              <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">
                  پیشنهادهای ویرایش پروفایل موجودیت‌ها ({dashboard.changeProposals.length})
                </h2>
                {dashboard.changeProposals.length === 0 ? (
                  <p className="text-sm text-stone-500">پیشنهاد ویرایشی ثبت نشده است.</p>
                ) : (
                  <div className="space-y-4">
                    {dashboard.changeProposals.map((prop) => (
                      <div
                        key={prop.id}
                        className="p-4 rounded-xl border border-stone-200 dark:border-slate-800 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-bold text-stone-900 dark:text-slate-100">
                            {prop.entityNameFa} ({prop.entityName})
                          </div>
                          <span className="text-xs text-stone-500">
                            وضعیت: {prop.status} · {formatDateFa(prop.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 dark:text-slate-400">دلیل کاربر: {prop.rationaleFa}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-900 border border-stone-100 dark:border-slate-800">
                            <div className="font-semibold mb-1 text-stone-500">وضعیت فعلی</div>
                            <pre className="whitespace-pre-wrap font-mono-tabular text-[11px]" dir="auto">
                              {JSON.stringify(prop.currentSnapshot, null, 2)}
                            </pre>
                          </div>
                          <div className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900">
                            <div className="font-semibold mb-1 text-blue-800 dark:text-blue-400">تغییر پیشنهادی</div>
                            <pre className="whitespace-pre-wrap font-mono-tabular text-[11px]" dir="auto">
                              {JSON.stringify(prop.proposedChanges, null, 2)}
                            </pre>
                          </div>
                        </div>
                        {prop.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-2 pt-2">
                            <input
                              type="text"
                              value={noteByProposal[prop.id] || ''}
                              onChange={(e) =>
                                setNoteByProposal((prev) => ({ ...prev, [prop.id]: e.target.value }))
                              }
                              placeholder="یادداشت تحریریه (اختیاری)..."
                              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                            />
                            <button
                              type="button"
                              onClick={() => void handleResolveChangeProposal(prop.id, 'approved')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>تایید و اعمال</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleResolveChangeProposal(prop.id, 'clarification_requested')}
                              className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 dark:text-amber-300 text-xs"
                            >
                              درخواست شفاف‌سازی
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleResolveChangeProposal(prop.id, 'rejected')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>رد</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Moderation Queue & Taxonomy Proposals */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h2 className="text-base font-bold">موجودیت‌ها و پیوندهای در انتظار بررسی</h2>
                  {dashboard.moderationQueue.filter((m) => m.status === 'pending').length === 0 ? (
                    <p className="text-xs text-stone-500">صف بررسی خالی است.</p>
                  ) : (
                    dashboard.moderationQueue
                      .filter((m) => m.status === 'pending')
                      .map((m) => (
                        <div key={m.id} className="p-3 rounded-xl border border-stone-100 dark:border-slate-800 space-y-2">
                          <div className="text-xs font-semibold">{m.title}</div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleResolveModeration(m.id, 'approved')}
                              className="px-3 py-1 rounded bg-emerald-700 text-white text-xs"
                            >
                              تایید
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleResolveModeration(m.id, 'rejected')}
                              className="px-3 py-1 rounded border border-red-200 text-red-600 text-xs"
                            >
                              رد
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </section>

                <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h2 className="text-base font-bold">پیشنهاد موضوعات جدید</h2>
                  {dashboard.taxonomyProposals.filter((t) => t.status === 'pending').length === 0 ? (
                    <p className="text-xs text-stone-500">پیشنهاد موضوع جدیدی در صف نیست.</p>
                  ) : (
                    dashboard.taxonomyProposals
                      .filter((t) => t.status === 'pending')
                      .map((t) => (
                        <div key={t.id} className="p-3 rounded-xl border border-stone-100 dark:border-slate-800 space-y-2">
                          <div className="text-xs font-semibold">
                            {t.nameFa} ({t.nameEn}) · {formatDomainFa(t.domain)}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleResolveTaxonomy(t.id, 'approved')}
                              className="px-3 py-1 rounded bg-emerald-700 text-white text-xs"
                            >
                              افزودن به موضوعات رسمی
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleResolveTaxonomy(t.id, 'rejected')}
                              className="px-3 py-1 rounded border border-red-200 text-red-600 text-xs"
                            >
                              رد
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </section>
              </div>
            </div>
          )}

          {tab === 'entities' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateVerifiedEntity}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-blue-700" />
                  <span>ثبت موجودیت تاییدشده رسمی</span>
                </h2>
                <select
                  value={newEntType}
                  onChange={(e) => setNewEntType(e.target.value as UnifiedEntityType)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                >
                  <option value="person">متفکر / شخص</option>
                  <option value="company">شرکت</option>
                  <option value="research_lab">آزمایشگاه پژوهشی</option>
                  <option value="investment_firm">شرکت سرمایه‌گذاری</option>
                  <option value="fund">صندوق</option>
                  <option value="institution">نهاد علمی</option>
                </select>
                <input
                  type="text"
                  required
                  value={newEntNameFa}
                  onChange={(e) => setNewEntNameFa(e.target.value)}
                  placeholder="نام فارسی..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={newEntNameEn}
                  onChange={(e) => setNewEntNameEn(e.target.value)}
                  placeholder="English Name"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <input
                  type="text"
                  value={newEntTitleFa}
                  onChange={(e) => setNewEntTitleFa(e.target.value)}
                  placeholder="عنوان شغلی یا توضیح یک‌خطی..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <input
                  type="url"
                  dir="ltr"
                  value={newEntWebsite}
                  onChange={(e) => setNewEntWebsite(e.target.value)}
                  placeholder="https://official-website.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <textarea
                  rows={2}
                  value={newEntBioFa}
                  onChange={(e) => setNewEntBioFa(e.target.value)}
                  placeholder="شرح مختصر فارسی..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <button type="submit" className="w-full py-2 rounded-lg bg-blue-800 text-white text-xs font-medium">
                  ثبت رسمی در پایگاه دانش
                </button>

                <div className="pt-4 border-t border-stone-100 dark:border-slate-800 space-y-2">
                  <h3 className="text-xs font-bold flex items-center gap-1.5">
                    <GitMerge className="w-3.5 h-3.5 text-amber-700" />
                    <span>ادغام موجودیت تکراری</span>
                  </h3>
                  <select
                    value={mergeSourceId}
                    onChange={(e) => setMergeSourceId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded border border-stone-200 dark:border-slate-700 bg-transparent"
                  >
                    <option value="">موجودیت مبدأ (حذف‌شونده)...</option>
                    {dashboard.entities.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nameFa} ({e.verificationStatus})
                      </option>
                    ))}
                  </select>
                  <select
                    value={mergeTargetId}
                    onChange={(e) => setMergeTargetId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded border border-stone-200 dark:border-slate-700 bg-transparent"
                  >
                    <option value="">موجودیت مقصد (نگه‌داشته‌شونده)...</option>
                    {dashboard.entities.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nameFa}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleMergeEntities()}
                    className="w-full py-1.5 rounded-lg border border-amber-300 text-amber-800 dark:text-amber-300 text-xs"
                  >
                    اجرای ادغام ایمن
                  </button>
                </div>
              </form>

              <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-bold">فهرست موجودیت‌ها ({dashboard.entities.length})</h2>
                <div className="divide-y divide-stone-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
                  {dashboard.entities.map((ent) => (
                    <div key={ent.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                          {ent.nameFa} <span className="text-xs text-stone-400 font-normal">({ent.name})</span>
                        </div>
                        <div className="text-xs text-stone-500">
                          {formatEntityTypeFa(ent.entityType)} · {ent.verificationStatus}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {ent.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/v1/admin/entities/${ent.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ verificationStatus: 'verified' }),
                              });
                              void loadDashboard();
                            }}
                            className="px-2.5 py-1 rounded bg-emerald-700 text-white text-xs"
                          >
                            تایید رسمی
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'content' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleIngestContent}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-700" />
                  <span>خلاصه‌سازی و ورود محتوا با هوش مصنوعی</span>
                </h2>
                <input
                  type="url"
                  required
                  dir="ltr"
                  value={ingestUrl}
                  onChange={(e) => setIngestUrl(e.target.value)}
                  placeholder="https://example.com/article"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <select
                  value={ingestAuthorId}
                  onChange={(e) => setIngestAuthorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                >
                  {dashboard.entities.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nameFa} ({e.name})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={ingestTitle}
                  onChange={(e) => setIngestTitle(e.target.value)}
                  placeholder="عنوان اصلی (اختیاری)"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <textarea
                  rows={4}
                  value={ingestText}
                  onChange={(e) => setIngestText(e.target.value)}
                  placeholder="متن خام برای پردازش دقیق‌تر (در صورت خالی بودن از نشانی واکشی می‌شود)..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={ingestFetchUrl}
                    onChange={(e) => setIngestFetchUrl(e.target.checked)}
                  />
                  <span>دریافت خودکار متن از نشانی منبع</span>
                </label>
                <button
                  type="submit"
                  disabled={ingesting}
                  className="w-full py-2.5 rounded-lg bg-blue-800 text-white text-xs font-medium disabled:opacity-60"
                >
                  {ingesting ? 'در حال پردازش...' : 'اجرای پردازش و ثبت'}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-bold">آخرین مطالب پایگاه دانش ({dashboard.contentItems.length})</h2>
                <div className="divide-y divide-stone-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
                  {dashboard.contentItems.map((ci) => (
                    <div key={ci.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                          {ci.persianTitle}
                        </div>
                        <div className="text-xs text-stone-500">
                          {ci.authorNameFa} · اطمینان {Math.round(ci.confidenceScore * 100)}٪ · وضعیت: {ci.publicationStatus}
                        </div>
                      </div>
                      <select
                        value={ci.publicationStatus}
                        onChange={async (e) => {
                          await apiFetch(`/api/v1/admin/content/${ci.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ publicationStatus: e.target.value }),
                          });
                          void loadDashboard();
                        }}
                        className="px-2 py-1 text-xs rounded border border-stone-200 dark:border-slate-700 bg-transparent shrink-0"
                      >
                        <option value="published">منتشرشده</option>
                        <option value="review">نیازمند بازبینی</option>
                        <option value="rejected">ردشده</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'config' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-blue-700" />
                  <span>منابع پایش ({dashboard.sources.length})</span>
                </h2>
                <div className="divide-y divide-stone-100 dark:divide-slate-800">
                  {dashboard.sources.map((src) => (
                    <div key={src.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="text-xs">
                        <div className="font-semibold text-stone-900 dark:text-slate-100">{src.name}</div>
                        <div className="text-stone-500">
                          {src.source_type} · هر {src.poll_interval_hours} ساعت
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/admin/sources/${src.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: src.status === 'active' ? 'paused' : 'active' }),
                          });
                          void loadDashboard();
                        }}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          src.status === 'active'
                            ? 'border-emerald-200 text-emerald-700'
                            : 'border-stone-200 text-stone-500'
                        }`}
                      >
                        {src.status === 'active' ? 'فعال' : 'متوقف'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-blue-700" />
                  <span>پیکربندی هوش مصنوعی و سلامت سامانه</span>
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-900">
                    مدل هوش مصنوعی: <strong dir="ltr">{dashboard.aiConfig.model}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-900">
                    کلید Gemini:{' '}
                    <strong>{dashboard.diagnostics.geminiApiConfigured ? 'متصل' : 'Fallback محلی'}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-900">
                    محیط اجرا: <strong dir="ltr">{dashboard.diagnostics.nodeEnv}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-stone-50 dark:bg-slate-900">
                    Session Secret: <strong>{dashboard.diagnostics.sessionSecretConfigured ? 'امن' : 'پیش‌فرض توسعه'}</strong>
                  </div>
                </div>
                <div className="text-xs text-stone-500">
                  آخرین رویدادهای ممیزی ({dashboard.auditLogs.length}):{' '}
                  {dashboard.auditLogs
                    .slice(0, 4)
                    .map((a) => a.action)
                    .join(' · ')}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};

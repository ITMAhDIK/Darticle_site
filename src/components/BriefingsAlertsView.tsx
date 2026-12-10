import { useEffect, useState } from 'react';
import { Bell, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { BriefingReport, Person, Topic, UserAlert } from '../types/darticle';
import { ContentCard } from './ContentCard';

interface BriefingsAlertsViewProps {
  allPeople: Person[];
  topics: Topic[];
  isAuthed: boolean;
  onRequireAuth: () => void;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleLike: (contentId: string) => void;
  onToggleSave: (contentId: string) => void;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => void;
  onHidePerson: (personId: string) => void;
}

export function BriefingsAlertsView({
  allPeople,
  topics,
  isAuthed,
  onRequireAuth,
  onSelectPerson,
  onSelectTopic,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
}: BriefingsAlertsViewProps) {
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [briefing, setBriefing] = useState<BriefingReport | null>(null);
  const [alerts, setAlerts] = useState<UserAlert[]>([]);
  const [targetType, setTargetType] = useState<'topic' | 'person'>('topic');
  const [targetId, setTargetId] = useState('interest-rates');
  const [label, setLabel] = useState('');

  useEffect(() => {
    apiFetch<BriefingReport>(`/api/v1/briefings?frequency=${frequency}`).then(setBriefing);
  }, [frequency]);

  async function loadAlerts() {
    if (!isAuthed) return;
    const res = await apiFetch<{ items: UserAlert[] }>('/api/v1/alerts');
    setAlerts(res.items);
  }

  useEffect(() => {
    loadAlerts();
  }, [isAuthed]);

  async function handleAddAlert(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthed) {
      onRequireAuth();
      return;
    }
    const autoLabel =
      label.trim() ||
      (targetType === 'topic'
        ? `هشدار موضوع: ${topics.find((t) => t.id === targetId)?.nameFa ?? targetId}`
        : `هشدار متفکر: ${allPeople.find((p) => p.id === targetId)?.nameFa ?? targetId}`);
    await apiFetch('/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify({ label: autoLabel, targetType, targetId }),
    });
    setLabel('');
    await loadAlerts();
  }

  async function togglePause(alert: UserAlert) {
    await apiFetch(`/api/v1/alerts/${alert.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPaused: !alert.isPaused }),
    });
    await loadAlerts();
  }

  async function deleteAlert(id: string) {
    await apiFetch(`/api/v1/alerts/${id}`, { method: 'DELETE' });
    await loadAlerts();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
            گزارش هوشمند و هشدارهای موضوعی
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
            بریفینگ روزانه و هفتگی متناسب با حوزه‌های شما همراه با پایش موضوعات و متفکران کلیدی.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setFrequency('daily')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              frequency === 'daily'
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            گزارش روزانه
          </button>
          <button
            type="button"
            onClick={() => setFrequency('weekly')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              frequency === 'weekly'
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            مرور هفتگی
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 min-w-0 space-y-6">
          {briefing && (
            <>
              <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5">
                <h2 className="text-base font-bold text-[#18181B] dark:text-[#F3F4F6]">
                  {briefing.headlineFa}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  {briefing.topicDevelopments.map((td, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17] border border-[#E5E0D8]/70 dark:border-[#1F2937] text-xs"
                    >
                      <div className="font-bold mb-1">{td.topicNameFa}</div>
                      <p className="text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">{td.summaryFa}</p>
                    </div>
                  ))}
                </div>
              </div>

              {briefing.importantArticles.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold">مقالات مهم این دوره</h3>
                  {briefing.importantArticles.map((item) => (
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

              {briefing.importantInterviews.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold">مصاحبه‌های کلیدی</h3>
                  {briefing.importantInterviews.map((item) => (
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
            </>
          )}
        </section>

        {/* Alerts Management Panel */}
        <aside className="lg:col-span-4 min-w-0 space-y-4">
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>هشدارهای هوشمند من</span>
            </h2>

            <form onSubmit={handleAddAlert} className="space-y-3 pt-2 border-t border-[#E5E0D8]/70 dark:border-[#1F2937]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  aria-label="نوع هدف هشدار"
                  value={targetType}
                  onChange={(e) => {
                    const next = e.target.value as 'topic' | 'person';
                    setTargetType(next);
                    setTargetId(next === 'topic' ? topics[0]?.id || 'ai-agents' : allPeople[0]?.id || 'howard-marks');
                  }}
                  className="w-full min-w-0 max-w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                >
                  <option value="topic">موضوع</option>
                  <option value="person">متفکر</option>
                </select>
                <select
                  aria-label="انتخاب هدف هشدار"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full min-w-0 max-w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                >
                  {targetType === 'topic'
                    ? topics.map((t) => <option key={t.id} value={t.id}>{t.nameFa}</option>)
                    : allPeople.slice(0, 40).map((p) => <option key={p.id} value={p.id}>{p.nameFa}</option>)}
                </select>
              </div>
              <input
                aria-label="عنوان دلخواه هشدار"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="مثلاً: انتشار یادداشت نرخ بهره هاوارد مارکس"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت هشدار</span>
              </button>
            </form>

            {!isAuthed ? (
              <p className="text-xs text-[#57534E]">برای ذخیره هشدارهای شخصی وارد حساب خود شوید.</p>
            ) : alerts.length === 0 ? (
              <p className="text-xs text-[#57534E]">هنوز هشداری ثبت نکرده‌اید.</p>
            ) : (
              <ul className="space-y-2.5 pt-2 border-t border-[#E5E0D8]/70 dark:border-[#1F2937]">
                {alerts.map((al) => (
                  <li
                    key={al.id}
                    className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className={`font-medium break-words ${al.isPaused ? 'line-through opacity-60' : ''}`}>
                        {al.label}
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {al.isPaused ? 'متوقف‌شده' : 'فعال'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={al.isPaused ? `فعال‌سازی ${al.label}` : `توقف ${al.label}`}
                        onClick={() => togglePause(al)}
                        className="p-1.5 rounded hover:bg-white dark:hover:bg-[#1F2937]"
                      >
                        {al.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${al.label}`}
                        onClick={() => deleteAlert(al.id)}
                        className="p-1.5 rounded text-rose-600 hover:bg-white dark:hover:bg-[#1F2937]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

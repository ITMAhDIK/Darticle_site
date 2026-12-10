import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem } from '../types/darticle';
import { ContentCard } from './ContentCard';

interface ActivityPayload {
  liked: ContentItem[];
  saved: ContentItem[];
  recentlyViewed: ContentItem[];
  hiddenContent: Array<{ content_id: string; feedback_type: string; persian_title: string; original_title: string }>;
  hiddenPeople: Array<{ person_id: string; name: string; name_fa: string }>;
}

interface MyActivityViewProps {
  isAuthed: boolean;
  onRequireAuth: () => void;
  onSelectPerson: (personId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onToggleLike: (contentId: string) => Promise<void>;
  onToggleSave: (contentId: string) => Promise<void>;
  onFeedback: (contentId: string, type: 'not_interested' | 'hidden') => Promise<void>;
  onHidePerson: (personId: string) => Promise<void>;
}

export function MyActivityView({
  isAuthed,
  onRequireAuth,
  onSelectPerson,
  onSelectTopic,
  onToggleLike,
  onToggleSave,
  onFeedback,
  onHidePerson,
}: MyActivityViewProps) {
  const [activity, setActivity] = useState<ActivityPayload | null>(null);
  const [subTab, setSubTab] = useState<'saved' | 'liked' | 'viewed' | 'hidden'>('saved');

  async function loadActivity() {
    if (!isAuthed) return;
    const res = await apiFetch<ActivityPayload>('/api/v1/users/activity');
    setActivity(res);
  }

  useEffect(() => {
    loadActivity();
  }, [isAuthed]);

  if (!isAuthed) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-2xl p-10 text-center space-y-4">
        <h1 className="text-xl font-bold">فعالیت من و ذخیره‌های خصوصی</h1>
        <p className="text-sm text-[#57534E] dark:text-[#9CA3AF]">
          مطالب ذخیره‌شده کاملاً خصوصی هستند و برای دیگران نمایش داده نمی‌شوند. برای مشاهده سابقه خود وارد شوید.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-blue-700 text-white"
        >
          ورود یا شروع سریع مهمان
        </button>
      </div>
    );
  }

  const list =
    subTab === 'saved'
      ? activity?.saved ?? []
      : subTab === 'liked'
      ? activity?.liked ?? []
      : activity?.recentlyViewed ?? [];

  async function handleUndoContent(contentId: string) {
    await apiFetch(`/api/v1/content/${contentId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ feedbackType: 'clear' }),
    });
    await loadActivity();
  }

  async function handleUnhidePerson(personId: string) {
    await apiFetch(`/api/v1/content/hidden/person/${personId}`, {
      method: 'POST',
      body: JSON.stringify({ hidden: false }),
    });
    await loadActivity();
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">فعالیت من</h1>
        <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
          مدیریت مطالب ذخیره‌شده خصوصی، پسندیده‌ها، تاریخچه مطالعه و بازگردانی موارد پنهان‌شده.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
        {[
          { id: 'saved', label: `ذخیره‌شده‌های خصوصی (${activity?.saved.length ?? 0})` },
          { id: 'liked', label: `پسندیده‌ها (${activity?.liked.length ?? 0})` },
          { id: 'viewed', label: `بازدیدهای اخیر (${activity?.recentlyViewed.length ?? 0})` },
          {
            id: 'hidden',
            label: `موارد پنهان‌شده (${(activity?.hiddenContent.length ?? 0) + (activity?.hiddenPeople.length ?? 0)})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              subTab === t.id
                ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]'
                : 'text-[#57534E] dark:text-[#9CA3AF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'hidden' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">محتواهای پنهان / کم‌اهمیت</h2>
            {!activity || activity.hiddenContent.length === 0 ? (
              <p className="text-xs text-[#57534E]">موردی پنهان نشده است.</p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {activity.hiddenContent.map((hc) => (
                  <li key={hc.content_id} className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E0D8]/60 dark:border-[#1F2937]">
                    <span className="min-w-0 break-words">{hc.persian_title}</span>
                    <button
                      type="button"
                      onClick={() => handleUndoContent(hc.content_id)}
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>بازگردانی</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold">متفکران پنهان‌شده</h2>
            {!activity || activity.hiddenPeople.length === 0 ? (
              <p className="text-xs text-[#57534E]">متفکری پنهان نشده است.</p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {activity.hiddenPeople.map((hp) => (
                  <li key={hp.person_id} className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E0D8]/60 dark:border-[#1F2937]">
                    <span className="min-w-0 break-words">{hp.name_fa} ({hp.name})</span>
                    <button
                      type="button"
                      onClick={() => handleUnhidePerson(hp.person_id)}
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>لغو پنهان‌سازی</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-8 text-center text-xs text-[#57534E]">
          هنوز موردی در این بخش ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              onSelectPerson={onSelectPerson}
              onSelectTopic={onSelectTopic}
              onToggleLike={async (id) => {
                await onToggleLike(id);
                await loadActivity();
              }}
              onToggleSave={async (id) => {
                await onToggleSave(id);
                await loadActivity();
              }}
              onFeedback={async (id, t) => {
                await onFeedback(id, t);
                await loadActivity();
              }}
              onHidePerson={async (pid) => {
                await onHidePerson(pid);
                await loadActivity();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

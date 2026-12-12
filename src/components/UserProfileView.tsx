import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Building2,
  Check,
  Dices,
  ExternalLink,
  Heart,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Upload,
  User,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ContentItem, Person, Topic, UserProfile } from '../types/darticle';
import { resolveAssetUrl } from '../utils/assets';
import { formatDateFa, formatDomainFa, formatEntityTypeFa } from '../utils/labels';
import { ContentCard } from './ContentCard';

interface UserProfileViewProps {
  user: UserProfile | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  onLogout: () => Promise<void>;
  onUserUpdated: (user: UserProfile) => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenPublicProfile: (username: string) => void;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onLike: (contentId: string) => Promise<void>;
  onSave: (contentId: string) => Promise<void>;
  onOpenSource: (contentId: string, url: string) => void;
}

interface ActivityResponse {
  liked: ContentItem[];
  saved: ContentItem[];
  notInterested: Array<{ id: string; scopeType: string; targetId: string; createdAt: string }>;
  interestEvolution: Array<{ domain: string; weight: number }>;
}

const INTEREST_OPTIONS = [
  { slug: 'ai', label: 'هوش مصنوعی' },
  { slug: 'finance', label: 'بازارهای مالی' },
  { slug: 'startups', label: 'استارتاپ‌ها' },
  { slug: 'technology', label: 'فناوری و زیرساخت' },
];

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  user,
  theme,
  onToggleTheme,
  onOpenAuth,
  onLogout,
  onUserUpdated,
  onSelectEntity,
  onSelectTopic,
  onOpenPublicProfile,
  onToggleFollowEntity,
  onLike,
  onSave,
  onOpenSource,
}) => {
  const [tab, setTab] = useState<'overview' | 'activity' | 'settings'>('overview');
  const [activitySubTab, setActivitySubTab] = useState<'saved' | 'liked' | 'not_interested'>('saved');
  const [activityFilterType, setActivityFilterType] = useState('all');
  const [activityQuery, setActivityQuery] = useState('');

  const [followedEntities, setFollowedEntities] = useState<Person[]>([]);
  const [followedTopics, setFollowedTopics] = useState<Topic[]>([]);
  const [activity, setActivity] = useState<ActivityResponse>({
    liked: [],
    saved: [],
    notInterested: [],
    interestEvolution: [],
  });

  // Settings state
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<{
    checked: boolean;
    available: boolean;
    message: string | null;
  }>({ checked: false, available: true, message: null });
  const [bioFa, setBioFa] = useState(user?.bioFa || '');
  const [isPublicProfile, setIsPublicProfile] = useState(user?.isPublicProfile ?? true);
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setUsername(user.username || '');
    setBioFa(user.bioFa || '');
    setIsPublicProfile(user.isPublicProfile);
    setInterests(user.interests);
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      const qs = new URLSearchParams();
      if (activityFilterType !== 'all') qs.set('contentType', activityFilterType);
      if (activityQuery.trim()) qs.set('q', activityQuery.trim());

      const [followsRes, actRes] = await Promise.all([
        apiFetch<{ followedEntities: Person[]; followedTopics: Topic[] }>('/api/v1/follows'),
        apiFetch<ActivityResponse>(`/api/v1/users/activity?${qs.toString()}`),
      ]);
      setFollowedEntities(followsRes.followedEntities);
      setFollowedTopics(followsRes.followedTopics);
      setActivity(actRes);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id, activityFilterType, activityQuery]);

  if (!user) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center max-w-xl mx-auto">
        <User className="w-8 h-8 text-blue-700 dark:text-blue-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-stone-900 dark:text-slate-100 mb-2">پروفایل کاربری و فعالیت‌ها</h1>
        <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed mb-5">
          برای تنظیم نام کاربری یکتا، مدیریت ذخیره‌های خصوصی، مشاهده فهرست پسندیده‌ها و تنظیم پروفایل عمومی خود وارد شوید.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-medium"
        >
          ورود یا ثبت‌نام سریع
        </button>
      </div>
    );
  }

  const handleCheckUsername = async (candidate: string) => {
    setUsername(candidate);
    const trimmed = candidate.trim().replace(/^@+/, '');
    if (!trimmed) {
      setUsernameStatus({ checked: false, available: false, message: null });
      return;
    }
    try {
      const res = await apiFetch<{ available: boolean; valid: boolean; error: string | null }>(
        `/api/v1/users/username/check?username=${encodeURIComponent(trimmed)}`
      );
      setUsernameStatus({
        checked: true,
        available: res.available && res.valid,
        message: res.available ? 'نام کاربری آزاد و معتبر است' : res.error || 'نام کاربری در دسترس نیست',
      });
    } catch {
      // ignore
    }
  };

  const handleDiceUsername = async () => {
    try {
      const res = await apiFetch<{ username: string }>('/api/v1/users/username/dice', {
        method: 'POST',
        body: JSON.stringify({ seedText: displayName || user.email.split('@')[0] }),
      });
      setUsername(res.username);
      setUsernameStatus({ checked: true, available: true, message: 'پیشنهاد یکتا تولید شد' });
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/v1/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          username,
          bioFa,
          isPublicProfile,
          interests,
        }),
      });
      onUserUpdated(res.user);
      setSaveMessage('تغییرات پروفایل با موفقیت ذخیره شد.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaveError(null);
    setSaveMessage(null);
    if (file.size > 2 * 1024 * 1024) {
      setSaveError('حجم تصویر نباید بیشتر از ۲ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        const res = await apiFetch<{ avatarUrl: string }>('/api/v1/users/avatar', {
          method: 'POST',
          body: JSON.stringify({ dataUrl }),
        });
        onUserUpdated({ ...user, avatarUrl: res.avatarUrl });
        setSaveMessage('تصویر پروفایل به‌روزرسانی شد.');
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'آپلود تصویر ناموفق بود.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUndoNotInterested = async (scopeType: string, targetId: string) => {
    try {
      await apiFetch('/api/v1/explore/not-interested', {
        method: 'POST',
        body: JSON.stringify({ scopeType, targetId, action: 'remove' }),
      });
      void loadData();
    } catch {
      // ignore
    }
  };

  const totalWeight = Math.max(1, ...activity.interestEvolution.map((x) => x.weight));

  return (
    <div className="space-y-6">
      {/* Header Profile Identity Card */}
      <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
              {user.avatarUrl ? (
                <img
                  src={resolveAssetUrl(user.avatarUrl)}
                  alt={user.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-stone-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100">
                  {user.displayName}
                </h1>
                {user.username && (
                  <span className="text-xs font-mono-tabular text-stone-500 dark:text-slate-400" dir="ltr">
                    @{user.username}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                {user.email} · {user.isPublicProfile ? 'پروفایل عمومی فعال' : 'پروفایل عمومی غیرفعال'}
              </p>
              {user.bioFa && (
                <p className="text-sm text-stone-700 dark:text-slate-300 mt-2 leading-relaxed">{user.bioFa}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user.username && (
              <button
                type="button"
                onClick={() => onOpenPublicProfile(user.username!)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-medium hover:bg-stone-50 dark:hover:bg-slate-800"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>نمای عمومی @{user.username}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-xs hover:bg-stone-50 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'نمای روشن' : 'نمای تیره'}</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/50 text-xs text-red-700 dark:text-red-400 hover:bg-red-50/60"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg mt-5">
          {[
            ['overview', 'نمای کلی و دنبال‌شده‌ها'],
            ['activity', 'فعالیت من و ذخیره‌های خصوصی'],
            ['settings', 'تنظیمات هویت و @username'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as typeof tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                tab === key
                  ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                  : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">
                  افراد و سازمان‌های دنبال‌شده ({followedEntities.length})
                </h2>
              </div>
              {followedEntities.length === 0 ? (
                <p className="text-sm text-stone-500">هنوز فرد یا سازمانی دنبال نکرده‌اید.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {followedEntities.map((ent) => (
                    <div
                      key={ent.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-stone-100 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEntity(ent.id)}
                        className="text-right min-w-0 hover:text-blue-800"
                      >
                        <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate flex items-center gap-1.5">
                          {ent.entityType !== 'person' && <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                          <span>{ent.nameFa}</span>
                        </div>
                        <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                          {formatEntityTypeFa(ent.entityType)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await onToggleFollowEntity(ent.id);
                          void loadData();
                        }}
                        className="px-2.5 py-1 rounded-md border border-stone-200 dark:border-slate-700 text-xs text-stone-600 dark:text-slate-300 shrink-0"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">
                موضوعات دنبال‌شده ({followedTopics.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {followedTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTopic(t.id)}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs hover:border-blue-600"
                  >
                    #{t.nameFa}
                  </button>
                ))}
                {followedTopics.length === 0 && (
                  <p className="text-sm text-stone-500">هنوز موضوعی دنبال نکرده‌اید.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Interest Evolution computed strictly from follows/likes/saves */}
          <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
            <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">پویایی علایق تحلیلی شما</h2>
            <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed">
              برگرفته از فهرست دنبال‌شده‌ها، پسندیده‌ها و ذخیره‌های واقعی شما:
            </p>
            {activity.interestEvolution.length === 0 ? (
              <p className="text-xs text-stone-500">پس از دنبال کردن یا پسندیدن مطالب، وزن حوزه‌ها اینجا نمایش داده می‌شود.</p>
            ) : (
              <div className="space-y-3">
                {activity.interestEvolution.map((ev) => (
                  <div key={ev.domain}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-stone-800 dark:text-slate-200">
                        {formatDomainFa(ev.domain)}
                      </span>
                      <span className="tabular-nums text-stone-500">{ev.weight}</span>
                    </div>
                    <div className="h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                        style={{ width: `${Math.round((ev.weight / totalWeight) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setActivitySubTab('saved')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activitySubTab === 'saved'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>ذخیره‌های خصوصی ({activity.saved.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActivitySubTab('liked')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activitySubTab === 'liked'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                <span>پسندیده‌ها ({activity.liked.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActivitySubTab('not_interested')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  activitySubTab === 'not_interested'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                عدم تمایل در کاوش ({activity.notInterested.length})
              </button>
            </div>

            {activitySubTab !== 'not_interested' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={activityQuery}
                  onChange={(e) => setActivityQuery(e.target.value)}
                  placeholder="جستجو در فعالیت من..."
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  aria-label="فیلتر قالب محتوا"
                  value={activityFilterType}
                  onChange={(e) => setActivityFilterType(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="all">همه قالب‌ها</option>
                  <option value="article">مقالات</option>
                  <option value="interview">مصاحبه‌ها</option>
                  <option value="tweet">توییت‌ها</option>
                </select>
              </div>
            )}
          </div>

          {activitySubTab === 'saved' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-100 dark:bg-slate-800/80 text-xs text-stone-600 dark:text-slate-300">
                <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>فهرست مطالب ذخیره‌شده کاملاً خصوصی است و هرگز در پروفایل عمومی شما نمایش داده نمی‌شود.</span>
              </div>
              {activity.saved.length === 0 ? (
                <div className="p-8 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
                  هنوز مطلبی را ذخیره نکرده‌اید.
                </div>
              ) : (
                activity.saved.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onSelectEntity={onSelectEntity}
                    onSelectTopic={onSelectTopic}
                    onToggleFollowAuthor={async (eid) => {
                      await onToggleFollowEntity(eid);
                      void loadData();
                    }}
                    onLike={async (cid) => {
                      await onLike(cid);
                      void loadData();
                    }}
                    onSave={async (cid) => {
                      await onSave(cid);
                      void loadData();
                    }}
                    onOpenSource={onOpenSource}
                  />
                ))
              )}
            </div>
          )}

          {activitySubTab === 'liked' && (
            <div className="space-y-3">
              {activity.liked.length === 0 ? (
                <div className="p-8 text-center text-sm text-stone-500 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-xl">
                  هنوز مطلبی را نپسندیده‌اید.
                </div>
              ) : (
                activity.liked.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onSelectEntity={onSelectEntity}
                    onSelectTopic={onSelectTopic}
                    onToggleFollowAuthor={async (eid) => {
                      await onToggleFollowEntity(eid);
                      void loadData();
                    }}
                    onLike={async (cid) => {
                      await onLike(cid);
                      void loadData();
                    }}
                    onSave={async (cid) => {
                      await onSave(cid);
                      void loadData();
                    }}
                    onOpenSource={onOpenSource}
                  />
                ))
              )}
            </div>
          )}

          {activitySubTab === 'not_interested' && (
            <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <p className="text-xs text-stone-500 dark:text-slate-400">
                این موارد فقط در بخش «کاوش» پنهان می‌شوند و هیچ‌گاه از جستجو یا بخش‌های دیگر حذف نمی‌گردند. در هر زمان می‌توانید آن‌ها را بازگردانید:
              </p>
              {activity.notInterested.length === 0 ? (
                <p className="text-sm text-stone-500 py-4">هیچ موردی در فهرست عدم تمایل ثبت نشده است.</p>
              ) : (
                <div className="divide-y divide-stone-100 dark:divide-slate-800">
                  {activity.notInterested.map((neg) => (
                    <div key={neg.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-semibold text-stone-800 dark:text-slate-200">
                          {neg.scopeType === 'entity' ? 'موجودیت' : neg.scopeType === 'topic' ? 'موضوع' : 'مطلب'}:
                        </span>{' '}
                        <span className="font-mono-tabular" dir="ltr">
                          {neg.targetId}
                        </span>{' '}
                        · <span className="text-stone-400">{formatDateFa(neg.createdAt)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleUndoNotInterested(neg.scopeType, neg.targetId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-700 text-xs hover:bg-stone-50 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>بازگردانی به کاوش</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 max-w-2xl"
        >
          <div className="flex items-center gap-2 text-base font-bold text-stone-900 dark:text-slate-100">
            <Settings className="w-4 h-4 text-blue-700" />
            <span>تنظیمات هویت و پروفایل کاربری</span>
          </div>

          {/* Avatar upload */}
          <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-stone-100 dark:border-slate-800">
            <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center border border-stone-200 dark:border-slate-700">
              {user.avatarUrl ? (
                <img src={resolveAssetUrl(user.avatarUrl)} alt={user.displayName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-stone-400" />
              )}
            </div>
            <div className="space-y-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-medium hover:bg-stone-50 dark:hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>بارگذاری تصویر پروفایل</span>
              </button>
              <p className="text-[11px] text-stone-500">فرمت‌های مجاز: PNG، JPEG یا WebP (حداکثر ۲ مگابایت)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">نام نمایشی</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">نام کاربری یکتا (@username)</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(e) => void handleCheckUsername(e.target.value)}
                  placeholder="3-15 alphanumeric"
                  className="flex-1 min-w-0 px-3 py-2 text-sm font-mono-tabular rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => void handleDiceUsername()}
                  title="پیشنهاد تصادفی نام کاربری"
                  className="px-2.5 py-2 rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800 shrink-0"
                >
                  <Dices className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                </button>
              </div>
              {usernameStatus.checked && usernameStatus.message && (
                <p
                  className={`text-[11px] mt-1 ${
                    usernameStatus.available ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                  }`}
                >
                  {usernameStatus.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">معرفی کوتاه (بیوگرافی)</label>
            <textarea
              rows={2}
              value={bioFa}
              onChange={(e) => setBioFa(e.target.value)}
              placeholder="چند جمله درباره حوزه‌های پژوهشی و علایق شما..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-transparent"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isPublicProfile}
              onChange={(e) => setIsPublicProfile(e.target.checked)}
              className="rounded border-stone-300"
            />
            <span>نمایش عمومی فهرست افراد، سازمان‌ها و موضوعات دنبال‌شده در آدرس پروفایل من (ذخیره‌ها و شبکه‌های شخصی همیشه خصوصی می‌مانند)</span>
          </label>

          <div>
            <span className="block text-xs font-medium mb-2">حوزه‌های مورد علاقه</span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.slug);
                return (
                  <button
                    key={opt.slug}
                    type="button"
                    onClick={() =>
                      setInterests((prev) =>
                        prev.includes(opt.slug) ? prev.filter((x) => x !== opt.slug) : [...prev, opt.slug]
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                        : 'border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {saveError && <p className="text-xs text-red-600">{saveError}</p>}
          {saveMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>{saveMessage}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-medium"
          >
            {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات پروفایل'}
          </button>
        </form>
      )}
    </div>
  );
};

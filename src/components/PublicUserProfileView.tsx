import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, Hash, Lock, User } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { Person } from '../types/darticle';
import { resolveAssetUrl } from '../utils/assets';
import { formatDateFa, formatEntityTypeFa } from '../utils/labels';

interface PublicUserProfileViewProps {
  username: string;
  onBack: () => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
}

interface PublicProfilePayload {
  profile: {
    username: string;
    displayName: string;
    bioFa: string | null;
    avatarUrl: string | null;
    createdAt: string;
    counts: {
      people: number;
      organizations: number;
      topics: number;
    };
    followedEntities: Person[];
    followedTopics: Array<{
      id: string;
      slug: string;
      nameEn: string;
      nameFa: string;
      domain: string;
    }>;
  };
}

export const PublicUserProfileView: React.FC<PublicUserProfileViewProps> = ({
  username,
  onBack,
  onSelectEntity,
  onSelectTopic,
}) => {
  const [data, setData] = useState<PublicProfilePayload['profile'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    apiFetch<PublicProfilePayload>(`/api/v1/users/public/${encodeURIComponent(username.replace(/^@+/, ''))}`)
      .then((res) => setData(res.profile))
      .catch((err) => setError(err instanceof Error ? err.message : 'نمایش پروفایل عمومی امکان‌پذیر نیست.'))
      .finally(() => setLoading(false));
  }, [username]);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100"
      >
        <ArrowRight className="w-4 h-4" />
        <span>بازگشت به دارتیکل</span>
      </button>

      {loading ? (
        <div className="h-44 rounded-2xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 animate-pulse" />
      ) : error || !data ? (
        <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center max-w-lg mx-auto">
          <Lock className="w-7 h-7 text-stone-400 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-stone-900 dark:text-slate-100 mb-2">پروفایل در دسترس نیست</h1>
          <p className="text-sm text-stone-600 dark:text-slate-400">{error}</p>
        </div>
      ) : (
        <>
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                {data.avatarUrl ? (
                  <img
                    src={resolveAssetUrl(data.avatarUrl)}
                    alt={data.displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-7 h-7 text-stone-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-stone-900 dark:text-slate-100">{data.displayName}</h1>
                  <span className="text-xs font-mono-tabular text-stone-500" dir="ltr">
                    @{data.username}
                  </span>
                </div>
                {data.bioFa && (
                  <p className="text-sm text-stone-600 dark:text-slate-400 mt-2 leading-relaxed">{data.bioFa}</p>
                )}
                <div className="text-xs text-stone-500 dark:text-slate-400 mt-3 flex flex-wrap gap-3">
                  <span>عضویت از {formatDateFa(data.createdAt)}</span>
                  <span>·</span>
                  <span>
                    <strong className="tabular-nums text-stone-900 dark:text-slate-200">{data.counts.people}</strong> متفکر
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="tabular-nums text-stone-900 dark:text-slate-200">{data.counts.organizations}</strong> سازمان
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="tabular-nums text-stone-900 dark:text-slate-200">{data.counts.topics}</strong> موضوع
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">افراد و سازمان‌های دنبال‌شده</h2>
              {data.followedEntities.length === 0 ? (
                <p className="text-sm text-stone-500">موردی ثبت نشده است.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.followedEntities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => onSelectEntity(ent.id)}
                      className="text-right p-3.5 rounded-xl border border-stone-100 dark:border-slate-800 hover:border-blue-600 transition-colors"
                    >
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 flex items-center gap-1.5">
                        {ent.entityType !== 'person' && <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                        <span className="truncate">{ent.nameFa}</span>
                      </div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 truncate">
                        {formatEntityTypeFa(ent.entityType)} · {ent.titleFa}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 h-fit">
              <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">موضوعات دنبال‌شده</h2>
              <div className="flex flex-wrap gap-2">
                {data.followedTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTopic(t.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs hover:border-blue-600"
                  >
                    <Hash className="w-3 h-3 text-blue-700" />
                    <span>{t.nameFa}</span>
                  </button>
                ))}
                {data.followedTopics.length === 0 && <p className="text-sm text-stone-500">موضوعی ثبت نشده است.</p>}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};

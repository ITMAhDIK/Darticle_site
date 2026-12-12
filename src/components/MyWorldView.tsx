import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Building2, Hash, Lock, Network, Plus, Trash2, User } from 'lucide-react';
import { apiFetch } from '../api/client';
import type {
  CustomTaxonomyItem,
  Person,
  PersonalNetworkRecord,
  Topic,
  UserProfile,
  UserUniverseList,
} from '../types/darticle';
import { formatDomainFa, formatEntityTypeFa } from '../utils/labels';

interface MyWorldViewProps {
  user: UserProfile | null;
  onOpenAuth: () => void;
  onOpenAddEntity: () => void;
  onSelectEntity: (entityId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenPrivateNetwork: (networkId: string) => void;
  onToggleFollowEntity: (entityId: string) => Promise<void>;
  onToggleFollowTopic: (topicId: string) => Promise<void>;
}

export const MyWorldView: React.FC<MyWorldViewProps> = ({
  user,
  onOpenAuth,
  onOpenAddEntity,
  onSelectEntity,
  onSelectTopic,
  onOpenPrivateNetwork,
  onToggleFollowEntity,
  onToggleFollowTopic,
}) => {
  const [followedEntities, setFollowedEntities] = useState<Person[]>([]);
  const [followedTopics, setFollowedTopics] = useState<Topic[]>([]);
  const [customTaxonomies, setCustomTaxonomies] = useState<CustomTaxonomyItem[]>([]);
  const [lists, setLists] = useState<UserUniverseList[]>([]);
  const [personalNetworks, setPersonalNetworks] = useState<PersonalNetworkRecord[]>([]);
  const [maxNetworks, setMaxNetworks] = useState(10);
  const [allEntitiesMap, setAllEntitiesMap] = useState<Map<string, Person>>(new Map());
  const [newNetworkName, setNewNetworkName] = useState('');
  const [newTaxNameFa, setNewTaxNameFa] = useState('');
  const [newTaxKind, setNewTaxKind] = useState<'domain' | 'topic'>('domain');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMyWorld = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [followsRes, uniRes, netRes, entRes] = await Promise.all([
        apiFetch<{
          followedEntities: Person[];
          followedTopics: Topic[];
          customTaxonomies: CustomTaxonomyItem[];
        }>('/api/v1/follows'),
        apiFetch<{ lists: UserUniverseList[] }>('/api/v1/universes'),
        apiFetch<{ networks: PersonalNetworkRecord[]; maxAllowed: number }>('/api/v1/networks/personal'),
        apiFetch<{ items: Person[] }>('/api/v1/entities?limit=250'),
      ]);
      setFollowedEntities(followsRes.followedEntities);
      setFollowedTopics(followsRes.followedTopics);
      setCustomTaxonomies(followsRes.customTaxonomies);
      setLists(uniRes.lists);
      setPersonalNetworks(netRes.networks);
      setMaxNetworks(netRes.maxAllowed || 10);
      setAllEntitiesMap(new Map(entRes.items.map((p) => [p.id, p])));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMyWorld();
  }, [user?.id]);

  const handleReorder = async (listId: string, personId: string, targetIndex: number) => {
    try {
      await apiFetch(`/api/v1/universes/${encodeURIComponent(listId)}/reorder`, {
        method: 'POST',
        body: JSON.stringify({ personId, targetIndex }),
      });
      void loadMyWorld();
    } catch {
      // ignore
    }
  };

  const handleCreatePrivateNetwork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNetworkName.trim()) return;
    setErrorMsg(null);
    try {
      await apiFetch('/api/v1/networks/personal', {
        method: 'POST',
        body: JSON.stringify({ name: newNetworkName.trim() }),
      });
      setNewNetworkName('');
      void loadMyWorld();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ساخت شبکه شخصی ناموفق بود.');
    }
  };

  const handleDeletePrivateNetwork = async (netId: string) => {
    try {
      await apiFetch(`/api/v1/networks/personal/${encodeURIComponent(netId)}`, { method: 'DELETE' });
      void loadMyWorld();
    } catch {
      // ignore
    }
  };

  const handleCreateCustomTax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaxNameFa.trim()) return;
    try {
      await apiFetch('/api/v1/taxonomies/custom', {
        method: 'POST',
        body: JSON.stringify({ kind: newTaxKind, nameFa: newTaxNameFa.trim(), nameEn: newTaxNameFa.trim() }),
      });
      setNewTaxNameFa('');
      void loadMyWorld();
    } catch {
      // ignore
    }
  };

  if (!user) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center max-w-xl mx-auto">
        <h2 className="text-xl font-bold text-stone-900 dark:text-slate-100 mb-2">جهان شخصی شما در دارتیکل</h2>
        <p className="text-sm text-stone-600 dark:text-slate-400 mb-6">
          برای مدیریت افراد و سازمان‌های دنبال‌شده، موضوعات، دسته‌بندی‌های اختصاصی و شبکه‌های دانش خصوصی وارد شوید.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-medium"
        >
          ورود یا ساخت حساب
        </button>
      </div>
    );
  }

  const followedPeople = followedEntities.filter((e) => e.entityType === 'person');
  const followedOrgs = followedEntities.filter((e) => e.entityType !== 'person');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs text-stone-500 dark:text-slate-400 mb-1">
            مدیریت فهرست دنبال‌شده‌ها، اولویت‌های حوزه‌ای و شبکه‌های دانش کاملاً خصوصی
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-50">جهان من</h1>
        </div>
        <button
          type="button"
          onClick={onOpenAddEntity}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-medium shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن فرد یا سازمان جدید</span>
        </button>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Followed People */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
                <User className="w-4 h-4 text-blue-800 dark:text-blue-400" />
                <span>افراد دنبال‌شده ({followedPeople.length})</span>
              </h2>
            </div>
            {followedPeople.length === 0 ? (
              <p className="text-xs text-stone-500">هنوز فردی را دنبال نکرده‌اید.</p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-slate-800">
                {followedPeople.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectEntity(p.id)}
                      className="text-right min-w-0 hover:text-blue-800"
                    >
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                        {p.nameFa}
                      </div>
                      <div className="text-xs text-stone-500 truncate">{p.titleFa}</div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onToggleFollowEntity(p.id);
                        void loadMyWorld();
                      }}
                      className="text-xs text-stone-500 hover:text-rose-700 px-2.5 py-1 rounded-md border border-stone-200 dark:border-slate-700 shrink-0"
                    >
                      لغو دنبال
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Followed Organizations */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
              <span>شرکت‌ها، آزمایشگاه‌ها و صندوق‌ها ({followedOrgs.length})</span>
            </h2>
            {followedOrgs.length === 0 ? (
              <p className="text-xs text-stone-500">هنوز شرکت یا آزمایشگاهی را دنبال نکرده‌اید.</p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-slate-800">
                {followedOrgs.map((org) => (
                  <div key={org.id} className="py-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectEntity(org.id)}
                      className="text-right min-w-0 hover:text-blue-800"
                    >
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                        {org.nameFa}
                      </div>
                      <div className="text-xs text-stone-500 truncate">
                        {formatEntityTypeFa(org.entityType)} · {org.titleFa}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onToggleFollowEntity(org.id);
                        void loadMyWorld();
                      }}
                      className="text-xs text-stone-500 hover:text-rose-700 px-2.5 py-1 rounded-md border border-stone-200 dark:border-slate-700 shrink-0"
                    >
                      لغو دنبال
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Followed Topics + Custom User-Only Taxonomies */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <Hash className="w-4 h-4 text-stone-500" />
              <span>موضوعات دنبال‌شده ({followedTopics.length})</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {followedTopics.map((t) => (
                <div
                  key={t.id}
                  className="inline-flex items-center gap-1.5 border border-stone-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTopic(t.id)}
                    className="font-medium text-stone-800 dark:text-slate-200 hover:text-blue-800"
                  >
                    {t.nameFa}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onToggleFollowTopic(t.id);
                      void loadMyWorld();
                    }}
                    aria-label={`لغو دنبال ${t.nameFa}`}
                    className="text-stone-400 hover:text-rose-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-stone-100 dark:border-slate-800 pt-4 space-y-3">
              <h3 className="text-xs font-bold text-stone-700 dark:text-slate-300">
                حوزه‌ها و موضوعات اختصاصی شما (بدون ورود به تاکسونومی عمومی)
              </h3>
              <form onSubmit={handleCreateCustomTax} className="flex gap-2">
                <select
                  value={newTaxKind}
                  onChange={(e) => setNewTaxKind(e.target.value as 'domain' | 'topic')}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="domain">حوزه شخصی</option>
                  <option value="topic">موضوع شخصی</option>
                </select>
                <input
                  type="text"
                  value={newTaxNameFa}
                  onChange={(e) => setNewTaxNameFa(e.target.value)}
                  placeholder="نام دسته اختصاصی..."
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800"
                >
                  افزودن
                </button>
              </form>
              {customTaxonomies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customTaxonomies.map((ct) => (
                    <div
                      key={ct.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-50 dark:bg-slate-800 text-xs text-stone-700 dark:text-slate-300"
                    >
                      <span>{ct.kind === 'domain' ? 'حوزه:' : 'موضوع:'}</span>
                      <span>{ct.nameFa}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/taxonomies/custom/${ct.id}`, { method: 'DELETE' });
                          void loadMyWorld();
                        }}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Private Personal Networks Manager (Strictly Private, Max 10) */}
          <section className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
                <Network className="w-4 h-4 text-blue-800 dark:text-blue-400" />
                <span>شبکه‌های دانش خصوصی من</span>
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-mono-tabular text-stone-500 dark:text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {personalNetworks.length} / {maxNetworks} خصوصی
                </span>
              </span>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreatePrivateNetwork} className="flex gap-2">
              <input
                type="text"
                value={newNetworkName}
                onChange={(e) => setNewNetworkName(e.target.value)}
                placeholder="نام شبکه خصوصی جدید (مثلاً نقشه پژوهشگران AI)..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="submit"
                disabled={personalNetworks.length >= maxNetworks}
                className="px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-800 hover:bg-blue-900 text-white disabled:opacity-40 whitespace-nowrap"
              >
                ایجاد شبکه
              </button>
            </form>

            {personalNetworks.length === 0 ? (
              <p className="text-xs text-stone-500">
                هنوز شبکه خصوصی ایجاد نکرده‌اید. می‌توانید تا {maxNetworks} شبکه کاملاً خصوصی بسازید.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-slate-800">
                {personalNetworks.map((net) => (
                  <div key={net.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenPrivateNetwork(net.id)}
                      className="text-right min-w-0 hover:text-blue-800"
                    >
                      <div className="text-sm font-semibold text-stone-900 dark:text-slate-100 truncate">
                        {net.name}
                      </div>
                      <div className="text-xs text-stone-500 tabular-nums">
                        فقط خصوصی · {net.addedNodes.length} گره شخصی · {net.addedEdges.length} پیوند شخصی
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenPrivateNetwork(net.id)}
                        className="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800"
                      >
                        باز کردن
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePrivateNetwork(net.id)}
                        aria-label={`حذف ${net.name}`}
                        className="p-1.5 text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Domain Priority Ordering */}
      {lists.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
            رتبه‌بندی اولویت شخصی در خانه به تفکیک حوزه
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {lists.map((list) => (
              <div
                key={list.id}
                className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-stone-900 dark:text-slate-100">{list.name}</h3>
                  <span className="text-xs text-stone-500">{formatDomainFa(list.domain)}</span>
                </div>
                <div className="space-y-2">
                  {list.items.map((item, idx) => {
                    const p = allEntitiesMap.get(item.personId);
                    return (
                      <div
                        key={item.personId}
                        className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-stone-100 dark:border-slate-800 last:border-0"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectEntity(item.personId)}
                          className="truncate text-right font-medium hover:text-blue-800"
                        >
                          <span className="font-mono-tabular text-stone-400 ml-1.5">{idx + 1}.</span>
                          {p?.nameFa || item.personId}
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleReorder(list.id, item.personId, idx - 1)}
                            aria-label="انتقال به بالا"
                            className="p-1 text-stone-400 hover:text-stone-900 disabled:opacity-25"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === list.items.length - 1}
                            onClick={() => void handleReorder(list.id, item.personId, idx + 1)}
                            aria-label="انتقال به پایین"
                            className="p-1 text-stone-400 hover:text-stone-900 disabled:opacity-25"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

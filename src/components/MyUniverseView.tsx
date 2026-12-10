import { useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { DomainSlug, Person, UserUniverseList } from '../types/darticle';

const DOMAIN_LABELS: Record<string, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
  general: 'عمومی',
};

interface MyUniverseViewProps {
  lists: UserUniverseList[];
  allPeople: Person[];
  isAuthed: boolean;
  onRequireAuth: () => void;
  onSelectPerson: (personId: string) => void;
  onCreateList: (name: string, domain: DomainSlug | 'general') => Promise<void>;
  onDeleteList: (listId: string) => Promise<void>;
  onReorderItem: (listId: string, personId: string, targetIndex: number) => Promise<void>;
  onUpdateListItems: (
    listId: string,
    items: Array<{ personId: string; rankOrder: number; personalTags: string[] }>,
    opts?: { name?: string; isPublic?: boolean }
  ) => Promise<void>;
}

export function MyUniverseView({
  lists,
  allPeople,
  isAuthed,
  onRequireAuth,
  onSelectPerson,
  onCreateList,
  onDeleteList,
  onReorderItem,
  onUpdateListItems,
}: MyUniverseViewProps) {
  const [selectedListId, setSelectedListId] = useState<string>(lists[0]?.id ?? '');
  const [newListName, setNewListName] = useState('');
  const [newListDomain, setNewListDomain] = useState<DomainSlug | 'general'>('ai');
  const [addPersonId, setAddPersonId] = useState('');
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});
  const [draggedPersonId, setDraggedPersonId] = useState<string | null>(null);

  if (!isAuthed) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-2xl p-10 text-center space-y-4">
        <h1 className="text-xl font-bold">جهان شخصی شما (My Universe)</h1>
        <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] max-w-lg mx-auto">
          برای ساخت فهرست‌های اختصاصی، رتبه‌بندی مستقل متفکران در هر حوزه (مثلاً رتبه اول در استارتاپ‌ها و رتبه سوم در هوش مصنوعی) و افزودن برچسب‌های خصوصی، وارد شوید.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
        >
          ورود یا شروع سریع مهمان
        </button>
      </div>
    );
  }

  const activeList = lists.find((l) => l.id === selectedListId) ?? lists[0] ?? null;
  const peopleMap = new Map(allPeople.map((p) => [p.id, p]));

  async function handleCreateList(e: React.FormEvent) {
    e.preventDefault();
    if (!newListName.trim()) return;
    await onCreateList(newListName.trim(), newListDomain);
    setNewListName('');
  }

  async function handleAddPerson() {
    if (!activeList || !addPersonId) return;
    if (activeList.items.some((i) => i.personId === addPersonId)) return;
    const next = [
      ...activeList.items,
      { personId: addPersonId, rankOrder: activeList.items.length + 1, personalTags: [] },
    ];
    await onUpdateListItems(activeList.id, next);
    setAddPersonId('');
  }

  async function handleRemovePerson(personId: string) {
    if (!activeList) return;
    const next = activeList.items
      .filter((i) => i.personId !== personId)
      .map((i, idx) => ({ ...i, rankOrder: idx + 1 }));
    await onUpdateListItems(activeList.id, next);
  }

  async function handleAddPersonalTag(personId: string) {
    if (!activeList) return;
    const tag = (tagDrafts[personId] || '').trim();
    if (!tag) return;
    const next = activeList.items.map((item) =>
      item.personId === personId
        ? { ...item, personalTags: Array.from(new Set([...item.personalTags, tag])) }
        : item
    );
    await onUpdateListItems(activeList.id, next);
    setTagDrafts((prev) => ({ ...prev, [personId]: '' }));
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">جهان من (رتبه‌بندی شخصی در هر حوزه)</h1>
        <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
          ترتیب متفکران در هر فهرست مستقل از فهرست‌های دیگر است و فقط اولویت خوراک «برای شما» را در همان حوزه تنظیم می‌کند.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar: Lists & Create List */}
        <aside className="lg:col-span-4 min-w-0 space-y-4">
          <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4 space-y-2">
            <h2 className="text-xs font-bold text-[#57534E] dark:text-[#9CA3AF] mb-2">فهرست‌های شما</h2>
            {lists.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedListId(l.id)}
                  className={`flex-1 min-w-0 text-right px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeList?.id === l.id
                      ? 'bg-blue-700 text-white'
                      : 'hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937] text-[#18181B] dark:text-[#F3F4F6]'
                  }`}
                >
                  <div className="truncate">{l.name}</div>
                  <div className="text-[11px] opacity-80 mt-0.5 tabular-nums">
                    {DOMAIN_LABELS[l.domain] ?? l.domain} · {l.items.length} متفکر
                  </div>
                </button>
                {lists.length > 1 && (
                  <button
                    type="button"
                    aria-label={`حذف فهرست ${l.name}`}
                    onClick={() => onDeleteList(l.id)}
                    className="p-2 text-[#78716C] hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateList}
            className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4 space-y-3"
          >
            <h3 className="text-xs font-bold">ساخت فهرست جدید</h3>
            <div>
              <label htmlFor="new-uni-name" className="sr-only">نام فهرست جدید</label>
              <input
                id="new-uni-name"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="مثلاً: سرمایه‌گذاران کلان منتخب"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label htmlFor="new-uni-domain" className="sr-only">حوزه فهرست</label>
              <select
                id="new-uni-domain"
                value={newListDomain}
                onChange={(e) => setNewListDomain(e.target.value as DomainSlug | 'general')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <option value="ai">هوش مصنوعی</option>
                <option value="finance">بازارهای مالی</option>
                <option value="startups">استارتاپ‌ها</option>
                <option value="technology">فناوری</option>
                <option value="general">عمومی</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-blue-700 text-white hover:opacity-90"
            >
              ایجاد فهرست
            </button>
          </form>
        </aside>

        {/* Active List Ordering Canvas */}
        <section className="lg:col-span-8 min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4 sm:p-5 md:p-6 space-y-5">
          {!activeList ? (
            <p className="text-sm text-[#57534E]">فهرستی انتخاب نشده است.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[#18181B] dark:text-[#F3F4F6] break-words">
                    {activeList.name}
                  </h2>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                    حوزه رتبه‌بندی: {DOMAIN_LABELS[activeList.domain] ?? activeList.domain} · امکان کشیدن و رها کردن (Drag & Drop) یا جابجایی با دکمه
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
                  <label htmlFor="add-kol-select" className="sr-only">انتخاب متفکر برای افزودن</label>
                  <select
                    id="add-kol-select"
                    value={addPersonId}
                    onChange={(e) => setAddPersonId(e.target.value)}
                    className="flex-1 min-w-0 max-w-full sm:max-w-[220px] px-3 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                  >
                    <option value="">افزودن متفکر به فهرست...</option>
                    {allPeople
                      .filter((p) => !activeList.items.some((i) => i.personId === p.id))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameFa} ({p.name})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddPerson}
                    disabled={!addPersonId}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white disabled:opacity-40 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن</span>
                  </button>
                </div>
              </div>

              {activeList.items.length === 0 ? (
                <p className="text-xs text-[#57534E] py-6 text-center">
                  این فهرست هنوز خالی است. از منوی بالا متفکر اضافه کنید.
                </p>
              ) : (
                <ul className="space-y-3">
                  {activeList.items.map((entry, idx) => {
                    const person = peopleMap.get(entry.personId);
                    if (!person) return null;
                    return (
                      <li
                        key={entry.personId}
                        draggable
                        onDragStart={() => setDraggedPersonId(entry.personId)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggedPersonId && draggedPersonId !== entry.personId) {
                            onReorderItem(activeList.id, draggedPersonId, idx);
                          }
                          setDraggedPersonId(null);
                        }}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E5E0D8] dark:border-[#1F2937] bg-[#F9F7F3]/60 dark:bg-[#0B0F17]/60"
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <GripVertical className="w-4 h-4 text-[#78716C] cursor-grab shrink-0 mt-1 sm:mt-0" />
                          <span className="font-mono-tabular text-sm font-bold text-blue-700 dark:text-blue-400 w-6 shrink-0">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectPerson(person.id)}
                              className="text-sm font-bold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700"
                            >
                              {person.nameFa}
                              <span className="text-xs font-normal text-[#57534E] dark:text-[#9CA3AF] mr-1.5">
                                ({person.name})
                              </span>
                            </button>
                            <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                              {person.titleFa}
                              {entry.personalTags.length > 0 && (
                                <span className="mr-2 text-blue-700 dark:text-blue-400">
                                  · برچسب خصوصی: {entry.personalTags.join('، ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            aria-label={`برچسب خصوصی برای ${person.nameFa}`}
                            value={tagDrafts[person.id] || ''}
                            onChange={(e) => setTagDrafts((p) => ({ ...p, [person.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddPersonalTag(person.id);
                              }
                            }}
                            placeholder="+ برچسب خصوصی"
                            className="w-28 px-2 py-1 text-[11px] rounded border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827]"
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label={`ارتقای رتبه ${person.nameFa}`}
                            onClick={() => onReorderItem(activeList.id, person.id, idx - 1)}
                            className="p-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] disabled:opacity-30 hover:bg-white dark:hover:bg-[#1F2937]"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeList.items.length - 1}
                            aria-label={`کاهش رتبه ${person.nameFa}`}
                            onClick={() => onReorderItem(activeList.id, person.id, idx + 1)}
                            className="p-1.5 rounded border border-[#E5E0D8] dark:border-[#374151] disabled:opacity-30 hover:bg-white dark:hover:bg-[#1F2937]"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`حذف ${person.nameFa} از فهرست`}
                            onClick={() => handleRemovePerson(person.id)}
                            className="p-1.5 rounded border border-transparent hover:border-rose-200 text-[#78716C] hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

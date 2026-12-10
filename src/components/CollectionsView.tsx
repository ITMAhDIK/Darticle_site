import { useState } from 'react';
import { Copy, Eye, EyeOff, Plus, UserCheck } from 'lucide-react';
import type { CollectionItem, Person } from '../types/darticle';

interface CollectionsViewProps {
  collections: CollectionItem[];
  allPeople: Person[];
  isAuthed: boolean;
  onRequireAuth: () => void;
  onSelectPerson: (personId: string) => void;
  onCreateCollection: (payload: {
    name: string;
    description: string;
    isPublic: boolean;
    personIds: string[];
    tags: string[];
  }) => Promise<void>;
  onFollowCollection: (collectionId: string) => Promise<void>;
  onCloneCollection: (collectionId: string) => Promise<void>;
}

export function CollectionsView({
  collections,
  allPeople,
  isAuthed,
  onRequireAuth,
  onSelectPerson,
  onCreateCollection,
  onFollowCollection,
  onCloneCollection,
}: CollectionsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [selectedPeople, setSelectedPeople] = useState<string[]>(['sam-altman', 'howard-marks']);
  const [notice, setNotice] = useState<string | null>(null);

  const peopleMap = new Map(allPeople.map((p) => [p.id, p]));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthed) {
      onRequireAuth();
      return;
    }
    if (!name.trim()) return;
    await onCreateCollection({
      name: name.trim(),
      description: description.trim(),
      isPublic,
      personIds: selectedPeople,
      tags: ['سفارشی'],
    });
    setName('');
    setDescription('');
    setShowForm(false);
    setNotice('مجموعه جدید با موفقیت ساخته شد.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
            مجموعه‌ها (Collections)
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
            مجموعه‌های عمومی یا خصوصی بسازید؛ «دنبال کردن» تغییرات مالک اصلی را همگام می‌کند و «کلون» یک کپی مستقل و قابل ویرایش می‌سازد.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (isAuthed ? setShowForm((v) => !v) : onRequireAuth())}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>ساخت مجموعه جدید</span>
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline">بستن</button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="col-name" className="block text-xs font-medium mb-1">نام مجموعه</label>
              <input
                id="col-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثلاً: تحلیلگران زنجیره تامین سیلیکون"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
            </div>
            <div>
              <label htmlFor="col-vis" className="block text-xs font-medium mb-1">سطح دسترسی</label>
              <select
                id="col-vis"
                value={isPublic ? 'public' : 'private'}
                onChange={(e) => setIsPublic(e.target.value === 'public')}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <option value="public">عمومی (قابل دنبال‌کردن و کلون)</option>
                <option value="private">خصوصی (فقط برای شما)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="col-desc" className="block text-xs font-medium mb-1">توضیحات</label>
            <input
              id="col-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="هدف و دامنه این مجموعه..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <div>
            <div className="text-xs font-medium mb-1.5">انتخاب متفکران اولیه</div>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {allPeople.slice(0, 20).map((p) => {
                const active = selectedPeople.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setSelectedPeople((prev) =>
                        active ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                      )
                    }
                    className={`px-2.5 py-1 text-xs rounded-md border ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'border-[#E5E0D8] dark:border-[#374151]'
                    }`}
                  >
                    {p.nameFa}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-blue-700 text-white">
            ثبت مجموعه
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {collections.map((col) => (
          <article
            key={col.id}
            className="min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="h-40 bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <img
                  src={col.coverImage}
                  alt={col.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                  <span>{col.ownerName}</span>
                  <span className="inline-flex items-center gap-1">
                    {col.isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{col.isPublic ? 'عمومی' : 'خصوصی'}</span>
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#18181B] dark:text-[#F3F4F6]">{col.name}</h2>
                <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">{col.description}</p>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs pt-1">
                  {col.personIds.slice(0, 5).map((pid, idx) => {
                    const p = peopleMap.get(pid);
                    return (
                      <span key={pid} className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectPerson(pid)}
                          className="text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          {p?.nameFa ?? pid}
                        </button>
                        {idx < Math.min(col.personIds.length, 5) - 1 && <span aria-hidden="true">·</span>}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5E0D8] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#57534E] dark:text-[#9CA3AF] tabular-nums">
                {col.followerCount} دنبال‌کننده
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => (isAuthed ? onFollowCollection(col.id) : onRequireAuth())}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    col.isFollowed
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                      : 'border-[#E5E0D8] dark:border-[#374151]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{col.isFollowed ? 'دنبال‌شده' : 'دنبال کردن'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!isAuthed) {
                      onRequireAuth();
                      return;
                    }
                    await onCloneCollection(col.id);
                    setNotice(`یک کپی مستقل از «${col.name}» در مجموعه‌های شخصی شما ایجاد شد.`);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181B] dark:bg-blue-700 text-white text-xs font-medium"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>کلون مستقل</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

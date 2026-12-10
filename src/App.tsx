import { useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  Compass,
  GitCompare,
  Layers,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { apiFetch, setMemoryUserToken } from './api/client';
import type {
  CollectionItem,
  ContentItem,
  DomainSlug,
  Person,
  Topic,
  UserUniverseList,
} from './types/darticle';
import { ExploreView } from './components/ExploreView';
import { PeopleDirectoryView } from './components/PeopleDirectoryView';
import { PersonProfileView } from './components/PersonProfileView';
import { MyUniverseView } from './components/MyUniverseView';
import { NetworkView } from './components/NetworkView';
import { TopicsView } from './components/TopicsView';
import { RankingsCompareView } from './components/RankingsCompareView';
import { CollectionsView } from './components/CollectionsView';
import { BriefingsAlertsView } from './components/BriefingsAlertsView';
import { MyActivityView } from './components/MyActivityView';
import { AdminPanelView } from './components/AdminPanelView';
import { SearchModal } from './components/SearchModal';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';

type AppView =
  | 'explore'
  | 'people'
  | 'person_profile'
  | 'universe'
  | 'network'
  | 'topics'
  | 'collections'
  | 'rankings'
  | 'briefings'
  | 'activity'
  | 'admin';

interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  interests: string[];
  onboardingCompleted: boolean;
}

export default function App() {
  const [view, setView] = useState<AppView>('explore');
  const [profileReturnView, setProfileReturnView] = useState<AppView>('people');
  const [selectedPersonId, setSelectedPersonId] = useState<string>('warren-buffett');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>('ai-agents');
  const [compareIds, setCompareIds] = useState<string[]>(['warren-buffett', 'howard-marks']);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<CurrentUser | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Core data states
  const [feedItems, setFeedItems] = useState<ContentItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedTab, setFeedTab] = useState<'for_you' | 'latest' | 'most_liked'>('for_you');
  const [domainFilter, setDomainFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');

  const [people, setPeople] = useState<Person[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [universes, setUniverses] = useState<UserUniverseList[]>([]);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('darticle_theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }

  async function loadUserAndPersonalState() {
    const me = await apiFetch<{ user: CurrentUser | null }>('/api/v1/auth/me');
    setUser(me.user);
    if (me.user) {
      const uni = await apiFetch<{ lists: UserUniverseList[] }>('/api/v1/universes');
      setUniverses(uni.lists);
    } else {
      setUniverses([]);
    }
  }

  async function loadDirectoryAndMeta() {
    const [pRes, tRes, cRes] = await Promise.all([
      apiFetch<{ items: Person[] }>('/api/v1/people?limit=150'),
      apiFetch<{ items: Topic[] }>('/api/v1/topics'),
      apiFetch<{ items: CollectionItem[] }>('/api/v1/collections'),
    ]);
    setPeople(pRes.items);
    setTopics(tRes.items);
    setCollections(cRes.items);
  }

  async function loadExploreFeed() {
    setFeedLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('tab', feedTab);
      if (domainFilter !== 'all') params.set('domain', domainFilter);
      if (typeFilter !== 'all') params.set('contentType', typeFilter);
      if (dateFilter !== 'all') params.set('dateRange', dateFilter);
      if (topicFilter !== 'all') params.set('topicId', topicFilter);
      const res = await apiFetch<{ items: ContentItem[] }>(`/api/v1/content?${params.toString()}`);
      setFeedItems(res.items);
    } finally {
      setFeedLoading(false);
    }
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view') as AppView | null;
    if (viewParam) setView(viewParam);

    loadUserAndPersonalState();
    loadDirectoryAndMeta();
  }, []);

  useEffect(() => {
    loadExploreFeed();
  }, [feedTab, domainFilter, typeFilter, dateFilter, topicFilter, user?.id]);

  // Keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  async function ensureAuthedAction(fn: () => Promise<void>) {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    await fn();
  }

  async function handleToggleLike(contentId: string) {
    await ensureAuthedAction(async () => {
      const res = await apiFetch<{ liked: boolean; likeCount: number }>(`/api/v1/content/${contentId}/like`, {
        method: 'POST',
      });
      setFeedItems((prev) =>
        prev.map((item) =>
          item.id === contentId ? { ...item, userLiked: res.liked, likeCount: res.likeCount } : item
        )
      );
    });
  }

  async function handleToggleSave(contentId: string) {
    await ensureAuthedAction(async () => {
      const res = await apiFetch<{ saved: boolean }>(`/api/v1/content/${contentId}/save`, {
        method: 'POST',
      });
      setFeedItems((prev) =>
        prev.map((item) => (item.id === contentId ? { ...item, userSaved: res.saved } : item))
      );
    });
  }

  async function handleFeedback(contentId: string, feedbackType: 'not_interested' | 'hidden') {
    await ensureAuthedAction(async () => {
      await apiFetch(`/api/v1/content/${contentId}/feedback`, {
        method: 'POST',
        body: JSON.stringify({ feedbackType }),
      });
      await loadExploreFeed();
    });
  }

  async function handleHidePerson(personId: string) {
    await ensureAuthedAction(async () => {
      await apiFetch(`/api/v1/content/hidden/person/${personId}`, {
        method: 'POST',
        body: JSON.stringify({ hidden: true }),
      });
      await loadExploreFeed();
    });
  }

  function handleOpenOriginal(contentId: string) {
    if (user) {
      apiFetch(`/api/v1/content/${contentId}/view`, { method: 'POST' }).catch(() => {});
    }
  }

  function openPerson(personId: string, returnTo?: AppView) {
    setProfileReturnView(returnTo ?? (view === 'person_profile' ? profileReturnView : view === 'network' ? 'network' : 'people'));
    setSelectedPersonId(personId);
    setView('person_profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTopic(topicId: string) {
    setSelectedTopicId(topicId);
    setView('topics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen min-w-0 flex flex-col bg-[#F9F7F3] dark:bg-[#0B0F17] text-[#18181B] dark:text-[#F3F4F6]">
      {/* Strict 3-Zone Top Navigation Contract */}
      <header className="sticky top-0 z-40 bg-[#F9F7F3]/95 dark:bg-[#0B0F17]/95 backdrop-blur-sm border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('explore')}
            className="text-xl font-bold tracking-tight text-[#18181B] dark:text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            دارتیکل
          </button>

          {/* Zone 2: 5 concise single-line primary navigation links */}
          <nav aria-label="ناوبری اصلی" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'explore', label: 'کاوش' },
              { id: 'people', label: 'متفکران' },
              { id: 'universe', label: 'جهان من' },
              { id: 'network', label: 'شبکه دانش' },
              { id: 'topics', label: 'موضوعات' },
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setView(nav.id as AppView)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  view === nav.id
                    ? 'border-blue-700 dark:border-blue-400 text-[#18181B] dark:text-[#F3F4F6]'
                    : 'border-transparent text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="min-w-0 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/v1/auth/logout', { method: 'POST' });
                  setMemoryUserToken(null);
                  setUser(null);
                  setUniverses([]);
                }}
                className="px-3 sm:px-4 py-1.5 text-xs font-medium rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] whitespace-nowrap max-w-[165px] sm:max-w-none truncate block"
              >
                {user.displayName} · خروج
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                ورود / شروع
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Secondary Workspace Utility Ribbon */}
      <div className="border-b border-[#E5E0D8]/80 dark:border-[#1F2937] bg-[#F1EDE5]/60 dark:bg-[#111827]/70">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs min-w-0 flex-1 overflow-x-auto pb-0.5">
            {/* Mobile primary links */}
            <div className="flex md:hidden items-center gap-3">
              {[
                { id: 'explore', label: 'کاوش' },
                { id: 'people', label: 'متفکران' },
                { id: 'universe', label: 'جهان من' },
                { id: 'network', label: 'شبکه' },
                { id: 'topics', label: 'موضوعات' },
              ].map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setView(nav.id as AppView)}
                  className={`whitespace-nowrap shrink-0 ${
                    view === nav.id ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF]'
                  }`}
                >
                  {nav.label}
                </button>
              ))}
              <span aria-hidden="true" className="text-[#D6CEBE] dark:text-[#374151]">|</span>
            </div>

            <button
              type="button"
              onClick={() => setView('collections')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view === 'collections' ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>مجموعه‌ها</span>
            </button>

            <button
              type="button"
              onClick={() => setView('rankings')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view === 'rankings' ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>ثروت و مقایسه</span>
            </button>

            <button
              type="button"
              onClick={() => setView('briefings')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view === 'briefings' ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>گزارش و هشدارها</span>
            </button>

            <button
              type="button"
              onClick={() => setView('activity')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view === 'activity' ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>فعالیت من</span>
            </button>

            <button
              type="button"
              onClick={() => setView('admin')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view === 'admin' ? 'font-bold text-blue-700 dark:text-blue-400' : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>پنل مدیریت</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="باز کردن جستجوی یکپارچه"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#0B0F17] text-xs text-[#57534E] dark:text-[#D1D5DB] whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>جستجو</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
              className="p-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#0B0F17] text-[#57534E] dark:text-[#D1D5DB]"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 md:px-6 py-6 md:py-8">
        {view === 'explore' && (
          <ExploreView
            items={feedItems}
            loading={feedLoading}
            tab={feedTab}
            domainFilter={domainFilter}
            typeFilter={typeFilter}
            dateFilter={dateFilter}
            topicFilter={topicFilter}
            topics={topics}
            newKols={people.slice(0, 6)}
            collections={collections}
            onChangeTab={setFeedTab}
            onChangeDomain={setDomainFilter}
            onChangeType={setTypeFilter}
            onChangeDate={setDateFilter}
            onChangeTopic={setTopicFilter}
            onSelectPerson={openPerson}
            onSelectTopic={openTopic}
            onSelectCollection={() => setView('collections')}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onFeedback={handleFeedback}
            onHidePerson={handleHidePerson}
            onOpenOriginal={handleOpenOriginal}
          />
        )}

        {view === 'people' && (
          <PeopleDirectoryView
            people={people}
            onSelectPerson={openPerson}
            onCreateUnverified={async (payload) => {
              await ensureAuthedAction(async () => {
                await apiFetch('/api/v1/people', {
                  method: 'POST',
                  body: JSON.stringify(payload),
                });
                await loadDirectoryAndMeta();
              });
            }}
          />
        )}

        {view === 'person_profile' && (
          <PersonProfileView
            personId={selectedPersonId}
            backLabel={profileReturnView === 'network' ? 'بازگشت به گراف دانش' : 'بازگشت به فهرست'}
            onBack={() => setView(profileReturnView === 'network' ? 'network' : 'people')}
            onSelectPerson={(pid) => openPerson(pid)}
            onSelectTopic={openTopic}
            onCompareWith={(pid) => {
              const other = pid === 'warren-buffett' ? 'howard-marks' : 'warren-buffett';
              setCompareIds([pid, other]);
              setView('rankings');
            }}
            onAddToUniverse={async (pid) => {
              await ensureAuthedAction(async () => {
                const targetList = universes[0];
                if (!targetList) return;
                if (!targetList.items.some((i) => i.personId === pid)) {
                  const next = [
                    ...targetList.items,
                    { personId: pid, rankOrder: targetList.items.length + 1, personalTags: [] },
                  ];
                  await apiFetch(`/api/v1/universes/${targetList.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ items: next }),
                  });
                  await loadUserAndPersonalState();
                }
                setView('universe');
              });
            }}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onFeedback={handleFeedback}
            onHidePerson={handleHidePerson}
          />
        )}

        {view === 'universe' && (
          <MyUniverseView
            lists={universes}
            allPeople={people}
            isAuthed={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSelectPerson={(pid) => openPerson(pid)}
            onCreateList={async (name, domain) => {
              await apiFetch('/api/v1/universes', {
                method: 'POST',
                body: JSON.stringify({ name, domain }),
              });
              await loadUserAndPersonalState();
            }}
            onDeleteList={async (listId) => {
              await apiFetch(`/api/v1/universes/${listId}`, { method: 'DELETE' });
              await loadUserAndPersonalState();
            }}
            onReorderItem={async (listId, personId, targetIndex) => {
              await apiFetch(`/api/v1/universes/${listId}/reorder`, {
                method: 'POST',
                body: JSON.stringify({ personId, targetIndex }),
              });
              await loadUserAndPersonalState();
            }}
            onUpdateListItems={async (listId, items, opts) => {
              await apiFetch(`/api/v1/universes/${listId}`, {
                method: 'PUT',
                body: JSON.stringify({ items, ...opts }),
              });
              await loadUserAndPersonalState();
            }}
          />
        )}

        {(view === 'network' || (view === 'person_profile' && profileReturnView === 'network')) && (
          <div className={view === 'network' ? '' : 'hidden'}>
            <NetworkView
              allPeople={people}
              isAuthed={Boolean(user)}
              onRequireAuth={() => setAuthModalOpen(true)}
              onSelectPerson={(pid) => openPerson(pid, 'network')}
            />
          </div>
        )}

        {view === 'topics' && (
          <TopicsView
            topics={topics}
            selectedTopicId={selectedTopicId}
            onSelectTopicId={setSelectedTopicId}
            onSelectPerson={openPerson}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onFeedback={handleFeedback}
            onHidePerson={handleHidePerson}
          />
        )}

        {view === 'rankings' && (
          <RankingsCompareView
            people={people}
            initialCompareIds={compareIds}
            onSelectPerson={openPerson}
          />
        )}

        {view === 'collections' && (
          <CollectionsView
            collections={collections}
            allPeople={people}
            isAuthed={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSelectPerson={openPerson}
            onCreateCollection={async (payload) => {
              await apiFetch('/api/v1/collections', {
                method: 'POST',
                body: JSON.stringify(payload),
              });
              await loadDirectoryAndMeta();
            }}
            onFollowCollection={async (cid) => {
              await apiFetch(`/api/v1/collections/${cid}/follow`, { method: 'POST' });
              await loadDirectoryAndMeta();
            }}
            onCloneCollection={async (cid) => {
              await apiFetch(`/api/v1/collections/${cid}/clone`, { method: 'POST' });
              await loadDirectoryAndMeta();
            }}
          />
        )}

        {view === 'briefings' && (
          <BriefingsAlertsView
            allPeople={people}
            topics={topics}
            isAuthed={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSelectPerson={openPerson}
            onSelectTopic={openTopic}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onFeedback={handleFeedback}
            onHidePerson={handleHidePerson}
          />
        )}

        {view === 'activity' && (
          <MyActivityView
            isAuthed={Boolean(user)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSelectPerson={openPerson}
            onSelectTopic={openTopic}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onFeedback={handleFeedback}
            onHidePerson={handleHidePerson}
          />
        )}

        {view === 'admin' && (
          <AdminPanelView
            people={people}
            onDataChanged={async () => {
              await loadDirectoryAndMeta();
              await loadExploreFeed();
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E0D8] dark:border-[#1F2937] py-6 text-xs text-[#57534E] dark:text-[#9CA3AF]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#18181B] dark:text-[#F3F4F6]">دارتیکل</span>
            <span>پلتفرم هوش دانش و تحلیل متفکران</span>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => setView('people')} className="hover:underline inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>فهرست متفکران</span>
            </button>
            <button type="button" onClick={() => setView('explore')} className="hover:underline inline-flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              <span>صفحه کاوش</span>
            </button>
          </div>
        </div>
      </footer>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectPerson={openPerson}
        onSelectTopic={openTopic}
        onOpenCollections={() => setView('collections')}
      />

      <AuthOnboardingModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async () => {
          await loadUserAndPersonalState();
          await loadExploreFeed();
        }}
      />
    </div>
  );
}

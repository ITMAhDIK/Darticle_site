import React, { useEffect, useState } from 'react';
import {
  Compass,
  Globe,
  Hash,
  Home,
  Layers,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  apiFetch,
  setMemoryUserToken,
  StaticBackendUnavailableError,
} from './api/client';
import type { UserProfile } from './types/darticle';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { MyWorldView } from './components/MyWorldView';
import { NetworkView } from './components/NetworkView';
import { TopicsView } from './components/TopicsView';
import { UserProfileView } from './components/UserProfileView';
import { PublicUserProfileView } from './components/PublicUserProfileView';
import { EntityProfileView } from './components/EntityProfileView';
import { AdminPanelView } from './components/AdminPanelView';
import { SearchModal } from './components/SearchModal';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { AddEntityModal } from './components/AddEntityModal';

type PrimaryTab = 'home' | 'explore' | 'my_world' | 'network' | 'topics' | 'profile';

const PRIMARY_NAV: Array<{ id: PrimaryTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'خانه', icon: Home },
  { id: 'explore', label: 'کاوش', icon: Compass },
  { id: 'my_world', label: 'جهان من', icon: Layers },
  { id: 'network', label: 'شبکه دانش', icon: Globe },
  { id: 'topics', label: 'موضوعات', icon: Hash },
  { id: 'profile', label: 'پروفایل کاربری', icon: User },
];

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('darticle_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [publicUsername, setPublicUsername] = useState<string | null>(null);
  const [networkInitialMode, setNetworkInitialMode] = useState<'global' | 'personal'>('global');
  const [networkInitialPersonalId, setNetworkInitialPersonalId] = useState<string | null>(null);
  const [isAdminRoute, setIsAdminRoute] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [backendOfflineMsg, setBackendOfflineMsg] = useState<string | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [addEntityModalOpen, setAddEntityModalOpen] = useState(false);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('darticle_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Initial URL + SPA fallback path parsing
  useEffect(() => {
    let savedSpaPath = '';
    try {
      savedSpaPath = sessionStorage.getItem('spa_path') || '';
      if (savedSpaPath) sessionStorage.removeItem('spa_path');
    } catch {
      // ignore
    }

    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash;
    const pathToInspect = savedSpaPath || window.location.pathname;

    if (params.get('view') === 'admin' || hash === '#admin') {
      setIsAdminRoute(true);
      return;
    }

    const atMatch = pathToInspect.match(/\/@([A-Za-z0-9]{3,15})/);
    const qUser = params.get('u');
    if (atMatch?.[1]) {
      setPublicUsername(atMatch[1]);
    } else if (qUser) {
      setPublicUsername(qUser);
    }

    const qEntity = params.get('entity');
    if (qEntity) {
      setSelectedEntityId(qEntity);
    }
    const qTopic = params.get('topic');
    if (qTopic) {
      setSelectedTopicId(qTopic);
      setActiveTab('topics');
    }

    const qTab = params.get('tab') as PrimaryTab | null;
    if (qTab && PRIMARY_NAV.some((n) => n.id === qTab)) {
      setActiveTab(qTab);
    } else if (params.get('autostart') === '1') {
      setActiveTab('explore');
    }
  }, []);

  // Load current session user (or gracefully display StaticBackendUnavailableError)
  const refreshSession = async () => {
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ user: UserProfile | null }>('/api/v1/auth/me');
      setUser(res.user);
      setBackendOfflineMsg(null);
    } catch (err) {
      if (err instanceof StaticBackendUnavailableError) {
        setBackendOfflineMsg(err.message);
      }
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    void refreshSession();
  }, []);

  // Keyboard shortcut Ctrl/Cmd + K for unified search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigateTab = (tab: PrimaryTab) => {
    setSelectedEntityId(null);
    setPublicUsername(null);
    setIsAdminRoute(false);
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab === 'network') {
      setNetworkInitialMode('global');
      setNetworkInitialPersonalId(null);
    }
  };

  const openEntity = (entityId: string) => {
    setPublicUsername(null);
    setIsAdminRoute(false);
    setSelectedEntityId(entityId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTopic = (topicId: string) => {
    setSelectedEntityId(null);
    setPublicUsername(null);
    setIsAdminRoute(false);
    setSelectedTopicId(topicId);
    setActiveTab('topics');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const requireAuthOrRun = async (fn: () => Promise<void>) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    await fn();
  };

  const handleToggleFollowEntity = async (entityId: string) => {
    await requireAuthOrRun(async () => {
      await apiFetch(`/api/v1/follows/entities/${encodeURIComponent(entityId)}`, { method: 'POST' });
    });
  };

  const handleToggleFollowTopic = async (topicId: string) => {
    await requireAuthOrRun(async () => {
      await apiFetch(`/api/v1/follows/topics/${encodeURIComponent(topicId)}`, { method: 'POST' });
    });
  };

  const handleLike = async (contentId: string) => {
    await requireAuthOrRun(async () => {
      await apiFetch(`/api/v1/content/${encodeURIComponent(contentId)}/like`, { method: 'POST' });
    });
  };

  const handleSave = async (contentId: string) => {
    await requireAuthOrRun(async () => {
      await apiFetch(`/api/v1/content/${encodeURIComponent(contentId)}/save`, { method: 'POST' });
    });
  };

  const handleOpenSource = (contentId: string, url: string) => {
    if (user) {
      void apiFetch('/api/v1/events/interaction', {
        method: 'POST',
        body: JSON.stringify({ eventType: 'open_source', targetType: 'content', targetId: contentId }),
      }).catch(() => {});
    }
    if (url && /^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setMemoryUserToken(null);
    setUser(null);
  };

  // Strictly isolated Super Admin view — invisible from normal user nav
  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#F9F7F3] dark:bg-[#0B0F17] text-stone-900 dark:text-slate-100">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <AdminPanelView
            onExitAdmin={() => {
              setIsAdminRoute(false);
              const url = new URL(window.location.href);
              url.searchParams.delete('view');
              url.hash = '';
              window.history.replaceState({}, '', url.toString());
            }}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F7F3] dark:bg-[#0B0F17] text-stone-900 dark:text-slate-100 overflow-x-hidden">
      {/* Top Editorial Header — Strictly 6 Primary Routes */}
      <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-slate-800 bg-[#F9F7F3]/95 dark:bg-[#0B0F17]/95 backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="منوی ناوبری"
              className="lg:hidden p-2 rounded-lg border border-stone-200 dark:border-slate-800 text-stone-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="flex items-center gap-2.5 text-right shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-blue-700 text-white flex items-center justify-center font-editorial-latin text-sm font-semibold">
                D
              </span>
              <span className="leading-tight">
                <span className="block text-base font-bold text-stone-900 dark:text-slate-50">دارتیکل</span>
                <span className="hidden sm:block text-[10px] text-stone-500 dark:text-slate-400">
                  هوش دانش و شبکه متفکران
                </span>
              </span>
            </button>
          </div>

          {/* Primary 6-Route Desktop Navigation */}
          <nav aria-label="ناوبری اصلی" className="hidden lg:flex items-center gap-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = !selectedEntityId && !publicUsername && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-stone-900 text-white dark:bg-blue-700 dark:text-white'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Header Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="جستجو در دارتیکل"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-stone-600 dark:text-slate-300 hover:border-stone-400"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">جستجو</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  setAuthModalOpen(true);
                } else {
                  setAddEntityModalOpen(true);
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-medium hover:bg-white dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>افزودن موجودیت</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="تغییر تم روشن یا تیره"
              className="p-2 rounded-lg border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!authLoading && !user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-medium whitespace-nowrap"
              >
                ورود
              </button>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-stone-200 dark:border-slate-800 px-4 py-3 space-y-1 bg-white dark:bg-[#111827]">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = !selectedEntityId && !publicUsername && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-stone-900 text-white dark:bg-blue-700'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (!user) setAuthModalOpen(true);
                else setAddEntityModalOpen(true);
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-blue-800 dark:text-blue-400"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن موجودیت جدید</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {backendOfflineMsg && (
          <div className="mb-6 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
            {backendOfflineMsg}
          </div>
        )}

        {publicUsername ? (
          <PublicUserProfileView
            username={publicUsername}
            onBack={() => setPublicUsername(null)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
          />
        ) : selectedEntityId ? (
          <EntityProfileView
            entityId={selectedEntityId}
            user={user}
            onBack={() => setSelectedEntityId(null)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
            onOpenAuth={() => setAuthModalOpen(true)}
            onToggleFollowEntity={handleToggleFollowEntity}
            onLike={handleLike}
            onSave={handleSave}
            onOpenSource={handleOpenSource}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={(t) => navigateTab(t)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
            onToggleFollowEntity={handleToggleFollowEntity}
            onLike={handleLike}
            onSave={handleSave}
            onOpenSource={handleOpenSource}
          />
        ) : activeTab === 'explore' ? (
          <ExploreView
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
            onToggleFollowEntity={handleToggleFollowEntity}
            onToggleFollowTopic={handleToggleFollowTopic}
            onLike={handleLike}
            onSave={handleSave}
            onOpenSource={handleOpenSource}
          />
        ) : activeTab === 'my_world' ? (
          <MyWorldView
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenAddEntity={() => setAddEntityModalOpen(true)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
            onOpenPrivateNetwork={(netId) => {
              setNetworkInitialMode('personal');
              setNetworkInitialPersonalId(netId);
              setActiveTab('network');
            }}
            onToggleFollowEntity={handleToggleFollowEntity}
            onToggleFollowTopic={handleToggleFollowTopic}
          />
        ) : activeTab === 'network' ? (
          <NetworkView
            user={user}
            initialMode={networkInitialMode}
            initialPersonalNetworkId={networkInitialPersonalId}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSelectEntity={openEntity}
          />
        ) : activeTab === 'topics' ? (
          <TopicsView
            user={user}
            selectedTopicId={selectedTopicId}
            onSelectTopic={setSelectedTopicId}
            onSelectEntity={openEntity}
            onToggleFollowTopic={handleToggleFollowTopic}
            onToggleFollowEntity={handleToggleFollowEntity}
            onLike={handleLike}
            onSave={handleSave}
            onOpenSource={handleOpenSource}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        ) : (
          <UserProfileView
            user={user}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenAuth={() => setAuthModalOpen(true)}
            onLogout={handleLogout}
            onUserUpdated={(u) => setUser(u)}
            onSelectEntity={openEntity}
            onSelectTopic={openTopic}
            onOpenPublicProfile={(uname) => setPublicUsername(uname)}
            onToggleFollowEntity={handleToggleFollowEntity}
            onLike={handleLike}
            onSave={handleSave}
            onOpenSource={handleOpenSource}
          />
        )}
      </main>

      {/* Modals */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectEntity={openEntity}
        onSelectTopic={openTopic}
      />
      <AuthOnboardingModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(u, tok) => {
          setMemoryUserToken(tok);
          setUser(u);
        }}
      />
      <AddEntityModal
        isOpen={addEntityModalOpen}
        onClose={() => setAddEntityModalOpen(false)}
        onCreated={(ent) => openEntity(ent.id)}
      />
    </div>
  );
}

export default App;

import React, { useEffect, useState } from 'react';
import { Dices, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { UserProfile } from '../types/darticle';

interface AuthOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserProfile, token: string) => void;
}

const INTEREST_OPTIONS = [
  { slug: 'ai', label: 'هوش مصنوعی و مدل‌های بنیادین' },
  { slug: 'finance', label: 'بازارهای مالی و سرمایه‌گذاری' },
  { slug: 'startups', label: 'استارتاپ‌ها و سرمایه‌گذاری خطرپذیر' },
  { slug: 'technology', label: 'فناوری، تراشه‌ها و زیرساخت' },
];

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [interests, setInterests] = useState<string[]>(['ai', 'finance', 'startups']);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDiceUsername = async () => {
    try {
      const res = await apiFetch<{ username: string }>('/api/v1/users/username/dice', {
        method: 'POST',
        body: JSON.stringify({ seedText: displayName || email.split('@')[0] || 'darticle' }),
      });
      setUsername(res.username);
    } catch {
      // ignore fallback
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, displayName, username: username || undefined, interests }),
        });
        onAuthenticated(res.user, res.token);
      } else {
        const res = await apiFetch<{ token: string; user: UserProfile }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onAuthenticated(res.user, res.token);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در احراز هویت');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/v1/auth/guest', {
        method: 'POST',
      });
      onAuthenticated(res.user, res.token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود مهمان ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl max-h-[92dvh] sm:max-h-[85dvh] overflow-y-auto p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
            {mode === 'register' ? 'ایجاد حساب کاربری دارتیکل' : 'ورود به حساب کاربری'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره ورود"
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                : 'text-stone-600 dark:text-slate-400'
            }`}
          >
            ثبت‌نام جدید
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                : 'text-stone-600 dark:text-slate-400'
            }`}
          >
            ورود با ایمیل
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  نام نمایشی
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="مثلاً مهدی کریمی"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
                  نام کاربری (@username، ۳ تا ۱۵ کاراکتر انگلیسی بدون فاصله)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 15))}
                    placeholder="mahdi2026"
                    className="flex-1 px-3 py-2 text-sm font-mono-tabular rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleDiceUsername}
                    title="پیشنهاد خودکار نام کاربری از نام نمایشی"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Dices className="w-4 h-4" />
                    <span>تاس</span>
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
              ایمیل
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-1">
              رمز عبور
            </label>
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="حداقل ۶ کاراکتر"
              className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
            />
          </div>

          {mode === 'register' && (
            <div>
              <span className="block text-xs font-medium text-stone-700 dark:text-slate-300 mb-2">
                حوزه‌های علاقه‌مندی اولیه
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                      className={`text-right px-3 py-2 text-xs rounded-lg border transition-colors ${
                        active
                          ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 font-medium'
                          : 'border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'در حال پردازش...' : mode === 'register' ? 'ساخت حساب و ورود' : 'ورود'}
            </button>
            <button
              type="button"
              onClick={handleGuest}
              disabled={loading}
              className="py-2.5 px-4 rounded-lg border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300 text-sm font-medium hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
            >
              ورود سریع مهمان
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

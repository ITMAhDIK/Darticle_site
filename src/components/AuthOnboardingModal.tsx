import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { apiFetch, setMemoryUserToken } from '../api/client';

interface AuthOnboardingModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => Promise<void>;
}

const INTEREST_OPTIONS = [
  { id: 'ai', label: 'هوش مصنوعی' },
  { id: 'finance', label: 'بازارهای مالی' },
  { id: 'startups', label: 'استارتاپ‌ها و VC' },
  { id: 'technology', label: 'فناوری و نیمه‌هادی' },
];

const INITIAL_AI_SUGGESTIONS = [
  { id: 'sam-altman', name: 'سم آلتمن (Sam Altman)' },
  { id: 'elon-musk', name: 'ایلان ماسک (Elon Musk)' },
  { id: 'jensen-huang', name: 'جنسن هوانگ (Jensen Huang)' },
  { id: 'demis-hassabis', name: 'دمیس هاسابیس (Demis Hassabis)' },
  { id: 'dario-amodei', name: 'داریو آمودئی (Dario Amodei)' },
];

export function AuthOnboardingModal({ open, onClose, onAuthenticated }: AuthOnboardingModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'onboarding'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [interests, setInterests] = useState<string[]>(['ai', 'finance', 'startups']);
  const [aiOrder, setAiOrder] = useState(INITIAL_AI_SUGGESTIONS);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmitAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiFetch<{ token: string }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, displayName, interests }),
        });
        setMemoryUserToken(res.token);
        setMode('onboarding');
      } else {
        const res = await apiFetch<{ token: string }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setMemoryUserToken(res.token);
        await onAuthenticated();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در احراز هویت.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGuestStart() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string }>('/api/v1/auth/guest', { method: 'POST' });
      setMemoryUserToken(res.token);
      await onAuthenticated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ورود مهمان.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFinishOnboarding() {
    setLoading(true);
    try {
      await apiFetch('/api/v1/users/onboarding', {
        method: 'PUT',
        body: JSON.stringify({
          interests,
          customRanks: { ai: aiOrder.map((a) => a.id) },
        }),
      });
      await onAuthenticated();
      onClose();
    } finally {
      setLoading(false);
    }
  }

  function moveSuggestion(idx: number, delta: number) {
    const target = idx + delta;
    if (target < 0 || target >= aiOrder.length) return;
    const copy = [...aiOrder];
    const [m] = copy.splice(idx, 1);
    copy.splice(target, 0, m);
    setAiOrder(copy);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ورود و شخصی‌سازی دارتیکل"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-t-2xl sm:rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-[#18181B] dark:text-[#F3F4F6] min-w-0">
            {mode === 'onboarding' ? 'شخصی‌سازی فهرست پیشنهادی تحریریه' : 'ورود به فضای پژوهشی دارتیکل'}
          </h2>
          <button
            type="button"
            aria-label="بستن پنجره ورود"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'onboarding' ? (
          <div className="space-y-4">
            <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
              رتبه‌بندی پیشنهادی تحریریه را به دلخواه خود جابجا کنید (این ترتیب فقط در جهان شخصی شما ذخیره می‌شود):
            </p>
            <ul className="space-y-2">
              {aiOrder.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#E5E0D8] dark:border-[#374151] text-xs"
                >
                  <span className="min-w-0 break-words">
                    <strong className="font-mono-tabular ml-2">#{idx + 1}</strong>
                    {item.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`بالا بردن ${item.name}`}
                      onClick={() => moveSuggestion(idx, -1)}
                      className="p-1 rounded hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`پایین بردن ${item.name}`}
                      onClick={() => moveSuggestion(idx, 1)}
                      className="p-1 rounded hover:bg-[#F1EDE5] dark:hover:bg-[#1F2937]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await onAuthenticated();
                  onClose();
                }}
                className="text-xs text-[#57534E] hover:underline"
              >
                رد کردن و تنظیم بعدی
              </button>
              <button
                type="button"
                onClick={handleFinishOnboarding}
                disabled={loading}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white"
              >
                ذخیره و ورود به کاوش
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg w-fit max-w-full overflow-x-auto">
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  mode === 'register' ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]' : 'text-[#57534E]'
                }`}
              >
                ثبت‌نام جدید
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  mode === 'login' ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6]' : 'text-[#57534E]'
                }`}
              >
                ورود با ایمیل
              </button>
            </div>

            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

            <form onSubmit={handleSubmitAuth} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium mb-1">نام نمایشی</label>
                  <input
                    id="auth-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="نام یا نام خانوادگی"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                  />
                </div>
              )}
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium mb-1">ایمیل</label>
                <input
                  id="auth-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>
              <div>
                <label htmlFor="auth-pass" className="block text-xs font-medium mb-1">رمز عبور (حداقل ۶ کاراکتر)</label>
                <input
                  id="auth-pass"
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <div className="text-xs font-medium mb-1.5">حوزه‌های مورد علاقه شما</div>
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_OPTIONS.map((opt) => {
                      const active = interests.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setInterests((prev) =>
                              active ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                            )
                          }
                          className={`px-3 py-1.5 text-xs rounded-lg border ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'border-[#E5E0D8] dark:border-[#374151]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {loading ? 'در حال پردازش...' : mode === 'register' ? 'ثبت‌نام و ادامه' : 'ورود به حساب'}
              </button>
            </form>

            <div className="pt-3 border-t border-[#E5E0D8] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleGuestStart}
                disabled={loading}
                className="text-right text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                شروع سریع با حساب مهمان (بدون نیاز به ثبت ایمیل)
              </button>
              <button type="button" onClick={onClose} className="text-xs text-[#57534E] shrink-0">
                مرور بدون ورود
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

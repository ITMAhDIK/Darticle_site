import React from 'react';

interface EditorialLoaderProps {
  label?: string;
  compact?: boolean;
}

export const EditorialLoader: React.FC<EditorialLoaderProps> = ({
  label = 'در حال آماده‌سازی نمایه و مستندات...',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-16 px-6'
      }`}
    >
      <div className="w-10 h-10 mb-3 text-stone-900 dark:text-slate-100 animate-pulse">
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="14" className="fill-stone-900 dark:fill-blue-900" />
          <path
            d="M19 16H31.5C41.165 16 48 22.835 48 32C48 41.165 41.165 48 31.5 48H19V16Z"
            stroke="#F9F7F3"
            strokeWidth="3.75"
            strokeLinejoin="round"
          />
          <circle cx="35.5" cy="27.5" r="2.75" fill="#F59E0B" />
          <circle cx="35.5" cy="36.5" r="2.25" fill="#93C5FD" />
        </svg>
      </div>
      <p className="text-xs font-medium text-stone-500 dark:text-slate-400">{label}</p>
    </div>
  );
};

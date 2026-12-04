import { Moon, Plus, Sun } from 'lucide-react';
import type { ViewMode } from '../types/gallery';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  viewMode: ViewMode;
  onNavigateView: (mode: ViewMode) => void;
  onScrollToHero: () => void;
  onOpenUpload: () => void;
}

export function Header({
  isDark,
  onToggleTheme,
  viewMode,
  onNavigateView,
  onScrollToHero,
  onOpenUpload,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200/90 bg-[#F7F6F2]/92 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-[#0B1117]/92">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-10">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={onScrollToHero}
          className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-700/35 bg-emerald-950 text-amber-300 dark:border-amber-400/35 dark:bg-emerald-950/90 dark:text-amber-300"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="1.7">
              <path d="M12 3.2L19.2 9.5V19.5H4.8V9.5L12 3.2Z" />
              <circle cx="12" cy="13.2" r="3" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
            المكتبة الصورية
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={onScrollToHero}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-800 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 rounded"
          >
            الأبرز
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('photos')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 ${
              viewMode === 'photos'
                ? 'border-emerald-700 text-slate-950 dark:border-amber-400 dark:text-white'
                : 'border-transparent hover:text-emerald-800 dark:hover:text-amber-300'
            }`}
          >
            معرض الصور
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('albums')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 ${
              viewMode === 'albums'
                ? 'border-emerald-700 text-slate-950 dark:border-amber-400 dark:text-white'
                : 'border-transparent hover:text-emerald-800 dark:hover:text-amber-300'
            }`}
          >
            الألبومات
          </button>
        </nav>

        {/* Zone 3: Install Prompt, Theme Toggle & Primary Action */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
            title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300/80 bg-white/80 text-slate-700 transition-colors duration-150 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400"
          >
            {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-emerald-800 px-3.5 sm:px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 dark:focus-visible:ring-amber-400 dark:focus-visible:ring-offset-[#0B1117]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">إضافة صورة / ألبوم</span>
            <span className="sm:hidden">إضافة</span>
          </button>
        </div>
      </div>
    </header>
  );
}

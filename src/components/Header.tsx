import type { AppStage, SourceMode } from '../types/photobooth';
import {
  IconBrandMark,
  IconCamera,
  IconMoon,
  IconRetake,
  IconSun,
  IconUpload,
} from './Icons';

export type AppTheme = 'light' | 'dark';

interface HeaderProps {
  stage: AppStage;
  sourceMode: SourceMode;
  filledCount: number;
  theme: AppTheme;
  onToggleTheme: () => void;
  onChangeMode: (mode: SourceMode) => void;
  onResetSession: () => void;
}

export function Header({
  stage,
  sourceMode,
  filledCount,
  theme,
  onToggleTheme,
  onChangeMode,
  onResetSession,
}: HeaderProps) {
  return (
    <header
      className="pb-safe-top sticky top-0 z-30 border-b border-[var(--pb-border-subtle)] backdrop-blur-sm"
      style={{ backgroundColor: 'var(--pb-header-bg)' }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Brand Wordmark */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <IconBrandMark className="h-5 w-5 shrink-0 text-[var(--pb-text)] sm:h-6 sm:w-6" />
          <span className="font-editorial whitespace-nowrap text-base font-bold tracking-tight text-[var(--pb-text)] sm:text-xl">
            Photobooth
          </span>
        </div>

        {/* Source Switcher */}
        <nav
          aria-label="Sumber foto"
          className="flex shrink-0 items-center gap-0.5 rounded-xl border border-[var(--pb-border-control)] bg-[var(--pb-surface-muted)] p-0.5 sm:gap-1 sm:p-1"
        >
          <button
            type="button"
            onClick={() => onChangeMode('camera')}
            aria-pressed={stage === 'capture' && sourceMode === 'camera'}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
              stage === 'capture' && sourceMode === 'camera'
                ? 'bg-[var(--pb-surface)] text-[var(--pb-text)] shadow-xs'
                : 'text-[var(--pb-text-muted)] hover:text-[var(--pb-text)]'
            }`}
          >
            <IconCamera className="hidden h-4 w-4 sm:block" />
            <span>Kamera</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('upload')}
            aria-pressed={stage === 'capture' && sourceMode === 'upload'}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
              stage === 'capture' && sourceMode === 'upload'
                ? 'bg-[var(--pb-surface)] text-[var(--pb-text)] shadow-xs'
                : 'text-[var(--pb-text-muted)] hover:text-[var(--pb-text)]'
            }`}
          >
            <IconUpload className="hidden h-4 w-4 sm:block" />
            <span>Upload</span>
          </button>
        </nav>

        {/* Actions: Reset + Theme Toggle */}
        <div className="flex shrink-0 items-center gap-1.5">
          {filledCount > 0 && (
            <button
              type="button"
              onClick={onResetSession}
              aria-label="Ulang semua foto"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] px-2.5 text-xs font-semibold text-[var(--pb-text)] transition-colors hover:bg-[var(--pb-surface-muted)] sm:px-3 sm:text-sm"
            >
              <IconRetake className="h-4 w-4" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={
              theme === 'light'
                ? 'Aktifkan mode gelap Darkroom'
                : 'Aktifkan mode terang Editorial'
            }
            title={theme === 'light' ? 'Mode Darkroom' : 'Mode Terang'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--pb-border-control)] bg-[var(--pb-surface)] text-[var(--pb-text)] transition-colors hover:bg-[var(--pb-surface-muted)]"
          >
            {theme === 'light' ? (
              <IconMoon className="h-4 w-4" />
            ) : (
              <IconSun className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

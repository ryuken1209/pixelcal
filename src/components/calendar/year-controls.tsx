'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Grid3X3,
  LayoutGrid,
  Moon,
  Share,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { MAX_YEAR, MIN_YEAR } from '@/lib/calendar-utils';
import type { AtelierTheme, CalendarViewMode } from '@/types/calendar';
import { ShareButton } from './share-button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function subscribeDisplayMode(onStoreChange: () => void): () => void {
  const media = window.matchMedia('(display-mode: standalone)');
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

function subscribeNoop(): () => void {
  return () => undefined;
}

function getIosSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIosDevice = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIosDevice && isSafari;
}

interface YearControlsProps {
  year: number;
  todayYear: number;
  theme: AtelierTheme;
  viewMode: CalendarViewMode;
  onChangeYear: (nextYear: number) => void;
  onJumpToday: () => void;
  onToggleTheme: () => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export function YearControls({
  year,
  todayYear,
  theme,
  viewMode,
  onChangeYear,
  onJumpToday,
  onToggleTheme,
  onChangeViewMode,
  onExportJson,
  onImportJson,
}: YearControlsProps) {
  const [yearDraft, setYearDraft] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallTip, setShowInstallTip] = useState(false);
  const [installedViaPrompt, setInstalledViaPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isStandalone = useSyncExternalStore(
    subscribeDisplayMode,
    getStandaloneSnapshot,
    () => false
  );
  const isIosSafari = useSyncExternalStore(subscribeNoop, getIosSnapshot, () => false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowInstallTip(false);
      setInstalledViaPrompt(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowInstallTip(false);
      }
      return;
    }
    setShowInstallTip((prev) => !prev);
  };

  const isObsidian = theme === 'obsidian';

  const commitYearInput = () => {
    if (yearDraft === null) return;
    const parsed = Number.parseInt(yearDraft.trim(), 10);
    setYearDraft(null);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(MAX_YEAR, Math.max(MIN_YEAR, parsed));
    if (clamped !== year) {
      onChangeYear(clamped);
    }
  };

  const pillSurface = isObsidian
    ? 'bg-white/[0.08] border-white/18 text-slate-100'
    : 'bg-white/85 border-white text-[#0F172A]';

  const showInstallButton = !isStandalone && !installedViaPrompt;

  return (
    <header
      className={`sticky top-3 z-30 rounded-3xl px-4 py-3 sm:px-5 transition-colors duration-200 ${
        isObsidian ? 'glass-obsidian' : 'glass-alabaster'
      }`}
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Atelier Emblem */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`grid grid-cols-2 gap-1 rounded-2xl border p-1.5 shadow-sm ${
                isObsidian ? 'border-white/18 bg-white/[0.07]' : 'border-white bg-white/80'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-rose-400 via-rose-600 to-red-800" />
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-800" />
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800" />
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-600 to-purple-900" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1
                  className={`font-serif text-xl sm:text-2xl font-semibold tracking-tight ${
                    isObsidian ? 'text-white' : 'text-[#0F172A]'
                  }`}
                >
                  PixelCal
                </h1>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wider uppercase ${
                    isObsidian
                      ? 'border-violet-300/25 bg-violet-400/15 text-violet-100'
                      : 'border-slate-200 bg-white/90 text-[#1E293B]'
                  }`}
                >
                  2000–3000
                </span>
              </div>
              <p className={`text-[11px] ${isObsidian ? 'text-slate-300/80' : 'text-[#1E293B]'}`}>
                Atelier Year Journal &amp; Daily Notes
              </p>
            </div>
          </div>
        </div>

        {/* Center < 2026 > Stepper + Today */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-center">
          <div className={`flex items-center rounded-full border p-1 shadow-sm ${pillSurface}`}>
            <button
              type="button"
              onClick={() => onChangeYear(Math.max(MIN_YEAR, year - 1))}
              disabled={year <= MIN_YEAR}
              aria-label="Previous year"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                isObsidian
                  ? 'hover:bg-white/14 text-slate-100'
                  : 'hover:bg-slate-900/8 text-[#0F172A]'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                commitYearInput();
              }}
              className="relative flex items-center px-2"
            >
              <label htmlFor="year-jumper-input" className="sr-only">
                Jump to year (2000 to 3000)
              </label>
              <input
                id="year-jumper-input"
                type="number"
                min={MIN_YEAR}
                max={MAX_YEAR}
                value={yearDraft ?? String(year)}
                onFocus={() => setYearDraft(String(year))}
                onChange={(event) => setYearDraft(event.target.value)}
                onBlur={commitYearInput}
                title="Click to jump to any year (2000–3000)"
                className={`w-20 bg-transparent text-center font-serif text-xl font-semibold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                  isObsidian ? 'text-white' : 'text-[#0F172A]'
                }`}
              />
            </form>

            <button
              type="button"
              onClick={() => onChangeYear(Math.min(MAX_YEAR, year + 1))}
              disabled={year >= MAX_YEAR}
              aria-label="Next year"
              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
                isObsidian
                  ? 'hover:bg-white/14 text-slate-100'
                  : 'hover:bg-slate-900/8 text-[#0F172A]'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onJumpToday}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
              isObsidian
                ? 'border-amber-300/30 bg-amber-300/12 text-amber-200 hover:bg-amber-300/20'
                : 'border-white bg-white/90 text-[#0F172A] hover:bg-white shadow-sm'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Today
            {year !== todayYear && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Right Controls: Backup, Install App, Theme Pill, View Mode */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Export / Import JSON */}
          <div className={`flex items-center rounded-full border p-1 shadow-sm ${pillSurface}`}>
            <button
              type="button"
              onClick={onExportJson}
              title="Export calendar entries as JSON backup"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                isObsidian
                  ? 'text-slate-200 hover:bg-white/12 hover:text-white'
                  : 'text-[#1E293B] hover:bg-slate-900/6 hover:text-[#0F172A]'
              }`}
            >
              <Download className="h-3 w-3" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  event.target.value = '';
                }
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import calendar entries from JSON backup"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                isObsidian
                  ? 'text-slate-200 hover:bg-white/12 hover:text-white'
                  : 'text-[#1E293B] hover:bg-slate-900/6 hover:text-[#0F172A]'
              }`}
            >
              <Upload className="h-3 w-3" />
              <span className="hidden sm:inline">Import</span>
            </button>
          </div>

          {/* Share App Link */}
          <ShareButton theme={theme} />

          {/* Install App PWA Button */}
          {showInstallButton && (
            <div className="relative">
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isObsidian
                    ? 'border-violet-300/35 bg-violet-500/20 text-violet-100 hover:bg-violet-500/30'
                    : 'border-white bg-white/95 text-[#0F172A] hover:bg-white shadow-sm'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>

              {showInstallTip && (
                <div
                  role="status"
                  className={`absolute right-0 top-full mt-2 w-64 rounded-2xl border p-3 text-xs shadow-xl z-40 ${
                    isObsidian
                      ? 'border-white/20 bg-[#120d26]/95 text-slate-100 backdrop-blur-xl'
                      : 'border-white bg-white/95 text-[#0F172A] backdrop-blur-xl'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Share className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                    <div>
                      <p className="font-semibold">
                        {isIosSafari ? 'Install on iPhone / iPad' : 'Install PixelCal'}
                      </p>
                      <p className="mt-0.5 opacity-85">
                        {isIosSafari
                          ? 'Tap Share → Add to Home Screen'
                          : 'Use your browser address bar or menu → Install PixelCal.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Theme Pill */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Switch atelier theme"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${pillSurface} ${
              isObsidian ? 'hover:bg-white/14' : 'hover:bg-white'
            }`}
          >
            {isObsidian ? (
              <>
                <Moon className="h-3.5 w-3.5 text-violet-300" />
                <span className="hidden sm:inline">Obsidian Ultraviolet</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-violet-600" />
                <span className="hidden sm:inline">Alabaster Prism</span>
              </>
            )}
          </button>

          {/* View Mode Toggle */}
          <div className={`flex items-center rounded-full border p-1 shadow-sm ${pillSurface}`}>
            <button
              type="button"
              onClick={() => onChangeViewMode('year')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                viewMode === 'year'
                  ? isObsidian
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'bg-[#0F172A] text-white shadow-sm'
                  : isObsidian
                    ? 'text-slate-300 hover:text-white'
                    : 'text-[#1E293B] hover:text-[#0F172A]'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Year
            </button>

            <button
              type="button"
              onClick={() => onChangeViewMode('month')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                viewMode === 'month'
                  ? isObsidian
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'bg-[#0F172A] text-white shadow-sm'
                  : isObsidian
                    ? 'text-slate-300 hover:text-white'
                    : 'text-[#1E293B] hover:text-[#0F172A]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Month
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

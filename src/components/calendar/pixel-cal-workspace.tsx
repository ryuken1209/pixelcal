'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  MAX_YEAR,
  MIN_YEAR,
  computeYearColorCounts,
} from '@/lib/calendar-utils';
import {
  buildExportPayload,
  getLocalCalendarServerSnapshot,
  getLocalCalendarSnapshot,
  importEntriesFromJson,
  subscribeLocalCalendar,
  upsertLocalEntry,
} from '@/lib/local-calendar-store';
import type {
  AtelierTheme,
  CalendarEntryMap,
  CalendarViewMode,
  DayColor,
  TileColor,
} from '@/types/calendar';
import { AmbientWaveCanvas } from './ambient-wave-canvas';
import { ColorCounters } from './color-counters';
import { DayEditorModal } from './day-editor-modal';
import { FocusedMonthView, type MonthDirection } from './focused-month-view';
import { MonthCard } from './month-card';
import { YearControls } from './year-controls';

interface PixelCalWorkspaceProps {
  initialYear: number;
  initialMonthIndex: number;
  initialTodayIso: string;
}

const THEME_STORAGE_KEY = 'pixelcal-theme-v2';
const THEME_EVENT = 'pixelcal-theme-change';
const EMPTY_YEAR_MAP: CalendarEntryMap = {};

function subscribeTheme(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_EVENT, onStoreChange);
  };
}

function getThemeSnapshot(): AtelierTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'alabaster' || saved === 'champagne' ? 'alabaster' : 'obsidian';
  } catch {
    return 'obsidian';
  }
}

function getThemeServerSnapshot(): AtelierTheme {
  return 'obsidian';
}

export function PixelCalWorkspace({
  initialYear,
  initialMonthIndex,
  initialTodayIso,
}: PixelCalWorkspaceProps) {
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const calendarSnapshot = useSyncExternalStore(
    subscribeLocalCalendar,
    getLocalCalendarSnapshot,
    getLocalCalendarServerSnapshot
  );

  const [viewMode, setViewMode] = useState<CalendarViewMode>('year');
  const [focusedMonth, setFocusedMonth] = useState(initialMonthIndex);
  const [monthDirection, setMonthDirection] = useState<MonthDirection>('forward');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<TileColor | 'white' | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'info' | 'error';
    text: string;
  } | null>(null);
  const [flipVersionByDate, setFlipVersionByDate] = useState<Record<string, number>>({});

  // In-memory Map<number, Record<string, DayEntry>> year cache kept synchronized with localStorage
  const yearCacheRef = useRef<Map<number, CalendarEntryMap>>(new Map());
  useEffect(() => {
    yearCacheRef.current = calendarSnapshot.yearCache;
  }, [calendarSnapshot.yearCache]);

  // Register lightweight PWA service worker so install prompt works across Chrome/Edge/Android
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);

  const currentYearEntries = useMemo(
    () => calendarSnapshot.yearCache.get(selectedYear) ?? EMPTY_YEAR_MAP,
    [calendarSnapshot.yearCache, selectedYear]
  );

  const handleToggleTheme = useCallback(() => {
    const next: AtelierTheme = getThemeSnapshot() === 'obsidian' ? 'alabaster' : 'obsidian';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const yearCounts = useMemo(
    () => computeYearColorCounts(selectedYear, currentYearEntries),
    [selectedYear, currentYearEntries]
  );

  const handleChangeYear = useCallback(
    (nextYear: number) => {
      const clamped = Math.min(MAX_YEAR, Math.max(MIN_YEAR, nextYear));
      if (clamped === selectedYear) return;

      // Ensure Map cache is ready for immediate 0ms switch across 2000-3000
      if (!yearCacheRef.current.has(clamped)) {
        yearCacheRef.current.set(clamped, EMPTY_YEAR_MAP);
      }

      setSelectedDate(null);
      setStatusMessage(null);
      setSelectedYear(clamped);
    },
    [selectedYear]
  );

  const handleJumpToday = useCallback(() => {
    const todayYear = Number(initialTodayIso.slice(0, 4)) || initialYear;
    const todayMonth = (Number(initialTodayIso.slice(5, 7)) || initialMonthIndex + 1) - 1;

    setMonthDirection(todayMonth >= focusedMonth ? 'forward' : 'backward');
    setFocusedMonth(todayMonth);
    if (todayYear !== selectedYear) {
      handleChangeYear(todayYear);
    }
  }, [focusedMonth, handleChangeYear, initialMonthIndex, initialTodayIso, initialYear, selectedYear]);

  const handleFocusMonth = useCallback((monthIndex: number) => {
    setMonthDirection('forward');
    setFocusedMonth(monthIndex);
    setViewMode('month');
  }, []);

  const handleChangeMonth = useCallback((monthIndex: number, direction: MonthDirection) => {
    setMonthDirection(direction);
    setFocusedMonth(monthIndex);
  }, []);

  const handleToggleFilter = useCallback((color: TileColor | 'white') => {
    setActiveFilter((prev) => (prev === color ? null : color));
  }, []);

  const handleSaveEntry = useCallback(
    async (date: string, payload: { color: DayColor; note: string }): Promise<boolean> => {
      try {
        setStatusMessage(null);
        upsertLocalEntry(date, payload);
        setFlipVersionByDate((prev) => ({
          ...prev,
          [date]: (prev[date] ?? 0) + 1,
        }));
        return true;
      } catch (error) {
        console.error('Failed to save day entry locally:', error);
        setStatusMessage({ tone: 'error', text: `Failed to save changes for ${date}.` });
        return false;
      }
    },
    []
  );

  const handleExportJson = useCallback(() => {
    const payload = buildExportPayload(calendarSnapshot.allEntries);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pixelcal-backup-${initialTodayIso}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({
      tone: 'info',
      text: `Exported ${Object.keys(calendarSnapshot.allEntries).length} entries to JSON.`,
    });
  }, [calendarSnapshot.allEntries, initialTodayIso]);

  const handleImportJson = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const { importedCount } = importEntriesFromJson(text);
      setStatusMessage({
        tone: 'info',
        text: `Imported ${importedCount} calendar ${importedCount === 1 ? 'entry' : 'entries'}.`,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not import the selected JSON file.';
      setStatusMessage({ tone: 'error', text: message });
    }
  }, []);

  const todayYear = Number(initialTodayIso.slice(0, 4)) || initialYear;
  const todayMonthIndex = (Number(initialTodayIso.slice(5, 7)) || initialMonthIndex + 1) - 1;
  const isObsidian = theme === 'obsidian';

  return (
    <div
      data-theme={theme}
      className={`relative min-h-screen transition-colors duration-300 ${
        isObsidian ? 'atelier-obsidian' : 'atelier-alabaster'
      }`}
    >
      {/* Full-bleed planetary backdrops + 60fps volumetric clouds */}
      <AmbientWaveCanvas theme={theme} />

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-4 sm:px-6 sm:py-6">
        <YearControls
          year={selectedYear}
          todayYear={todayYear}
          theme={theme}
          viewMode={viewMode}
          onChangeYear={handleChangeYear}
          onJumpToday={handleJumpToday}
          onToggleTheme={handleToggleTheme}
          onChangeViewMode={setViewMode}
          onExportJson={handleExportJson}
          onImportJson={(file) => void handleImportJson(file)}
        />

        <ColorCounters
          year={selectedYear}
          theme={theme}
          counts={yearCounts}
          activeFilter={activeFilter}
          onToggleFilter={handleToggleFilter}
        />

        {statusMessage && (
          <div
            className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-xs ${
              statusMessage.tone === 'error'
                ? isObsidian
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                  : 'border-rose-300 bg-rose-50/90 text-rose-900'
                : isObsidian
                  ? 'border-violet-300/35 bg-violet-500/15 text-violet-100'
                  : 'border-white bg-white/85 text-[#0F172A]'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="ml-4 font-semibold opacity-75 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="pb-10">
          {viewMode === 'year' ? (
            <div
              key={`year-grid-${selectedYear}`}
              className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: 12 }).map((_, monthIndex) => (
                <MonthCard
                  key={`${selectedYear}-${monthIndex}`}
                  year={selectedYear}
                  monthIndex={monthIndex}
                  entries={currentYearEntries}
                  theme={theme}
                  todayIso={initialTodayIso}
                  isCurrentMonth={
                    selectedYear === todayYear && monthIndex === todayMonthIndex
                  }
                  activeFilter={activeFilter}
                  flipVersionByDate={flipVersionByDate}
                  onSelectDate={setSelectedDate}
                  onFocusMonth={handleFocusMonth}
                />
              ))}
            </div>
          ) : (
            <FocusedMonthView
              year={selectedYear}
              monthIndex={focusedMonth}
              monthDirection={monthDirection}
              entries={currentYearEntries}
              theme={theme}
              todayIso={initialTodayIso}
              activeFilter={activeFilter}
              flipVersionByDate={flipVersionByDate}
              onSelectDate={setSelectedDate}
              onChangeMonth={handleChangeMonth}
              onBackToYearGrid={() => setViewMode('year')}
            />
          )}
        </main>
      </div>

      {selectedDate && (
        <DayEditorModal
          key={selectedDate}
          date={selectedDate}
          entry={currentYearEntries[selectedDate]}
          theme={theme}
          onSave={handleSaveEntry}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

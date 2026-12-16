'use client';

import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  formatIsoDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
} from '@/lib/calendar-utils';
import { useGlassTilt } from '@/lib/use-glass-tilt';
import type { AtelierTheme, CalendarEntryMap, TileColor } from '@/types/calendar';
import { DayTile } from './day-tile';

interface MonthCardProps {
  year: number;
  monthIndex: number;
  entries: CalendarEntryMap;
  theme: AtelierTheme;
  todayIso: string;
  isCurrentMonth: boolean;
  activeFilter: TileColor | 'white' | null;
  flipVersionByDate: Record<string, number>;
  onSelectDate: (date: string) => void;
  onFocusMonth: (monthIndex: number) => void;
}

export function MonthCard({
  year,
  monthIndex,
  entries,
  theme,
  todayIso,
  isCurrentMonth,
  activeFilter,
  flipVersionByDate,
  onSelectDate,
  onFocusMonth,
}: MonthCardProps) {
  const { tiltRef, onPointerMove, onPointerLeave } = useGlassTilt<HTMLElement>(5.5);

  const daysInMonth = getDaysInMonth(year, monthIndex);
  const leadingBlanks = getFirstWeekdayOfMonth(year, monthIndex);
  const row = Math.floor(monthIndex / 4);
  const col = monthIndex % 4;
  const waveStep = row + col;

  let markedCount = 0;
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  for (const [key, entry] of Object.entries(entries)) {
    if (key.startsWith(monthPrefix) && (entry.color !== null || entry.note.trim().length > 0)) {
      markedCount += 1;
    }
  }

  const isObsidian = theme === 'obsidian';

  const currentMonthRing = isCurrentMonth
    ? isObsidian
      ? 'ring-1 ring-violet-400/55 shadow-[0_0_38px_rgba(124,58,237,0.28)]'
      : 'ring-1 ring-violet-400/60 shadow-[0_14px_40px_rgba(124,58,237,0.16)]'
    : '';

  const waveStyle = {
    perspective: '1000px',
    '--wave-step': waveStep,
    '--wave-delay': 'calc(var(--wave-step) * 250ms)',
  } as CSSProperties;

  return (
    <div style={waveStyle} className="diagonal-wave-card h-full">
      <section
        ref={tiltRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={`glass-tilt-surface group relative flex h-full flex-col overflow-hidden rounded-3xl p-5 ${
          isObsidian ? 'glass-obsidian' : 'glass-alabaster'
        } ${currentMonthRing}`}
      >
        {/* Diagonal specular glass sheen + cursor-reactive glare */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-3xl ${
            isObsidian ? 'glass-obsidian-sheen' : 'glass-alabaster-sheen'
          }`}
        />

        <div
          className={`relative z-10 mb-3.5 flex items-center justify-between border-b pb-2.5 ${
            isObsidian ? 'border-white/12' : 'border-slate-900/10'
          }`}
        >
          <button
            type="button"
            onClick={() => onFocusMonth(monthIndex)}
            className="flex items-center gap-1.5 text-left cursor-pointer group/title focus:outline-none"
            title={`Open ${MONTH_NAMES[monthIndex]} ${year} editorial view`}
          >
            <h2
              className={`font-serif text-lg font-semibold tracking-tight transition-colors ${
                isObsidian
                  ? 'text-white group-hover/title:text-rose-200'
                  : 'text-[#0F172A] group-hover/title:text-blue-700'
              }`}
            >
              {MONTH_NAMES[monthIndex]}
            </h2>
            <ArrowUpRight
              className={`h-3.5 w-3.5 opacity-0 transition-all duration-150 group-hover/title:opacity-100 group-hover/title:translate-x-0.5 group-hover/title:-translate-y-0.5 ${
                isObsidian ? 'text-rose-300' : 'text-blue-600'
              }`}
            />
          </button>

          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium tabular-nums ${
              markedCount > 0
                ? isObsidian
                  ? 'border border-rose-300/30 bg-rose-400/18 text-rose-100'
                  : 'border border-sky-200 bg-sky-100/85 text-[#0F172A]'
                : isObsidian
                  ? 'text-slate-300/80'
                  : 'text-[#1E293B]/80'
            }`}
          >
            {markedCount > 0 ? `${markedCount} logged` : `${daysInMonth} days`}
          </span>
        </div>

        <div className="relative z-10 mb-2 grid grid-cols-7 gap-2 text-center">
          {WEEKDAY_LABELS.map((label) => (
            <span
              key={label}
              className={`text-[10px] font-semibold uppercase tracking-widest ${
                isObsidian ? 'text-slate-200/75' : 'text-[#1E293B]/80'
              }`}
            >
              {label}
            </span>
          ))}
        </div>

        <div className="relative z-10 grid grid-cols-7 gap-2">
          {Array.from({ length: leadingBlanks }).map((_, idx) => (
            <div key={`blank-${monthIndex}-${idx}`} className="aspect-square w-full" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const date = formatIsoDate(year, monthIndex, day);
            const entry = entries[date];
            const tileColor: TileColor | 'white' = entry?.color ?? 'white';
            const isDimmed = activeFilter !== null && tileColor !== activeFilter;

            return (
              <DayTile
                key={date}
                date={date}
                day={day}
                entry={entry}
                theme={theme}
                isToday={date === todayIso}
                isDimmed={isDimmed}
                flipNonce={flipVersionByDate[date] ?? 0}
                onSelect={onSelectDate}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

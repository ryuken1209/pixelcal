'use client';

import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Grid3X3 } from 'lucide-react';
import {
  COLOR_PALETTE,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  WEEKDAY_LABELS,
  formatIsoDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getTileSurfaceClass,
} from '@/lib/calendar-utils';
import { useGlassTilt } from '@/lib/use-glass-tilt';
import type { AtelierTheme, CalendarEntryMap, TileColor } from '@/types/calendar';

export type MonthDirection = 'forward' | 'backward';

interface FocusedMonthViewProps {
  year: number;
  monthIndex: number;
  monthDirection: MonthDirection;
  entries: CalendarEntryMap;
  theme: AtelierTheme;
  todayIso: string;
  activeFilter: TileColor | 'white' | null;
  flipVersionByDate: Record<string, number>;
  onSelectDate: (date: string) => void;
  onChangeMonth: (monthIndex: number, direction: MonthDirection) => void;
  onBackToYearGrid: () => void;
}

export function FocusedMonthView({
  year,
  monthIndex,
  monthDirection,
  entries,
  theme,
  todayIso,
  activeFilter,
  flipVersionByDate,
  onSelectDate,
  onChangeMonth,
  onBackToYearGrid,
}: FocusedMonthViewProps) {
  const { tiltRef, onPointerMove, onPointerLeave } = useGlassTilt<HTMLElement>(2.2);
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const leadingBlanks = getFirstWeekdayOfMonth(year, monthIndex);
  const isObsidian = theme === 'obsidian';

  const slideClass =
    monthDirection === 'forward' ? 'month-slide-forward' : 'month-slide-backward';

  return (
    <div style={{ perspective: '1100px' }}>
      <section
        ref={tiltRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={`glass-tilt-surface relative overflow-hidden rounded-3xl p-5 sm:p-7 ${
          isObsidian ? 'glass-obsidian' : 'glass-alabaster'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-3xl ${
            isObsidian ? 'glass-obsidian-sheen' : 'glass-alabaster-sheen'
          }`}
        />

        <div
          className={`relative z-10 mb-5 flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between ${
            isObsidian ? 'border-white/14' : 'border-slate-900/10'
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeMonth((monthIndex + 11) % 12, 'backward')}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                isObsidian
                  ? 'border-white/18 bg-white/8 text-slate-100 hover:bg-white/16'
                  : 'border-white bg-white/85 text-[#0F172A] shadow-sm hover:bg-white'
              }`}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <h2
              className={`font-serif text-2xl sm:text-3xl font-semibold tracking-tight ${
                isObsidian ? 'text-white' : 'text-[#0F172A]'
              }`}
            >
              {MONTH_NAMES[monthIndex]}{' '}
              <span
                className={`italic font-normal tabular-nums ${
                  isObsidian ? 'text-violet-200/75' : 'text-[#1E293B]'
                }`}
              >
                {year}
              </span>
            </h2>

            <button
              type="button"
              onClick={() => onChangeMonth((monthIndex + 1) % 12, 'forward')}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                isObsidian
                  ? 'border-white/18 bg-white/8 text-slate-100 hover:bg-white/16'
                  : 'border-white bg-white/85 text-[#0F172A] shadow-sm hover:bg-white'
              }`}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onBackToYearGrid}
              className={`ml-1 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isObsidian
                  ? 'border-white/18 bg-white/8 text-slate-100 hover:bg-white/16'
                  : 'border-white bg-white/85 text-[#0F172A] shadow-sm hover:bg-white'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              All 12 Months
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {MONTH_SHORT_NAMES.map((shortName, idx) => {
              const active = idx === monthIndex;
              return (
                <button
                  key={shortName}
                  type="button"
                  onClick={() => {
                    if (idx !== monthIndex) {
                      onChangeMonth(idx, idx > monthIndex ? 'forward' : 'backward');
                    }
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    active
                      ? isObsidian
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'bg-[#0F172A] text-white shadow-sm'
                      : isObsidian
                        ? 'text-slate-300 hover:bg-white/12 hover:text-white'
                        : 'text-[#1E293B] hover:bg-white/85 hover:text-[#0F172A]'
                  }`}
                >
                  {shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div key={`${year}-${monthIndex}`} className={`relative z-10 ${slideClass}`}>
          <div className="mb-2.5 grid grid-cols-7 gap-2.5 sm:gap-3 text-center">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className={`text-[11px] font-semibold uppercase tracking-widest ${
                  isObsidian ? 'text-slate-200/80' : 'text-[#1E293B]/80'
                }`}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3">
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div
                key={`focused-blank-${monthIndex}-${idx}`}
                className={`aspect-square w-full rounded-3xl border border-dashed ${
                  isObsidian
                    ? 'border-white/10 bg-white/[0.02]'
                    : 'border-slate-900/10 bg-white/30'
                }`}
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const date = formatIsoDate(year, monthIndex, day);
              const entry = entries[date];
              const colorKey: TileColor | 'white' = entry?.color ?? 'white';
              const surfaceClass = getTileSurfaceClass(colorKey, theme);
              const meta = COLOR_PALETTE[colorKey];
              const noteText = entry?.note.trim() ?? '';
              const hasNote = noteText.length > 0;
              const isToday = date === todayIso;
              const isDimmed = activeFilter !== null && colorKey !== activeFilter;
              const flipNonce = flipVersionByDate[date] ?? 0;

              const cellIndex = leadingBlanks + idx;
              const row = Math.floor(cellIndex / 7);
              const col = cellIndex % 7;
              const dayRippleStyle = {
                '--day-wave': `calc(${row + col} * 45ms)`,
              } as CSSProperties;

              return (
                <button
                  key={date}
                  type="button"
                  style={dayRippleStyle}
                  onClick={() => onSelectDate(date)}
                  className={`day-ripple-in group relative flex aspect-square w-full flex-col justify-between rounded-3xl p-2.5 sm:p-3.5 text-left cursor-pointer transition-transform duration-150 ease-out hover:z-20 hover:scale-105 hover:-translate-y-0.5 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${surfaceClass} ${
                    isToday
                      ? isObsidian
                        ? 'ring-2 ring-amber-300/90 ring-offset-2 ring-offset-[#120d26]'
                        : 'ring-2 ring-violet-500/80 ring-offset-2 ring-offset-[#F4F1FA]'
                      : ''
                  } ${isDimmed ? 'opacity-25 saturate-50' : 'opacity-100'}`}
                >
                  <div
                    key={flipNonce}
                    className={`flex h-full w-full flex-col justify-between overflow-hidden ${
                      flipNonce > 0 ? 'jewel-flip-y' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-xs sm:text-sm font-semibold tabular-nums leading-none">
                        {day}
                      </span>

                      <div className="flex items-center gap-1">
                        {isToday && (
                          <span
                            className={`hidden sm:inline-block rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                              colorKey === 'white'
                                ? isObsidian
                                  ? 'bg-amber-300/20 text-amber-200'
                                  : 'bg-violet-100 text-[#1E1B4B]'
                                : 'bg-black/20 text-amber-100'
                            }`}
                          >
                            Today
                          </span>
                        )}
                        {hasNote && (
                          <span className={`h-2 w-2 rounded-full shadow-sm ${meta.dotClass}`} />
                        )}
                      </div>
                    </div>

                    {hasNote ? (
                      <p
                        className={`mt-1 hidden sm:block text-[11px] leading-snug line-clamp-3 break-words ${
                          colorKey === 'white'
                            ? isObsidian
                              ? 'text-slate-200/90'
                              : 'text-[#1E293B]'
                            : 'text-white/90'
                        }`}
                      >
                        {noteText}
                      </p>
                    ) : (
                      <span
                        className={`hidden sm:block text-[10px] opacity-0 transition-opacity group-hover:opacity-70 ${
                          colorKey === 'white'
                            ? isObsidian
                              ? 'text-slate-300'
                              : 'text-[#1E293B]'
                            : 'text-white/80'
                        }`}
                      >
                        Write note…
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

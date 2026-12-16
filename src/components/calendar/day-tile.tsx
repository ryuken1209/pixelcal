'use client';

import { COLOR_PALETTE, getTileSurfaceClass } from '@/lib/calendar-utils';
import type { AtelierTheme, CalendarEntry, TileColor } from '@/types/calendar';

interface DayTileProps {
  date: string;
  day: number;
  entry?: CalendarEntry;
  theme: AtelierTheme;
  isToday: boolean;
  isDimmed: boolean;
  flipNonce: number;
  onSelect: (date: string) => void;
}

export function DayTile({
  date,
  day,
  entry,
  theme,
  isToday,
  isDimmed,
  flipNonce,
  onSelect,
}: DayTileProps) {
  const colorKey: TileColor | 'white' = entry?.color ?? 'white';
  const meta = COLOR_PALETTE[colorKey];
  const surfaceClass = getTileSurfaceClass(colorKey, theme);
  const hasNote = Boolean(entry && entry.note.trim().length > 0);
  const isJewel = colorKey !== 'white';

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      aria-label={`${date}${entry?.color ? `, ${meta.label}` : ', Pearl'}${
        hasNote ? ', has note' : ''
      }`}
      title={
        hasNote
          ? `${date} — ${entry?.note.slice(0, 80)}${(entry?.note.length ?? 0) > 80 ? '…' : ''}`
          : date
      }
      className={`group relative aspect-square w-full rounded-full text-[11px] font-medium leading-none select-none cursor-pointer transition-transform duration-150 ease-out hover:z-20 hover:scale-125 hover:-translate-y-0.5 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${surfaceClass} ${
        isToday
          ? theme === 'obsidian'
            ? 'ring-2 ring-amber-300/90 ring-offset-2 ring-offset-[#120d26]'
            : 'ring-2 ring-violet-500/80 ring-offset-2 ring-offset-[#F4F1FA]'
          : ''
      } ${isDimmed ? 'opacity-25 saturate-50' : 'opacity-100'}`}
    >
      {/* Subtle inner glass specular arc on jewel tokens */}
      {isJewel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[1px] rounded-full bg-gradient-to-b from-white/35 via-transparent to-transparent"
        />
      )}

      <span
        key={flipNonce}
        className={`relative z-10 flex h-full w-full items-center justify-center tabular-nums ${
          flipNonce > 0 ? 'jewel-flip-y' : ''
        }`}
      >
        <span>{day}</span>
      </span>

      {hasNote && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-0.5 -right-0.5 z-20 h-2 w-2 rounded-full shadow-sm ${
            colorKey === 'white'
              ? theme === 'obsidian'
                ? 'bg-amber-300 ring-2 ring-[#120d26]'
                : 'bg-violet-600 ring-2 ring-white'
              : 'bg-amber-200 ring-1 ring-white/90'
          }`}
        />
      )}
    </button>
  );
}

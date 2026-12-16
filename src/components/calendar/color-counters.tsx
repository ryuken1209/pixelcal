'use client';

import { FileText } from 'lucide-react';
import {
  COLOR_PALETTE,
  TILE_COLORS,
  getCounterPillClass,
  getTileSurfaceClass,
} from '@/lib/calendar-utils';
import type { AtelierTheme, TileColor, YearColorCounts } from '@/types/calendar';

interface ColorCountersProps {
  year: number;
  theme: AtelierTheme;
  counts: YearColorCounts;
  activeFilter: TileColor | 'white' | null;
  onToggleFilter: (color: TileColor | 'white') => void;
}

export function ColorCounters({
  year,
  theme,
  counts,
  activeFilter,
  onToggleFilter,
}: ColorCountersProps) {
  const isObsidian = theme === 'obsidian';
  const items: Array<{ key: TileColor | 'white'; count: number }> = [
    ...TILE_COLORS.map((color) => ({ key: color, count: counts[color] })),
    { key: 'white', count: counts.white },
  ];

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl px-4 py-2.5 transition-colors duration-200 ${
        isObsidian ? 'glass-obsidian' : 'glass-alabaster'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {items.map(({ key, count }) => {
          const meta = COLOR_PALETTE[key];
          const isSelected = activeFilter === key;
          const pillClass = getCounterPillClass(key, theme);
          const jewelDotClass = getTileSurfaceClass(key, theme);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleFilter(key)}
              title={`Filter ${meta.label} (${count})`}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-transform duration-150 ease-out hover:scale-105 active:scale-95 cursor-pointer ${pillClass} ${
                isSelected
                  ? isObsidian
                    ? 'ring-2 ring-violet-300/90 ring-offset-2 ring-offset-[#120d26]'
                    : 'ring-2 ring-[#0F172A]/80 ring-offset-2 ring-offset-white'
                  : ''
              }`}
            >
              <span className={`h-3.5 w-3.5 rounded-full ${jewelDotClass}`} />
              <span>{meta.shortLabel}</span>
              <span className="font-semibold tabular-nums opacity-90">{count}</span>
            </button>
          );
        })}
      </div>

      <div
        className={`flex items-center gap-3 text-xs ${
          isObsidian ? 'text-slate-300' : 'text-[#1E293B]'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1 ${
            isObsidian
              ? 'border-white/18 bg-white/[0.08] text-slate-100'
              : 'border-white bg-white/85 text-[#0F172A]'
          }`}
        >
          <FileText className="h-3.5 w-3.5 opacity-80" />
          <span className="tabular-nums font-semibold">{counts.notedDays}</span>
          <span>notes in {year}</span>
        </div>
        <span className="hidden sm:inline tabular-nums text-[11px] opacity-80">
          {counts.totalDays} days
        </span>
      </div>
    </div>
  );
}

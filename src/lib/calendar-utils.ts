import type {
  AtelierTheme,
  CalendarEntryMap,
  DayColor,
  TileColor,
  YearColorCounts,
} from '@/types/calendar';

export const MIN_YEAR = 2000;
export const MAX_YEAR = 3000;

export const TILE_COLORS: readonly TileColor[] = ['red', 'blue', 'green', 'violet'];

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

export interface ColorStyleMeta {
  id: TileColor | 'white';
  label: string;
  shortLabel: string;
  swatchHex: string;
  tileClass: string;
  swatchClass: string;
  dotClass: string;
  glowColor: string;
}

export const COLOR_PALETTE: Record<TileColor | 'white', ColorStyleMeta> = {
  white: {
    id: 'white',
    label: 'Pearl (Default)',
    shortLabel: 'Pearl',
    swatchHex: '#f8fafc',
    tileClass:
      'backdrop-blur-md bg-white/85 border border-white text-[#0F172A] shadow-[inset_0_2px_4px_rgba(15,23,42,0.08),0_2px_6px_rgba(15,23,42,0.08)] hover:bg-white',
    swatchClass:
      'backdrop-blur-md bg-gradient-to-br from-white via-slate-50 to-slate-200/90 text-[#0F172A] border border-white shadow-[0_4px_14px_rgba(15,23,42,0.16)]',
    dotClass: 'bg-[#0F172A] ring-1 ring-white',
    glowColor: 'rgba(186, 230, 253, 0.45)',
  },
  red: {
    id: 'red',
    label: 'Crimson Silk',
    shortLabel: 'Crimson',
    swatchHex: '#e11d48',
    tileClass:
      'bg-gradient-to-br from-rose-400 via-rose-600 to-red-800 text-white border border-rose-300/45 shadow-[0_4px_14px_rgba(225,29,72,0.42)]',
    swatchClass:
      'bg-gradient-to-br from-rose-400 via-rose-600 to-red-800 text-white border border-rose-300/60 shadow-[0_6px_22px_rgba(225,29,72,0.5)]',
    dotClass: 'bg-amber-200 ring-1 ring-white/80',
    glowColor: 'rgba(225, 29, 72, 0.32)',
  },
  blue: {
    id: 'blue',
    label: 'Cerulean Mist',
    shortLabel: 'Cerulean',
    swatchHex: '#2563eb',
    tileClass:
      'bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-800 text-white border border-sky-300/45 shadow-[0_4px_14px_rgba(37,99,235,0.42)]',
    swatchClass:
      'bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-800 text-white border border-sky-300/60 shadow-[0_6px_22px_rgba(37,99,235,0.5)]',
    dotClass: 'bg-amber-200 ring-1 ring-white/80',
    glowColor: 'rgba(56, 189, 248, 0.32)',
  },
  green: {
    id: 'green',
    label: 'Botanical Emerald',
    shortLabel: 'Emerald',
    swatchHex: '#059669',
    tileClass:
      'bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 text-white border border-emerald-300/45 shadow-[0_4px_14px_rgba(5,150,105,0.42)]',
    swatchClass:
      'bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 text-white border border-emerald-300/60 shadow-[0_6px_22px_rgba(5,150,105,0.5)]',
    dotClass: 'bg-amber-200 ring-1 ring-white/80',
    glowColor: 'rgba(16, 185, 129, 0.32)',
  },
  violet: {
    id: 'violet',
    label: 'Royal Amethyst',
    shortLabel: 'Amethyst',
    swatchHex: '#7c3aed',
    tileClass:
      'bg-gradient-to-br from-fuchsia-400 via-violet-600 to-purple-900 text-white border border-fuchsia-300/45 shadow-[0_4px_14px_rgba(124,58,237,0.45)]',
    swatchClass:
      'bg-gradient-to-br from-fuchsia-400 via-violet-600 to-purple-900 text-white border border-fuchsia-300/60 shadow-[0_6px_22px_rgba(124,58,237,0.55)]',
    dotClass: 'bg-amber-200 ring-1 ring-white/80',
    glowColor: 'rgba(168, 85, 247, 0.38)',
  },
};

export function getTileSurfaceClass(colorKey: TileColor | 'white', theme: AtelierTheme): string {
  if (colorKey === 'white') {
    return theme === 'obsidian'
      ? 'backdrop-blur-md bg-white/10 border border-white/18 text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(5,3,12,0.35)] hover:bg-white/18'
      : COLOR_PALETTE.white.tileClass;
  }
  return COLOR_PALETTE[colorKey].tileClass;
}

export function getCounterPillClass(colorKey: TileColor | 'white', theme: AtelierTheme): string {
  if (theme === 'obsidian') {
    switch (colorKey) {
      case 'red':
        return 'bg-rose-500/15 text-rose-200 border-rose-400/30';
      case 'blue':
        return 'bg-sky-500/15 text-sky-200 border-sky-400/30';
      case 'green':
        return 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30';
      case 'violet':
        return 'bg-violet-500/18 text-violet-200 border-violet-400/35';
      case 'white':
        return 'bg-white/10 text-slate-100 border-white/18';
    }
  }

  switch (colorKey) {
    case 'red':
      return 'bg-rose-100/85 text-rose-950 border-rose-200/90';
    case 'blue':
      return 'bg-sky-100/85 text-sky-950 border-sky-200/90';
    case 'green':
      return 'bg-emerald-100/85 text-emerald-950 border-emerald-200/90';
    case 'violet':
      return 'bg-violet-100/85 text-[#0F172A] border-violet-200/90';
    case 'white':
      return 'bg-white/85 text-[#0F172A] border-white';
  }
}

export function isValidTileColor(value: unknown): value is TileColor {
  return typeof value === 'string' && (TILE_COLORS as readonly string[]).includes(value);
}

export function isValidDayColor(value: unknown): value is DayColor {
  return value === null || isValidTileColor(value);
}

export function isValidYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  if (monthIndex === 1) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (monthIndex === 3 || monthIndex === 5 || monthIndex === 8 || monthIndex === 10) {
    return 30;
  }
  return 31;
}

export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function getFirstWeekdayOfMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
}

export function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export interface ParsedIsoDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function parseIsoDate(dateStr: string): ParsedIsoDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!isValidYear(year) || month < 1 || month > 12) {
    return null;
  }

  const maxDay = getDaysInMonth(year, month - 1);
  if (day < 1 || day > maxDay) {
    return null;
  }

  return { year, month, day };
}

export function formatFullDateLabel(dateStr: string): string {
  const parsed = parseIsoDate(dateStr);
  if (!parsed) return dateStr;

  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utcDate);
}

export function getTodayParts(): { year: number; monthIndex: number; day: number; iso: string } {
  const now = new Date();
  let year = now.getFullYear();
  let monthIndex = now.getMonth();
  let day = now.getDate();

  if (year < MIN_YEAR) {
    year = MIN_YEAR;
    monthIndex = 0;
    day = 1;
  } else if (year > MAX_YEAR) {
    year = MAX_YEAR;
    monthIndex = 11;
    day = 31;
  }

  return {
    year,
    monthIndex,
    day,
    iso: formatIsoDate(year, monthIndex, day),
  };
}

export function computeYearColorCounts(year: number, entries: CalendarEntryMap): YearColorCounts {
  const totalDays = getDaysInYear(year);
  let red = 0;
  let blue = 0;
  let green = 0;
  let violet = 0;
  let notedDays = 0;
  const prefix = `${year}-`;

  for (const [dateKey, entry] of Object.entries(entries)) {
    if (!dateKey.startsWith(prefix)) continue;
    if (entry.color === 'red') red += 1;
    else if (entry.color === 'blue') blue += 1;
    else if (entry.color === 'green') green += 1;
    else if (entry.color === 'violet') violet += 1;

    if (entry.note.trim().length > 0) {
      notedDays += 1;
    }
  }

  const coloredTotal = red + blue + green + violet;
  return {
    red,
    blue,
    green,
    violet,
    white: Math.max(0, totalDays - coloredTotal),
    totalDays,
    notedDays,
  };
}

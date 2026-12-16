export type TileColor = 'red' | 'blue' | 'green' | 'violet';

export type DayColor = TileColor | null;

export interface CalendarEntry {
  date: string;
  color: DayColor;
  note: string;
  updated_at: string;
}

export type CalendarEntryMap = Record<string, CalendarEntry>;

export type CalendarViewMode = 'year' | 'month';

export type AtelierTheme = 'obsidian' | 'alabaster';

export interface YearColorCounts {
  red: number;
  blue: number;
  green: number;
  violet: number;
  white: number;
  totalDays: number;
  notedDays: number;
}

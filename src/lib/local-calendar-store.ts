import {
  formatIsoDate,
  getTodayParts,
  isValidDayColor,
  parseIsoDate,
} from '@/lib/calendar-utils';
import type { CalendarEntry, CalendarEntryMap, DayColor } from '@/types/calendar';

export const LOCAL_STORAGE_ENTRIES_KEY = 'pixelcal_entries_v1';
const LOCAL_ENTRIES_EVENT = 'pixelcal:entries-change';
const MAX_NOTE_LENGTH = 5000;

export interface LocalCalendarSnapshot {
  hydrated: boolean;
  allEntries: CalendarEntryMap;
  yearCache: Map<number, CalendarEntryMap>;
}

const SERVER_SNAPSHOT: LocalCalendarSnapshot = {
  hydrated: false,
  allEntries: {},
  yearCache: new Map<number, CalendarEntryMap>(),
};

let cachedSnapshot: LocalCalendarSnapshot | null = null;
let cachedRawStorage: string | null | undefined = undefined;

function createDefaultSeededEntries(): CalendarEntryMap {
  const { year, monthIndex } = getTodayParts();
  const nowIso = new Date().toISOString();

  const seeds: Array<{ day: number; color: Exclude<DayColor, null>; note: string }> = [
    {
      day: 2,
      color: 'blue',
      note: 'Deep work sprint — mapped out Q4 architecture milestones and cleared inbox backlog.',
    },
    {
      day: 4,
      color: 'green',
      note: 'Morning 6km run along the riverfront + hit personal best recovery score.',
    },
    {
      day: 6,
      color: 'violet',
      note: 'Finished reading "The Timeless Way of Building" and sketched tactile UI studies.',
    },
    {
      day: 9,
      color: 'red',
      note: 'Production incident post-mortem completed; added automated regression guardrails.',
    },
    {
      day: 11,
      color: 'green',
      note: 'Zero-distraction studio day — shipped motion polish and cooked dinner from scratch.',
    },
    {
      day: 13,
      color: 'blue',
      note: 'Paired design critique session; simplified color token hierarchy and keyboard shortcuts.',
    },
    {
      day: 15,
      color: 'violet',
      note: 'Evening gallery visit and late-night ambient synth practice.',
    },
    {
      day: 16,
      color: 'red',
      note: 'High-priority launch checklist verified end-to-end across desktop and mobile.',
    },
  ];

  const entries: CalendarEntryMap = {};
  for (const seed of seeds) {
    const date = formatIsoDate(year, monthIndex, seed.day);
    entries[date] = {
      date,
      color: seed.color,
      note: seed.note,
      updated_at: nowIso,
    };
  }
  return entries;
}

function sanitizeEntryMap(raw: unknown): CalendarEntryMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  const cleaned: CalendarEntryMap = {};
  const keys = Object.keys(record).sort();

  for (const key of keys) {
    if (!parseIsoDate(key)) continue;
    const value = record[key];
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;

    const item = value as Record<string, unknown>;
    const color: DayColor = isValidDayColor(item.color) ? item.color : null;
    const note = typeof item.note === 'string' ? item.note.slice(0, MAX_NOTE_LENGTH) : '';
    const updated_at =
      typeof item.updated_at === 'string' && item.updated_at.length > 0
        ? item.updated_at
        : new Date().toISOString();

    if (color === null && note.trim().length === 0) {
      continue;
    }

    cleaned[key] = {
      date: key,
      color,
      note,
      updated_at,
    };
  }

  return cleaned;
}

function buildYearCache(allEntries: CalendarEntryMap): Map<number, CalendarEntryMap> {
  const yearCache = new Map<number, CalendarEntryMap>();

  for (const [dateKey, entry] of Object.entries(allEntries)) {
    const year = Number(dateKey.slice(0, 4));
    let bucket = yearCache.get(year);
    if (!bucket) {
      bucket = {};
      yearCache.set(year, bucket);
    }
    bucket[dateKey] = entry;
  }

  return yearCache;
}

function writeStorageAndUpdateSnapshot(allEntries: CalendarEntryMap): void {
  const serialized = JSON.stringify(allEntries);
  try {
    window.localStorage.setItem(LOCAL_STORAGE_ENTRIES_KEY, serialized);
  } catch {
    // Handle quota/private-mode gracefully while keeping in-memory cache working
  }

  cachedRawStorage = serialized;
  cachedSnapshot = {
    hydrated: true,
    allEntries,
    yearCache: buildYearCache(allEntries),
  };

  window.dispatchEvent(new Event(LOCAL_ENTRIES_EVENT));
}

export function getLocalCalendarServerSnapshot(): LocalCalendarSnapshot {
  return SERVER_SNAPSHOT;
}

export function getLocalCalendarSnapshot(): LocalCalendarSnapshot {
  if (typeof window === 'undefined') {
    return SERVER_SNAPSHOT;
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LOCAL_STORAGE_ENTRIES_KEY);
  } catch {
    if (!cachedSnapshot) {
      const seeded = createDefaultSeededEntries();
      cachedSnapshot = {
        hydrated: true,
        allEntries: seeded,
        yearCache: buildYearCache(seeded),
      };
    }
    return cachedSnapshot;
  }

  if (raw === null) {
    const seeded = createDefaultSeededEntries();
    const serialized = JSON.stringify(seeded);
    try {
      window.localStorage.setItem(LOCAL_STORAGE_ENTRIES_KEY, serialized);
    } catch {
      // Ignore storage write errors
    }
    cachedRawStorage = serialized;
    cachedSnapshot = {
      hydrated: true,
      allEntries: seeded,
      yearCache: buildYearCache(seeded),
    };
    return cachedSnapshot;
  }

  if (cachedSnapshot && cachedRawStorage === raw) {
    return cachedSnapshot;
  }

  let parsed: unknown = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = {};
  }

  const allEntries = sanitizeEntryMap(parsed);
  cachedRawStorage = raw;
  cachedSnapshot = {
    hydrated: true,
    allEntries,
    yearCache: buildYearCache(allEntries),
  };

  return cachedSnapshot;
}

export function subscribeLocalCalendar(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_STORAGE_ENTRIES_KEY || event.key === null) {
      cachedRawStorage = undefined;
      onStoreChange();
    }
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(LOCAL_ENTRIES_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(LOCAL_ENTRIES_EVENT, onStoreChange);
  };
}

export function upsertLocalEntry(
  date: string,
  payload: { color: DayColor; note: string }
): CalendarEntry {
  const snapshot = getLocalCalendarSnapshot();
  const nextAllEntries: CalendarEntryMap = { ...snapshot.allEntries };
  const nowIso = new Date().toISOString();

  if (payload.color === null && payload.note.trim().length === 0) {
    delete nextAllEntries[date];
    writeStorageAndUpdateSnapshot(nextAllEntries);
    return {
      date,
      color: null,
      note: '',
      updated_at: nowIso,
    };
  }

  const updated: CalendarEntry = {
    date,
    color: payload.color,
    note: payload.note.slice(0, MAX_NOTE_LENGTH),
    updated_at: nowIso,
  };

  nextAllEntries[date] = updated;
  writeStorageAndUpdateSnapshot(nextAllEntries);
  return updated;
}

export function buildExportPayload(entries: CalendarEntryMap): string {
  return JSON.stringify(
    {
      app: 'PixelCal',
      version: 1,
      exported_at: new Date().toISOString(),
      entries,
    },
    null,
    2
  );
}

export function importEntriesFromJson(rawJson: string): { importedCount: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid PixelCal backup.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup JSON must be an object.');
  }

  const candidate =
    'entries' in parsed &&
    parsed.entries &&
    typeof parsed.entries === 'object' &&
    !Array.isArray(parsed.entries)
      ? parsed.entries
      : parsed;

  const validated = sanitizeEntryMap(candidate);
  const importedCount = Object.keys(validated).length;

  if (importedCount === 0) {
    throw new Error('No valid PixelCal entries (2000–3000) found in that file.');
  }

  const snapshot = getLocalCalendarSnapshot();
  const merged: CalendarEntryMap = {
    ...snapshot.allEntries,
    ...validated,
  };

  writeStorageAndUpdateSnapshot(merged);
  return { importedCount };
}

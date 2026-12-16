import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { CalendarEntry, CalendarEntryMap, DayColor } from '@/types/calendar';
import {
  formatIsoDate,
  getTodayParts,
  isValidDayColor,
  isValidYear,
  parseIsoDate,
} from '@/lib/calendar-utils';

if (typeof window !== 'undefined') {
  throw new Error('calendar-store.ts must only be imported on the server.');
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'pixelcal.json');
const MAX_NOTE_LENGTH = 5000;

const globalForPixelCal = globalThis as typeof globalThis & {
  __pixelcalDbQueue?: Promise<unknown>;
};

export class CalendarStoreError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'CalendarStoreError';
    this.status = status;
  }
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForPixelCal.__pixelcalDbQueue ?? Promise.resolve();
  const next = prev.then(task, task);
  globalForPixelCal.__pixelcalDbQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function createSeededEntries(): CalendarEntryMap {
  const { year, monthIndex } = getTodayParts();
  const nowIso = new Date().toISOString();

  const seeds: Array<{ day: number; color: Exclude<DayColor, null>; note: string }> = [
    {
      day: 2,
      color: 'blue',
      note: 'Deep work sprint — mapped out the Q4 architecture milestones and cleared inbox backlog.',
    },
    {
      day: 4,
      color: 'green',
      note: 'Morning 6km run along the riverfront + hit personal best recovery score.',
    },
    {
      day: 6,
      color: 'violet',
      note: 'Finished reading "The Timeless Way of Building" and sketched tactile UI keycap studies.',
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

function sortEntries(entries: CalendarEntryMap): CalendarEntryMap {
  const sorted: CalendarEntryMap = {};
  const keys = Object.keys(entries).sort();
  for (const key of keys) {
    sorted[key] = entries[key];
  }
  return sorted;
}

function sanitizeEntries(raw: unknown): CalendarEntryMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }

  const record = raw as Record<string, unknown>;
  const cleaned: CalendarEntryMap = {};

  for (const [key, value] of Object.entries(record)) {
    if (!parseIsoDate(key)) continue;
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

  return sortEntries(cleaned);
}

async function writeAtomic(entries: CalendarEntryMap): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  const payload = JSON.stringify(sortEntries(entries), null, 2);

  try {
    await fs.writeFile(tmpPath, payload, 'utf8');
    await fs.rename(tmpPath, DB_PATH);
  } catch (error) {
    await fs.unlink(tmpPath).catch(() => undefined);
    throw error;
  }
}

async function readOrInitStore(): Promise<CalendarEntryMap> {
  try {
    const rawText = await fs.readFile(DB_PATH, 'utf8');
    const parsed: unknown = JSON.parse(rawText);
    return sanitizeEntries(parsed);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err?.code === 'ENOENT') {
      const seeded = createSeededEntries();
      await writeAtomic(seeded);
      return seeded;
    }
    throw error;
  }
}

export async function getEntriesForYear(year: number): Promise<CalendarEntryMap> {
  if (!isValidYear(year)) {
    throw new CalendarStoreError('Year must be an integer between 2000 and 3000.', 400);
  }

  return enqueue(async () => {
    const allEntries = await readOrInitStore();
    const prefix = `${year}-`;
    const yearEntries: CalendarEntryMap = {};

    for (const [dateKey, entry] of Object.entries(allEntries)) {
      if (dateKey.startsWith(prefix)) {
        yearEntries[dateKey] = entry;
      }
    }

    return yearEntries;
  });
}

export interface UpsertEntryInput {
  color?: DayColor;
  note?: string;
}

export interface UpsertEntryResult {
  entry: CalendarEntry;
  deleted: boolean;
}

export async function upsertEntry(
  date: string,
  input: UpsertEntryInput
): Promise<UpsertEntryResult> {
  if (!parseIsoDate(date)) {
    throw new CalendarStoreError(
      'Date must be a valid YYYY-MM-DD calendar date between 2000-01-01 and 3000-12-31.',
      400
    );
  }

  if (input.color !== undefined && !isValidDayColor(input.color)) {
    throw new CalendarStoreError(
      "Color must be one of 'red', 'blue', 'green', 'violet', or null.",
      400
    );
  }

  if (input.note !== undefined && typeof input.note !== 'string') {
    throw new CalendarStoreError('Note must be a string.', 400);
  }

  if (input.note !== undefined && input.note.length > MAX_NOTE_LENGTH) {
    throw new CalendarStoreError(`Note must be ${MAX_NOTE_LENGTH} characters or fewer.`, 400);
  }

  return enqueue(async () => {
    const store = await readOrInitStore();
    const existing = store[date];
    const nextColor: DayColor = input.color !== undefined ? input.color : (existing?.color ?? null);
    const nextNote = input.note !== undefined ? input.note : (existing?.note ?? '');
    const nowIso = new Date().toISOString();

    if (nextColor === null && nextNote.trim().length === 0) {
      if (date in store) {
        delete store[date];
        await writeAtomic(store);
      }

      return {
        entry: {
          date,
          color: null,
          note: '',
          updated_at: nowIso,
        },
        deleted: true,
      };
    }

    const updated: CalendarEntry = {
      date,
      color: nextColor,
      note: nextNote,
      updated_at: nowIso,
    };

    store[date] = updated;
    await writeAtomic(store);

    return {
      entry: updated,
      deleted: false,
    };
  });
}

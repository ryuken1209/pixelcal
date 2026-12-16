import { NextRequest, NextResponse } from 'next/server';
import { getTodayParts, isValidYear } from '@/lib/calendar-utils';
import { CalendarStoreError, getEntriesForYear } from '@/lib/db/calendar-store';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const yearParam = request.nextUrl.searchParams.get('year');

    let year: number;
    if (yearParam === null || yearParam.trim() === '') {
      year = getTodayParts().year;
    } else {
      if (!/^\d{4}$/.test(yearParam.trim())) {
        return NextResponse.json(
          { error: 'Invalid year parameter. Must be a 4-digit year between 2000 and 3000.' },
          { status: 400 }
        );
      }
      year = Number(yearParam.trim());
    }

    if (!isValidYear(year)) {
      return NextResponse.json(
        { error: 'Year must be between 2000 and 3000.' },
        { status: 400 }
      );
    }

    const entries = await getEntriesForYear(year);
    return NextResponse.json(
      { year, entries },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (error) {
    if (error instanceof CalendarStoreError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('GET /api/entries error:', error);
    return NextResponse.json({ error: 'Failed to load calendar entries.' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { CalendarStoreError, upsertEntry } from '@/lib/db/calendar-store';
import type { DayColor } from '@/types/calendar';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ date: string }> }
) {
  try {
    const { date } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const hasColor = Object.prototype.hasOwnProperty.call(payload, 'color');
    const hasNote = Object.prototype.hasOwnProperty.call(payload, 'note');

    if (!hasColor && !hasNote) {
      return NextResponse.json(
        { error: 'Request body must include at least one of "color" or "note".' },
        { status: 400 }
      );
    }

    const result = await upsertEntry(date, {
      color: hasColor ? (payload.color as DayColor) : undefined,
      note: hasNote ? (payload.note as string) : undefined,
    });

    return NextResponse.json(result.entry, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    if (error instanceof CalendarStoreError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('PUT /api/entries/[date] error:', error);
    return NextResponse.json({ error: 'Failed to save calendar entry.' }, { status: 500 });
  }
}

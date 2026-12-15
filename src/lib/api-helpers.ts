import { NextResponse } from 'next/server';
import { BoardStoreError } from '@/lib/db/board-store';

export async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request
): Promise<T> {
  try {
    const body = (await request.json()) as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BoardStoreError('Request body must be a JSON object.', 400);
    }
    return body as T;
  } catch (error) {
    if (error instanceof BoardStoreError) {
      throw error;
    }
    throw new BoardStoreError('Invalid JSON payload.', 400);
  }
}

export function extractActor(
  request: Request,
  body?: Record<string, unknown>
): { actorName?: string; actorColor?: string } {
  const bodyName =
    typeof body?.actorName === 'string' ? body.actorName : undefined;
  const bodyColor =
    typeof body?.actorColor === 'string' ? body.actorColor : undefined;

  const headerName = request.headers.get('x-syncboard-actor') ?? undefined;
  const headerColor = request.headers.get('x-syncboard-color') ?? undefined;

  return {
    actorName: bodyName ?? (headerName ? decodeURIComponent(headerName) : undefined),
    actorColor: bodyColor ?? (headerColor ? decodeURIComponent(headerColor) : undefined),
  };
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof BoardStoreError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  console.error('[SyncBoard API Error]', error);
  return NextResponse.json(
    { error: 'Internal server error.' },
    { status: 500 }
  );
}

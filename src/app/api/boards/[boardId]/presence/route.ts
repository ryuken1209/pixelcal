import { NextResponse, type NextRequest } from 'next/server';
import {
  BoardStoreError,
  getBoardSnapshot,
  updatePresenceState,
} from '@/lib/db/board-store';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ boardId: string }> }
) {
  try {
    const { boardId } = await context.params;
    const snapshot = await getBoardSnapshot(boardId);
    if (!snapshot) {
      throw new BoardStoreError(`Board "${boardId}" not found.`, 404);
    }

    const body = await parseJsonBody<{
      sessionId?: unknown;
      activeCardId?: unknown;
      displayName?: unknown;
      avatarColor?: unknown;
    }>(request);

    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId) {
      throw new BoardStoreError('sessionId is required.', 400);
    }

    const activeCardId =
      body.activeCardId === null
        ? null
        : typeof body.activeCardId === 'string'
          ? body.activeCardId
          : undefined;

    const users = updatePresenceState(boardId, {
      sessionId,
      activeCardId,
      displayName:
        typeof body.displayName === 'string' ? body.displayName : undefined,
      avatarColor:
        typeof body.avatarColor === 'string' ? body.avatarColor : undefined,
    });

    return NextResponse.json({ users });
  } catch (error) {
    return handleApiError(error);
  }
}

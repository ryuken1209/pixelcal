import { NextResponse, type NextRequest } from 'next/server';
import { getBoardSnapshot, getPresenceUsers } from '@/lib/db/board-store';
import { handleApiError } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ boardId: string }> }
) {
  try {
    const { boardId } = await context.params;
    const snapshot = await getBoardSnapshot(boardId);
    if (!snapshot) {
      return NextResponse.json(
        { error: `Board "${boardId}" not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...snapshot,
      users: getPresenceUsers(boardId),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

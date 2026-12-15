import { NextResponse, type NextRequest } from 'next/server';
import { deleteCard, updateCard } from '@/lib/db/board-store';
import { extractActor, handleApiError, parseJsonBody } from '@/lib/api-helpers';
import type { Priority } from '@/types/board';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ boardId: string; cardId: string }> }
) {
  try {
    const { boardId, cardId } = await context.params;
    const body = await parseJsonBody<{
      title?: unknown;
      description?: unknown;
      priority?: unknown;
      assignee_name?: unknown;
      assignee_color?: unknown;
      column_id?: unknown;
      position?: unknown;
      actorName?: unknown;
      actorColor?: unknown;
    }>(request);

    const actor = extractActor(request, body);

    const result = await updateCard(boardId, cardId, {
      title: typeof body.title === 'string' ? body.title : undefined,
      description:
        typeof body.description === 'string' ? body.description : undefined,
      priority:
        body.priority === 'low' ||
        body.priority === 'medium' ||
        body.priority === 'high'
          ? (body.priority as Priority)
          : undefined,
      assignee_name:
        typeof body.assignee_name === 'string' ? body.assignee_name : undefined,
      assignee_color:
        typeof body.assignee_color === 'string'
          ? body.assignee_color
          : undefined,
      column_id:
        typeof body.column_id === 'string' ? body.column_id : undefined,
      position: typeof body.position === 'number' ? body.position : undefined,
      ...actor,
    });

    return NextResponse.json({
      card: result.card,
      ...result.snapshot,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ boardId: string; cardId: string }> }
) {
  try {
    const { boardId, cardId } = await context.params;
    let body: Record<string, unknown> | undefined;
    try {
      const text = await request.text();
      if (text.trim()) {
        body = JSON.parse(text) as Record<string, unknown>;
      }
    } catch {
      // Optional body on DELETE
    }

    const actor = extractActor(request, body);
    const result = await deleteCard(boardId, cardId, actor);

    return NextResponse.json({
      deletedId: result.deletedId,
      ...result.snapshot,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

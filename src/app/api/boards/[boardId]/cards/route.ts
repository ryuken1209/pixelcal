import { NextResponse, type NextRequest } from 'next/server';
import { createCard } from '@/lib/db/board-store';
import { extractActor, handleApiError, parseJsonBody } from '@/lib/api-helpers';
import type { Priority } from '@/types/board';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ boardId: string }> }
) {
  try {
    const { boardId } = await context.params;
    const body = await parseJsonBody<{
      column_id?: unknown;
      title?: unknown;
      description?: unknown;
      priority?: unknown;
      assignee_name?: unknown;
      assignee_color?: unknown;
      position?: unknown;
      actorName?: unknown;
      actorColor?: unknown;
    }>(request);

    const actor = extractActor(request, body);

    const result = await createCard(boardId, {
      column_id: typeof body.column_id === 'string' ? body.column_id : '',
      title: typeof body.title === 'string' ? body.title : '',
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
      position: typeof body.position === 'number' ? body.position : undefined,
      ...actor,
    });

    return NextResponse.json(
      {
        card: result.card,
        ...result.snapshot,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

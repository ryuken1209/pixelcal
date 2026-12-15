import { NextResponse, type NextRequest } from 'next/server';
import { createBoard, listBoards } from '@/lib/db/board-store';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const boards = await listBoards();
    return NextResponse.json({ boards });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody<{
      title?: unknown;
      slug?: unknown;
      description?: unknown;
    }>(request);

    const snapshot = await createBoard({
      title: typeof body.title === 'string' ? body.title : '',
      slug: typeof body.slug === 'string' ? body.slug : undefined,
      description:
        typeof body.description === 'string' ? body.description : undefined,
    });

    return NextResponse.json(snapshot, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

import { type NextRequest } from 'next/server';
import {
  getBoardSnapshot,
  removePresence,
  subscribeToBoard,
  touchPresence,
  upsertPresence,
} from '@/lib/db/board-store';
import { pickColorForName } from '@/lib/identity';
import type { BoardStreamEvent } from '@/types/board';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ boardId: string }> }
) {
  const { boardId } = await context.params;
  const snapshot = await getBoardSnapshot(boardId);

  if (!snapshot) {
    return Response.json(
      { error: `Board "${boardId}" not found.` },
      { status: 404 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const sessionId =
    searchParams.get('sessionId')?.trim() || crypto.randomUUID();
  const displayName = searchParams.get('name')?.trim() || 'Guest';
  const avatarColor =
    searchParams.get('color')?.trim() || pickColorForName(displayName);

  const encoder = new TextEncoder();
  let cleanupFn: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const sendRaw = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const sendEvent = (event: BoardStreamEvent) => {
        sendRaw(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      };

      const unsubscribe = subscribeToBoard(boardId, (event) => {
        sendEvent(event);
      });

      const heartbeatInterval = setInterval(() => {
        touchPresence(boardId, sessionId);
        sendRaw(': heartbeat\n\n');
      }, 15_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeatInterval);
        unsubscribe();
        removePresence(boardId, sessionId, true);
        try {
          controller.close();
        } catch {
          // Stream may already be closed
        }
      };

      cleanupFn = cleanup;

      request.signal.addEventListener('abort', cleanup, { once: true });

      // Push initial board snapshot immediately, then broadcast presence list
      sendEvent({
        type: 'board_updated',
        ...snapshot,
        activity: null,
      });

      upsertPresence(
        boardId,
        {
          sessionId,
          displayName,
          avatarColor,
          activeCardId: null,
        },
        true
      );
    },
    cancel() {
      cleanupFn?.();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

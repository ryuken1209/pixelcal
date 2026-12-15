import { notFound } from 'next/navigation';
import { getBoardSnapshot, getPresenceUsers } from '@/lib/db/board-store';
import { KanbanBoardClient } from '@/components/board/kanban-board-client';

export const dynamic = 'force-dynamic';

export default async function BoardPage({
  params,
}: {
  params: Promise<{ boardId: string }>;
}) {
  const { boardId } = await params;
  const snapshot = await getBoardSnapshot(boardId);

  if (!snapshot) {
    notFound();
  }

  const users = getPresenceUsers(boardId);

  return (
    <KanbanBoardClient initialSnapshot={snapshot} initialUsers={users} />
  );
}

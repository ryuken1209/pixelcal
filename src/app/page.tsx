import { listBoards } from '@/lib/db/board-store';
import { LobbyClient } from '@/components/lobby/lobby-client';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const boards = await listBoards();

  return <LobbyClient initialBoards={boards} />;
}

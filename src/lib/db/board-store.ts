import { promises as fs } from 'node:fs';
import path from 'node:path';
import type {
  ActivityEvent,
  Board,
  BoardSnapshot,
  BoardStreamEvent,
  BoardSummary,
  Card,
  Column,
  ColumnTitle,
  PresenceUser,
  Priority,
  SyncBoardDataSchema,
} from '@/types/board';
import { pickColorForName } from '@/lib/identity';

if (typeof window !== 'undefined') {
  throw new Error('board-store.ts must only be imported on the server.');
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'syncboard.json');

export const DEFAULT_COLUMN_TITLES: readonly ColumnTitle[] = [
  'Backlog',
  'In Progress',
  'Review',
  'Done',
];

export type BoardListener = (event: BoardStreamEvent) => void;

const globalForSyncBoard = globalThis as typeof globalThis & {
  __syncboardDbQueue?: Promise<unknown>;
  __syncboardListeners?: Map<string, Set<BoardListener>>;
  __syncboardPresence?: Map<string, Map<string, PresenceUser>>;
};

const listenerMap =
  globalForSyncBoard.__syncboardListeners ??
  (globalForSyncBoard.__syncboardListeners = new Map<string, Set<BoardListener>>());

const presenceMap =
  globalForSyncBoard.__syncboardPresence ??
  (globalForSyncBoard.__syncboardPresence = new Map<string, Map<string, PresenceUser>>());

export class BoardStoreError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'BoardStoreError';
    this.status = status;
  }
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForSyncBoard.__syncboardDbQueue ?? Promise.resolve();
  const next = prev.then(task, task);
  globalForSyncBoard.__syncboardDbQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function writeAtomic(data: SyncBoardDataSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  const payload = JSON.stringify(data, null, 2);

  try {
    await fs.writeFile(tmpPath, payload, 'utf8');
    await fs.rename(tmpPath, DB_PATH);
  } catch (error) {
    await fs.unlink(tmpPath).catch(() => undefined);
    throw error;
  }
}

function makeColumnId(boardId: string, title: ColumnTitle): string {
  const slug = title.toLowerCase().replace(/\s+/g, '-');
  return `${boardId}--${slug}`;
}

function createColumnsForBoard(boardId: string): Column[] {
  return DEFAULT_COLUMN_TITLES.map((title, index) => ({
    id: makeColumnId(boardId, title),
    board_id: boardId,
    title,
    position: index,
  }));
}

function createSeedData(): SyncBoardDataSchema {
  const now = Date.now();
  const boardId = 'product-launch-q1';
  const createdAt = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();

  const board: Board = {
    id: boardId,
    title: 'Product Launch Q1',
    description:
      'Cross-functional launch readiness, API contracts, and real-time multiplayer QA.',
    created_at: createdAt,
    updated_at: new Date(now - 15 * 60 * 1000).toISOString(),
  };

  const columns = createColumnsForBoard(boardId);
  const colByTitle = new Map<ColumnTitle, string>(
    columns.map((col) => [col.title, col.id])
  );

  const cards: Card[] = [
    {
      id: 'card-seed-1',
      board_id: boardId,
      column_id: colByTitle.get('Backlog')!,
      title: 'Draft launch blog & changelog',
      description:
        'Write customer-facing announcement post with migration highlights and interactive demo GIFs.',
      priority: 'medium',
      assignee_name: 'Maya',
      assignee_color: '#ec4899',
      position: 0,
      updated_at: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'card-seed-2',
      board_id: boardId,
      column_id: colByTitle.get('Backlog')!,
      title: 'Audit onboarding empty states',
      description:
        'Ensure first-time board creation and empty column drop zones have crisp visual guidance.',
      priority: 'low',
      assignee_name: 'Liam',
      assignee_color: '#0ea5e9',
      position: 1,
      updated_at: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'card-seed-3',
      board_id: boardId,
      column_id: colByTitle.get('In Progress')!,
      title: 'Design API schema',
      description:
        'Finalize REST payload contracts, card position re-indexing, and SSE stream event formats.',
      priority: 'high',
      assignee_name: 'Sam',
      assignee_color: '#6366f1',
      position: 0,
      updated_at: new Date(now - 90 * 60 * 1000).toISOString(),
    },
    {
      id: 'card-seed-4',
      board_id: boardId,
      column_id: colByTitle.get('In Progress')!,
      title: 'Implement optimistic drag-and-drop',
      description:
        'Support smooth HTML5 card dragging across and within columns with immediate UI reconciliation.',
      priority: 'high',
      assignee_name: 'Alex',
      assignee_color: '#10b981',
      position: 1,
      updated_at: new Date(now - 45 * 60 * 1000).toISOString(),
    },
    {
      id: 'card-seed-5',
      board_id: boardId,
      column_id: colByTitle.get('Review')!,
      title: 'Verify multi-tab SSE presence',
      description:
        'Test live avatar rings, active card indicators, and disconnect cleanup across concurrent tabs.',
      priority: 'medium',
      assignee_name: 'Jordan',
      assignee_color: '#f59e0b',
      position: 0,
      updated_at: new Date(now - 25 * 60 * 1000).toISOString(),
    },
    {
      id: 'card-seed-6',
      board_id: boardId,
      column_id: colByTitle.get('Done')!,
      title: 'Set up zero-config JSON store',
      description:
        'Persist boards, columns, and cards atomically using temp-file write + rename in data/syncboard.json.',
      priority: 'high',
      assignee_name: 'Alex',
      assignee_color: '#10b981',
      position: 0,
      updated_at: new Date(now - 15 * 60 * 1000).toISOString(),
    },
  ];

  return {
    boards: [board],
    columns,
    cards,
  };
}

async function readOrSeedUnlocked(): Promise<SyncBoardDataSchema> {
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SyncBoardDataSchema>;
    if (
      Array.isArray(parsed.boards) &&
      Array.isArray(parsed.columns) &&
      Array.isArray(parsed.cards)
    ) {
      return {
        boards: parsed.boards,
        columns: parsed.columns,
        cards: parsed.cards,
      };
    }
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code !== 'ENOENT') {
      throw error;
    }
  }

  const seeded = createSeedData();
  await writeAtomic(seeded);
  return seeded;
}

function buildSnapshot(data: SyncBoardDataSchema, boardId: string): BoardSnapshot | null {
  const board = data.boards.find((b) => b.id === boardId);
  if (!board) return null;

  const columns = data.columns
    .filter((c) => c.board_id === boardId)
    .sort((a, b) => a.position - b.position);

  const colOrder = new Map(columns.map((c) => [c.id, c.position]));
  const cards = data.cards
    .filter((card) => card.board_id === boardId)
    .sort((a, b) => {
      const colDiff = (colOrder.get(a.column_id) ?? 0) - (colOrder.get(b.column_id) ?? 0);
      if (colDiff !== 0) return colDiff;
      return a.position - b.position;
    });

  return { board, columns, cards };
}

function resolveColumn(
  columns: Column[],
  columnRef: string
): Column | undefined {
  const normalized = columnRef.trim().toLowerCase();
  return columns.find(
    (col) =>
      col.id === columnRef ||
      col.title.toLowerCase() === normalized ||
      col.title.toLowerCase().replace(/\s+/g, '-') === normalized
  );
}

function reindexCardsInColumn(cards: Card[], columnId: string): void {
  const inCol = cards
    .filter((c) => c.column_id === columnId)
    .sort((a, b) => a.position - b.position);
  inCol.forEach((c, idx) => {
    c.position = idx;
  });
}

function slugifyBoardTitle(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return slug || `board-${crypto.randomUUID().slice(0, 6)}`;
}

// ============================================================================
// Pub/Sub Event Bus & Presence Registry
// ============================================================================

export function subscribeToBoard(
  boardId: string,
  listener: BoardListener
): () => void {
  let set = listenerMap.get(boardId);
  if (!set) {
    set = new Set<BoardListener>();
    listenerMap.set(boardId, set);
  }
  set.add(listener);

  return () => {
    const current = listenerMap.get(boardId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listenerMap.delete(boardId);
    }
  };
}

export function broadcastBoardEvent(
  boardId: string,
  event: BoardStreamEvent
): void {
  const listeners = listenerMap.get(boardId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Ignore individual broken stream listeners; stream cleanup removes them.
    }
  }
}

export function getPresenceUsers(boardId: string): PresenceUser[] {
  const boardPresence = presenceMap.get(boardId);
  if (!boardPresence) return [];
  return Array.from(boardPresence.values());
}

export function upsertPresence(
  boardId: string,
  input: {
    sessionId: string;
    displayName: string;
    avatarColor: string;
    activeCardId: string | null;
  },
  broadcast = true
): PresenceUser[] {
  let boardPresence = presenceMap.get(boardId);
  if (!boardPresence) {
    boardPresence = new Map<string, PresenceUser>();
    presenceMap.set(boardId, boardPresence);
  }

  const user: PresenceUser = {
    sessionId: input.sessionId,
    displayName: input.displayName.trim().slice(0, 32) || 'Guest',
    avatarColor: input.avatarColor || '#6366f1',
    activeCardId: input.activeCardId ?? null,
    lastSeen: new Date().toISOString(),
  };

  boardPresence.set(input.sessionId, user);
  const users = Array.from(boardPresence.values());

  if (broadcast) {
    broadcastBoardEvent(boardId, {
      type: 'presence_updated',
      users,
    });
  }

  return users;
}

export function updatePresenceState(
  boardId: string,
  input: {
    sessionId: string;
    activeCardId?: string | null;
    displayName?: string;
    avatarColor?: string;
  }
): PresenceUser[] {
  let boardPresence = presenceMap.get(boardId);
  if (!boardPresence) {
    boardPresence = new Map<string, PresenceUser>();
    presenceMap.set(boardId, boardPresence);
  }

  const existing = boardPresence.get(input.sessionId);
  const displayName =
    input.displayName !== undefined
      ? input.displayName.trim().slice(0, 32) || 'Guest'
      : existing?.displayName ?? 'Guest';

  const avatarColor =
    input.avatarColor !== undefined
      ? input.avatarColor
      : existing?.avatarColor ?? pickColorForName(displayName);

  const activeCardId =
    input.activeCardId !== undefined
      ? input.activeCardId
      : existing?.activeCardId ?? null;

  const updated: PresenceUser = {
    sessionId: input.sessionId,
    displayName,
    avatarColor,
    activeCardId,
    lastSeen: new Date().toISOString(),
  };

  boardPresence.set(input.sessionId, updated);
  const users = Array.from(boardPresence.values());

  broadcastBoardEvent(boardId, {
    type: 'presence_updated',
    users,
  });

  return users;
}

export function touchPresence(boardId: string, sessionId: string): void {
  const boardPresence = presenceMap.get(boardId);
  if (!boardPresence) return;
  const user = boardPresence.get(sessionId);
  if (!user) return;
  user.lastSeen = new Date().toISOString();
}

export function removePresence(
  boardId: string,
  sessionId: string,
  broadcast = true
): PresenceUser[] {
  const boardPresence = presenceMap.get(boardId);
  if (!boardPresence) return [];

  const existed = boardPresence.delete(sessionId);
  if (boardPresence.size === 0) {
    presenceMap.delete(boardId);
  }

  const users = boardPresence ? Array.from(boardPresence.values()) : [];

  if (existed && broadcast) {
    broadcastBoardEvent(boardId, {
      type: 'presence_updated',
      users,
    });
  }

  return users;
}

// ============================================================================
// Persistent Board & Card Operations
// ============================================================================

export async function listBoards(): Promise<BoardSummary[]> {
  return enqueue(async () => {
    const data = await readOrSeedUnlocked();
    return data.boards
      .map((board) => {
        const boardColumns = data.columns.filter((c) => c.board_id === board.id);
        const colTitleById = new Map(boardColumns.map((c) => [c.id, c.title]));
        const boardCards = data.cards.filter((c) => c.board_id === board.id);

        const columnCounts: Record<ColumnTitle, number> = {
          Backlog: 0,
          'In Progress': 0,
          Review: 0,
          Done: 0,
        };

        for (const card of boardCards) {
          const title = colTitleById.get(card.column_id);
          if (title) {
            columnCounts[title] += 1;
          }
        }

        return {
          ...board,
          cardCount: boardCards.length,
          onlineCount: getPresenceUsers(board.id).length,
          columnCounts,
        };
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  });
}

export async function getBoardSnapshot(
  boardId: string
): Promise<BoardSnapshot | null> {
  return enqueue(async () => {
    const data = await readOrSeedUnlocked();
    return buildSnapshot(data, boardId);
  });
}

export async function createBoard(input: {
  title: string;
  slug?: string;
  description?: string;
}): Promise<BoardSnapshot> {
  const title = input.title.trim();
  if (!title) {
    throw new BoardStoreError('Board title is required.', 400);
  }

  return enqueue(async () => {
    const data = await readOrSeedUnlocked();
    const baseSlug = slugifyBoardTitle(input.slug?.trim() || title);

    let candidateId = baseSlug;
    let counter = 2;
    while (data.boards.some((b) => b.id === candidateId)) {
      candidateId = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const now = new Date().toISOString();
    const newBoard: Board = {
      id: candidateId,
      title: title.slice(0, 80),
      description: (input.description ?? '').trim().slice(0, 240),
      created_at: now,
      updated_at: now,
    };

    const newColumns = createColumnsForBoard(candidateId);
    data.boards.push(newBoard);
    data.columns.push(...newColumns);

    await writeAtomic(data);

    return {
      board: newBoard,
      columns: newColumns,
      cards: [],
    };
  });
}

function normalizePriority(value: unknown): Priority {
  if (value === 'low' || value === 'medium' || value === 'high') {
    return value;
  }
  return 'medium';
}

export async function createCard(
  boardId: string,
  input: {
    column_id: string;
    title: string;
    description?: string;
    priority?: Priority;
    assignee_name?: string;
    assignee_color?: string;
    position?: number;
    actorName?: string;
    actorColor?: string;
  }
): Promise<{ card: Card; snapshot: BoardSnapshot }> {
  const title = input.title.trim();
  if (!title) {
    throw new BoardStoreError('Card title is required.', 400);
  }

  const result = await enqueue(async () => {
    const data = await readOrSeedUnlocked();
    const board = data.boards.find((b) => b.id === boardId);
    if (!board) {
      throw new BoardStoreError(`Board "${boardId}" not found.`, 404);
    }

    const boardColumns = data.columns
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position);

    const targetColumn = resolveColumn(boardColumns, input.column_id);
    if (!targetColumn) {
      throw new BoardStoreError('Target column not found on this board.', 400);
    }

    const now = new Date().toISOString();
    const assigneeName = (input.assignee_name ?? '').trim().slice(0, 32) || 'Unassigned';
    const assigneeColor =
      input.assignee_color?.trim() ||
      (assigneeName === 'Unassigned' ? '#71717a' : pickColorForName(assigneeName));

    const existingInCol = data.cards
      .filter((c) => c.board_id === boardId && c.column_id === targetColumn.id)
      .sort((a, b) => a.position - b.position);

    const insertAt =
      typeof input.position === 'number' && Number.isFinite(input.position)
        ? Math.max(0, Math.min(Math.floor(input.position), existingInCol.length))
        : existingInCol.length;

    const newCard: Card = {
      id: `card-${crypto.randomUUID().slice(0, 8)}`,
      board_id: boardId,
      column_id: targetColumn.id,
      title: title.slice(0, 120),
      description: (input.description ?? '').trim().slice(0, 2000),
      priority: normalizePriority(input.priority),
      assignee_name: assigneeName,
      assignee_color: assigneeColor,
      position: insertAt,
      updated_at: now,
    };

    // Shift cards at or after insertAt and re-index cleanly
    existingInCol.splice(insertAt, 0, newCard);
    existingInCol.forEach((card, idx) => {
      card.position = idx;
    });

    data.cards.push(newCard);
    board.updated_at = now;

    await writeAtomic(data);

    const snapshot = buildSnapshot(data, boardId)!;
    const actorName = input.actorName?.trim() || 'Someone';
    const actorColor = input.actorColor?.trim() || pickColorForName(actorName);

    const activity: ActivityEvent = {
      id: crypto.randomUUID(),
      boardId,
      actorName,
      actorColor,
      message: `${actorName} added "${newCard.title}" to ${targetColumn.title}`,
      type: 'card_created',
      timestamp: now,
    };

    return { card: newCard, snapshot, activity };
  });

  broadcastBoardEvent(boardId, {
    type: 'board_updated',
    ...result.snapshot,
    activity: result.activity,
  });

  return { card: result.card, snapshot: result.snapshot };
}

export async function updateCard(
  boardId: string,
  cardId: string,
  input: {
    title?: string;
    description?: string;
    priority?: Priority;
    assignee_name?: string;
    assignee_color?: string;
    column_id?: string;
    position?: number;
    actorName?: string;
    actorColor?: string;
  }
): Promise<{ card: Card; snapshot: BoardSnapshot }> {
  const result = await enqueue(async () => {
    const data = await readOrSeedUnlocked();
    const board = data.boards.find((b) => b.id === boardId);
    if (!board) {
      throw new BoardStoreError(`Board "${boardId}" not found.`, 404);
    }

    const card = data.cards.find(
      (c) => c.board_id === boardId && c.id === cardId
    );
    if (!card) {
      throw new BoardStoreError(`Card "${cardId}" not found.`, 404);
    }

    const boardColumns = data.columns
      .filter((c) => c.board_id === boardId)
      .sort((a, b) => a.position - b.position);

    const previousColumnId = card.column_id;
    const previousPosition = card.position;

    let targetColumn = boardColumns.find((c) => c.id === card.column_id);
    if (input.column_id !== undefined) {
      const resolved = resolveColumn(boardColumns, input.column_id);
      if (!resolved) {
        throw new BoardStoreError('Target column not found on this board.', 400);
      }
      targetColumn = resolved;
    }

    if (!targetColumn) {
      throw new BoardStoreError('Card column is invalid.', 400);
    }

    if (input.title !== undefined) {
      const nextTitle = input.title.trim();
      if (!nextTitle) {
        throw new BoardStoreError('Card title cannot be empty.', 400);
      }
      card.title = nextTitle.slice(0, 120);
    }

    if (input.description !== undefined) {
      card.description = input.description.trim().slice(0, 2000);
    }

    if (input.priority !== undefined) {
      card.priority = normalizePriority(input.priority);
    }

    if (input.assignee_name !== undefined) {
      const nextAssignee = input.assignee_name.trim().slice(0, 32) || 'Unassigned';
      card.assignee_name = nextAssignee;
      if (input.assignee_color === undefined) {
        card.assignee_color =
          nextAssignee === 'Unassigned' ? '#71717a' : pickColorForName(nextAssignee);
      }
    }

    if (input.assignee_color !== undefined && input.assignee_color.trim()) {
      card.assignee_color = input.assignee_color.trim();
    }

    const columnChanged = targetColumn.id !== previousColumnId;
    const positionRequested =
      typeof input.position === 'number' && Number.isFinite(input.position);

    if (columnChanged || positionRequested) {
      // Remove card from source ordering, re-index source if different
      if (columnChanged) {
        card.column_id = targetColumn.id;
        reindexCardsInColumn(
          data.cards.filter((c) => c.board_id === boardId),
          previousColumnId
        );
      }

      const targetPeers = data.cards
        .filter(
          (c) =>
            c.board_id === boardId &&
            c.column_id === targetColumn.id &&
            c.id !== card.id
        )
        .sort((a, b) => a.position - b.position);

      const insertAt = positionRequested
        ? Math.max(0, Math.min(Math.floor(input.position!), targetPeers.length))
        : targetPeers.length;

      targetPeers.splice(insertAt, 0, card);
      targetPeers.forEach((c, idx) => {
        c.position = idx;
      });
    }

    const now = new Date().toISOString();
    card.updated_at = now;
    board.updated_at = now;

    await writeAtomic(data);

    const snapshot = buildSnapshot(data, boardId)!;
    const actorName = input.actorName?.trim() || 'Someone';
    const actorColor = input.actorColor?.trim() || pickColorForName(actorName);

    let activity: ActivityEvent;
    if (columnChanged) {
      activity = {
        id: crypto.randomUUID(),
        boardId,
        actorName,
        actorColor,
        message: `${actorName} moved "${card.title}" to ${targetColumn.title}`,
        type: 'card_moved',
        timestamp: now,
      };
    } else if (positionRequested && card.position !== previousPosition) {
      activity = {
        id: crypto.randomUUID(),
        boardId,
        actorName,
        actorColor,
        message: `${actorName} reordered "${card.title}" in ${targetColumn.title}`,
        type: 'card_moved',
        timestamp: now,
      };
    } else {
      activity = {
        id: crypto.randomUUID(),
        boardId,
        actorName,
        actorColor,
        message: `${actorName} updated "${card.title}"`,
        type: 'card_updated',
        timestamp: now,
      };
    }

    return { card, snapshot, activity };
  });

  broadcastBoardEvent(boardId, {
    type: 'board_updated',
    ...result.snapshot,
    activity: result.activity,
  });

  return { card: result.card, snapshot: result.snapshot };
}

export async function deleteCard(
  boardId: string,
  cardId: string,
  actor?: { actorName?: string; actorColor?: string }
): Promise<{ deletedId: string; snapshot: BoardSnapshot }> {
  const result = await enqueue(async () => {
    const data = await readOrSeedUnlocked();
    const board = data.boards.find((b) => b.id === boardId);
    if (!board) {
      throw new BoardStoreError(`Board "${boardId}" not found.`, 404);
    }

    const index = data.cards.findIndex(
      (c) => c.board_id === boardId && c.id === cardId
    );
    if (index === -1) {
      throw new BoardStoreError(`Card "${cardId}" not found.`, 404);
    }

    const [removed] = data.cards.splice(index, 1);
    reindexCardsInColumn(
      data.cards.filter((c) => c.board_id === boardId),
      removed.column_id
    );

    const now = new Date().toISOString();
    board.updated_at = now;

    await writeAtomic(data);

    const snapshot = buildSnapshot(data, boardId)!;
    const actorName = actor?.actorName?.trim() || 'Someone';
    const actorColor = actor?.actorColor?.trim() || pickColorForName(actorName);

    const activity: ActivityEvent = {
      id: crypto.randomUUID(),
      boardId,
      actorName,
      actorColor,
      message: `${actorName} deleted "${removed.title}"`,
      type: 'card_deleted',
      timestamp: now,
    };

    return { deletedId: removed.id, snapshot, activity };
  });

  // Clear activeCardId on any connected user currently referencing the deleted card
  const boardPresence = presenceMap.get(boardId);
  let clearedPresence = false;
  if (boardPresence) {
    for (const user of boardPresence.values()) {
      if (user.activeCardId === cardId) {
        user.activeCardId = null;
        clearedPresence = true;
      }
    }
  }

  broadcastBoardEvent(boardId, {
    type: 'board_updated',
    ...result.snapshot,
    activity: result.activity,
  });

  if (clearedPresence && boardPresence) {
    broadcastBoardEvent(boardId, {
      type: 'presence_updated',
      users: Array.from(boardPresence.values()),
    });
  }

  return { deletedId: result.deletedId, snapshot: result.snapshot };
}

'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Plus } from 'lucide-react';
import {
  getClientIdentitySnapshot,
  getOrCreateTabIdentity,
  getServerIdentitySnapshot,
  saveTabIdentity,
  subscribeTabIdentity,
} from '@/lib/client-identity';
import type { TabIdentity } from '@/lib/identity';
import type {
  ActivityEvent,
  BoardSnapshot,
  BoardStreamEvent,
  Card,
  Column,
  ColumnTitle,
  PresenceUser,
  Priority,
} from '@/types/board';
import { PresenceBar } from './presence-bar';
import { KanbanCard } from './kanban-card';
import { CardModal } from './card-modal';
import { ActivityFeed } from './activity-feed';

interface KanbanBoardClientProps {
  initialSnapshot: BoardSnapshot;
  initialUsers: PresenceUser[];
}

const COLUMN_ACCENTS: Record<ColumnTitle, string> = {
  Backlog: 'bg-slate-400',
  'In Progress': 'bg-indigo-500',
  Review: 'bg-amber-500',
  Done: 'bg-emerald-500',
};

function applyOptimisticMove(
  cards: Card[],
  cardId: string,
  targetColumnId: string,
  rawTargetIndex: number
): Card[] {
  const movingCard = cards.find((c) => c.id === cardId);
  if (!movingCard) return cards;

  const sourceColumnId = movingCard.column_id;
  const targetPeers = cards
    .filter((c) => c.column_id === targetColumnId && c.id !== cardId)
    .sort((a, b) => a.position - b.position);

  let insertIndex = rawTargetIndex;
  if (sourceColumnId === targetColumnId) {
    const sourceColSorted = cards
      .filter((c) => c.column_id === sourceColumnId)
      .sort((a, b) => a.position - b.position);
    const currentIndex = sourceColSorted.findIndex((c) => c.id === cardId);
    if (currentIndex !== -1 && currentIndex < rawTargetIndex) {
      insertIndex = rawTargetIndex - 1;
    }
  }

  const clampedIndex = Math.max(
    0,
    Math.min(insertIndex, targetPeers.length)
  );

  const updatedMoving: Card = {
    ...movingCard,
    column_id: targetColumnId,
    updated_at: new Date().toISOString(),
  };

  targetPeers.splice(clampedIndex, 0, updatedMoving);
  const targetPositions = new Map(
    targetPeers.map((c, idx) => [c.id, idx])
  );

  const sourceRemaining =
    sourceColumnId !== targetColumnId
      ? cards
          .filter((c) => c.column_id === sourceColumnId && c.id !== cardId)
          .sort((a, b) => a.position - b.position)
      : [];
  const sourcePositions = new Map(
    sourceRemaining.map((c, idx) => [c.id, idx])
  );

  return cards.map((card) => {
    if (card.id === cardId) {
      return {
        ...updatedMoving,
        position: targetPositions.get(card.id) ?? 0,
      };
    }
    if (targetPositions.has(card.id)) {
      return { ...card, position: targetPositions.get(card.id)! };
    }
    if (sourcePositions.has(card.id)) {
      return { ...card, position: sourcePositions.get(card.id)! };
    }
    return card;
  });
}

export function KanbanBoardClient({
  initialSnapshot,
  initialUsers,
}: KanbanBoardClientProps) {
  const [snapshot, setSnapshot] = useState<BoardSnapshot>(initialSnapshot);
  const [users, setUsers] = useState<PresenceUser[]>(initialUsers);
  const identity = useSyncExternalStore(
    subscribeTabIdentity,
    getClientIdentitySnapshot,
    getServerIdentitySnapshot
  );
  const [connectionState, setConnectionState] = useState<
    'connecting' | 'live' | 'reconnecting'
  >('connecting');
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);

  // Card modal & active presence tracking
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const selectedCardIdRef = useRef<string | null>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentActiveCardRef = useRef<string | null>(null);

  useEffect(() => {
    selectedCardIdRef.current = selectedCardId;
  }, [selectedCardId]);

  // Drag-and-drop state
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    columnId: string;
    index: number;
  } | null>(null);

  // Quick-add card composer state per column
  const [addingInColumnId, setAddingInColumnId] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardPriority, setNewCardPriority] = useState<Priority>('medium');
  const [isCreatingCard, setIsCreatingCard] = useState(false);

  const boardId = snapshot.board.id;

  const sessionId = identity?.sessionId ?? null;

  // Connect to real-time SSE stream once tab identity is ready
  useEffect(() => {
    if (!sessionId) return;

    const currentIdentity = getOrCreateTabIdentity();
    const params = new URLSearchParams({
      sessionId,
      name: currentIdentity.displayName,
      color: currentIdentity.avatarColor,
    });

    const eventSource = new EventSource(
      `/api/boards/${encodeURIComponent(boardId)}/stream?${params.toString()}`
    );

    eventSource.onopen = () => {
      setConnectionState('live');
    };

    eventSource.addEventListener('board_updated', (rawEvent) => {
      try {
        const data = JSON.parse((rawEvent as MessageEvent).data) as Extract<
          BoardStreamEvent,
          { type: 'board_updated' }
        >;
        setSnapshot({
          board: data.board,
          columns: data.columns,
          cards: data.cards,
        });
        if (
          selectedCardIdRef.current &&
          !data.cards.some((c) => c.id === selectedCardIdRef.current)
        ) {
          setSelectedCardId(null);
          lastSentActiveCardRef.current = null;
        }
        if (data.activity) {
          const activity = data.activity;
          setActivityEvents((prev) => {
            if (prev.some((e) => e.id === activity.id)) return prev;
            return [activity, ...prev].slice(0, 25);
          });
        }
      } catch {
        // Ignore malformed SSE payload
      }
    });

    eventSource.addEventListener('presence_updated', (rawEvent) => {
      try {
        const data = JSON.parse((rawEvent as MessageEvent).data) as Extract<
          BoardStreamEvent,
          { type: 'presence_updated' }
        >;
        setUsers(data.users);
      } catch {
        // Ignore malformed presence payload
      }
    });

    eventSource.onerror = () => {
      setConnectionState('reconnecting');
    };

    return () => {
      eventSource.close();
    };
  }, [boardId, sessionId]);

  const pushPresence = useCallback(
    async (payload: {
      activeCardId?: string | null;
      displayName?: string;
      avatarColor?: string;
    }) => {
      if (!identity) return;
      try {
        await fetch(`/api/boards/${encodeURIComponent(boardId)}/presence`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: identity.sessionId,
            ...payload,
          }),
        });
      } catch {
        // Best-effort presence update
      }
    },
    [boardId, identity]
  );

  const handleSetActiveCard = useCallback(
    (cardId: string | null, immediate = false) => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }

      if (immediate) {
        if (lastSentActiveCardRef.current === cardId) return;
        lastSentActiveCardRef.current = cardId;
        void pushPresence({ activeCardId: cardId });
        return;
      }

      // While modal is open, keep modal card locked as activeCardId
      if (selectedCardId !== null) return;

      hoverTimerRef.current = setTimeout(() => {
        if (lastSentActiveCardRef.current === cardId) return;
        lastSentActiveCardRef.current = cardId;
        void pushPresence({ activeCardId: cardId });
      }, 90);
    },
    [pushPresence, selectedCardId]
  );

  const handleOpenCard = (card: Card) => {
    setSelectedCardId(card.id);
    handleSetActiveCard(card.id, true);
  };

  const handleCloseModal = useCallback(() => {
    setSelectedCardId(null);
    lastSentActiveCardRef.current = null;
    void pushPresence({ activeCardId: null });
  }, [pushPresence]);

  const handleUpdateIdentity = async (nextName: string, nextColor: string) => {
    if (!identity) return;
    const updated: TabIdentity = {
      ...identity,
      displayName: nextName,
      avatarColor: nextColor,
    };
    saveTabIdentity(updated);
    await pushPresence({
      displayName: nextName,
      avatarColor: nextColor,
    });
  };

  const columnsSorted = useMemo(
    () => [...snapshot.columns].sort((a, b) => a.position - b.position),
    [snapshot.columns]
  );

  const cardsByColumn = useMemo(() => {
    const map = new Map<string, Card[]>();
    for (const col of columnsSorted) {
      map.set(col.id, []);
    }
    for (const card of snapshot.cards) {
      const list = map.get(card.column_id);
      if (list) {
        list.push(card);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [columnsSorted, snapshot.cards]);

  const selectedCard = useMemo(
    () => snapshot.cards.find((c) => c.id === selectedCardId) ?? null,
    [selectedCardId, snapshot.cards]
  );

  const actorPayload = useMemo(
    () => ({
      actorName: identity?.displayName ?? 'Guest',
      actorColor: identity?.avatarColor ?? '#6366f1',
    }),
    [identity]
  );

  const commitCardMove = async (
    card: Card,
    targetColumnId: string,
    rawTargetIndex: number
  ) => {
    const previousSnapshot = snapshot;

    // Calculate adjusted index for server API (which removes card first, then splices)
    const sourcePeers = cardsByColumn.get(card.column_id) ?? [];
    const currentIndex = sourcePeers.findIndex((c) => c.id === card.id);
    const serverIndex =
      card.column_id === targetColumnId &&
      currentIndex !== -1 &&
      currentIndex < rawTargetIndex
        ? rawTargetIndex - 1
        : rawTargetIndex;

    if (card.column_id === targetColumnId && currentIndex === serverIndex) {
      return;
    }

    // Optimistic local state update
    setSnapshot((prev) => ({
      ...prev,
      cards: applyOptimisticMove(
        prev.cards,
        card.id,
        targetColumnId,
        rawTargetIndex
      ),
    }));

    try {
      const res = await fetch(
        `/api/boards/${encodeURIComponent(boardId)}/cards/${encodeURIComponent(card.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            column_id: targetColumnId,
            position: Math.max(0, serverIndex),
            ...actorPayload,
          }),
        }
      );

      if (!res.ok) {
        setSnapshot(previousSnapshot);
      }
    } catch {
      setSnapshot(previousSnapshot);
    }
  };

  const handleMoveStep = (card: Card, targetColumnId: string) => {
    const targetCards = cardsByColumn.get(targetColumnId) ?? [];
    void commitCardMove(card, targetColumnId, targetCards.length);
  };

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    card: Card
  ) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', card.id);
    setDraggedCardId(card.id);
  };

  const handleDragEnd = () => {
    setDraggedCardId(null);
    setDropTarget(null);
  };

  const handleCardDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    targetCard: Card
  ) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';

    const colCards = cardsByColumn.get(targetCard.column_id) ?? [];
    const cardIndex = colCards.findIndex((c) => c.id === targetCard.id);
    if (cardIndex === -1) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const isBottomHalf = event.clientY > rect.top + rect.height / 2;
    const nextIndex = isBottomHalf ? cardIndex + 1 : cardIndex;

    setDropTarget((prev) => {
      if (
        prev?.columnId === targetCard.column_id &&
        prev.index === nextIndex
      ) {
        return prev;
      }
      return { columnId: targetCard.column_id, index: nextIndex };
    });
  };

  const handleColumnDragOver = (
    event: React.DragEvent<HTMLElement>,
    column: Column
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    const colCards = cardsByColumn.get(column.id) ?? [];
    setDropTarget((prev) => {
      if (prev?.columnId === column.id && prev.index === colCards.length) {
        return prev;
      }
      return { columnId: column.id, index: colCards.length };
    });
  };

  const handleColumnDrop = (
    event: React.DragEvent<HTMLElement>,
    column: Column
  ) => {
    event.preventDefault();
    const droppedCardId =
      draggedCardId || event.dataTransfer.getData('text/plain');
    const colCards = cardsByColumn.get(column.id) ?? [];
    const targetIndex =
      dropTarget?.columnId === column.id ? dropTarget.index : colCards.length;

    setDraggedCardId(null);
    setDropTarget(null);

    if (!droppedCardId) return;
    const card = snapshot.cards.find((c) => c.id === droppedCardId);
    if (!card) return;

    void commitCardMove(card, column.id, targetIndex);
  };

  const handleCreateCard = async (
    event: React.FormEvent,
    columnId: string
  ) => {
    event.preventDefault();
    const trimmed = newCardTitle.trim();
    if (!trimmed || isCreatingCard) return;

    setIsCreatingCard(true);
    try {
      const response = await fetch(
        `/api/boards/${encodeURIComponent(boardId)}/cards`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            column_id: columnId,
            title: trimmed,
            priority: newCardPriority,
            assignee_name: identity?.displayName ?? 'Alex',
            assignee_color: identity?.avatarColor ?? '#6366f1',
            ...actorPayload,
          }),
        }
      );

      if (response.ok) {
        setNewCardTitle('');
        setNewCardPriority('medium');
        setAddingInColumnId(null);
      }
    } finally {
      setIsCreatingCard(false);
    }
  };

  const handleSaveCard = async (
    cardId: string,
    updates: {
      title: string;
      description: string;
      priority: Priority;
      assignee_name: string;
      column_id: string;
    }
  ) => {
    const response = await fetch(
      `/api/boards/${encodeURIComponent(boardId)}/cards/${encodeURIComponent(cardId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...updates,
          ...actorPayload,
        }),
      }
    );

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(payload.error ?? 'Failed to update card.');
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    const response = await fetch(
      `/api/boards/${encodeURIComponent(boardId)}/cards/${encodeURIComponent(cardId)}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actorPayload),
      }
    );

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(payload.error ?? 'Failed to delete card.');
    }
  };

  const otherUsers = useMemo(
    () =>
      users.filter(
        (u) => !identity || u.sessionId !== identity.sessionId
      ),
    [identity, users]
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <PresenceBar
        boardId={boardId}
        boardTitle={snapshot.board.title}
        identity={identity}
        users={users}
        cards={snapshot.cards}
        connectionState={connectionState}
        onUpdateIdentity={handleUpdateIdentity}
      />

      {/* Board Subheader */}
      {snapshot.board.description && (
        <div className="border-b border-slate-200/70 bg-white/60 px-4 py-2 text-xs text-slate-500 sm:px-6">
          <div className="mx-auto max-w-[1600px]">
            {snapshot.board.description}
          </div>
        </div>
      )}

      {/* 4-Column Kanban Canvas */}
      <main className="kanban-scroll flex-1 overflow-x-auto px-4 py-6 sm:px-6">
        <div className="mx-auto grid min-w-[1040px] max-w-[1600px] grid-cols-4 gap-4 lg:min-w-0">
          {columnsSorted.map((column, colIndex) => {
            const colCards = cardsByColumn.get(column.id) ?? [];
            const prevColumn = colIndex > 0 ? columnsSorted[colIndex - 1] : null;
            const nextColumn =
              colIndex < columnsSorted.length - 1
                ? columnsSorted[colIndex + 1]
                : null;
            const isDropHighlighted =
              draggedCardId !== null && dropTarget?.columnId === column.id;

            return (
              <section
                key={column.id}
                onDragOver={(e) => handleColumnDragOver(e, column)}
                onDragLeave={(e) => {
                  if (
                    !e.currentTarget.contains(e.relatedTarget as Node | null)
                  ) {
                    setDropTarget((prev) =>
                      prev?.columnId === column.id ? null : prev
                    );
                  }
                }}
                onDrop={(e) => handleColumnDrop(e, column)}
                className={`flex min-h-[calc(100vh-13rem)] flex-col rounded-2xl border p-3 transition ${
                  isDropHighlighted
                    ? 'border-indigo-400 bg-indigo-50/45 ring-2 ring-indigo-400/20'
                    : 'border-slate-200/80 bg-slate-100/70'
                }`}
              >
                {/* Column Header */}
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        COLUMN_ACCENTS[column.title] ?? 'bg-slate-400'
                      }`}
                    />
                    <h2 className="text-sm font-semibold text-slate-800">
                      {column.title}
                    </h2>
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {colCards.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAddingInColumnId(column.id);
                      setNewCardTitle('');
                      setNewCardPriority('medium');
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-900 hover:shadow-2xs"
                    title={`Add card to ${column.title}`}
                    aria-label={`Add card to ${column.title}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Cards List + Drop Insertion Indicator */}
                <div className="flex flex-1 flex-col gap-2.5">
                  {colCards.map((card, cardIdx) => {
                    const showTopLine =
                      isDropHighlighted && dropTarget?.index === cardIdx;
                    const activeViewers = otherUsers.filter(
                      (u) => u.activeCardId === card.id
                    );

                    return (
                      <div key={card.id} className="flex flex-col gap-2.5">
                        {showTopLine && (
                          <div className="h-1 rounded-full bg-indigo-500 transition-all" />
                        )}
                        <KanbanCard
                          card={card}
                          prevColumn={prevColumn}
                          nextColumn={nextColumn}
                          isDragging={draggedCardId === card.id}
                          activeViewers={activeViewers}
                          onOpen={handleOpenCard}
                          onMoveStep={handleMoveStep}
                          onHoverChange={(id) => handleSetActiveCard(id, false)}
                          onDragStart={handleDragStart}
                          onDragEnd={handleDragEnd}
                          onCardDragOver={handleCardDragOver}
                        />
                      </div>
                    );
                  })}

                  {isDropHighlighted &&
                    dropTarget?.index === colCards.length && (
                      <div className="h-1 rounded-full bg-indigo-500 transition-all" />
                    )}

                  {colCards.length === 0 && !isDropHighlighted && (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 p-6 text-center text-xs text-slate-400">
                      Drop a card here or click + to add one
                    </div>
                  )}

                  {/* Inline Quick-Add Composer */}
                  {addingInColumnId === column.id ? (
                    <form
                      onSubmit={(e) => handleCreateCard(e, column.id)}
                      className="rounded-xl border border-indigo-200 bg-white p-3 shadow-xs"
                    >
                      <input
                        type="text"
                        autoFocus
                        required
                        maxLength={120}
                        value={newCardTitle}
                        onChange={(e) => setNewCardTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setAddingInColumnId(null);
                          }
                        }}
                        placeholder="Card title..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500"
                      />

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {(['low', 'medium', 'high'] as const).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setNewCardPriority(p)}
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize transition ${
                                newCardPriority === p
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAddingInColumnId(null)}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isCreatingCard || !newCardTitle.trim()}
                            className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingInColumnId(column.id);
                        setNewCardTitle('');
                        setNewCardPriority('medium');
                      }}
                      className="mt-1 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-white/80 hover:text-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add card
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Live Card Detail Modal */}
      {selectedCard && (
        <CardModal
          card={selectedCard}
          columns={columnsSorted}
          otherViewers={otherUsers.filter(
            (u) => u.activeCardId === selectedCard.id
          )}
          onlineUsers={users}
          onClose={handleCloseModal}
          onSave={handleSaveCard}
          onDelete={handleDeleteCard}
        />
      )}

      {/* Collapsible Live Activity Feed */}
      <ActivityFeed events={activityEvents} />
    </div>
  );
}

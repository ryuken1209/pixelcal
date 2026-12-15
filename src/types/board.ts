export type Priority = 'low' | 'medium' | 'high';

export type ColumnTitle = 'Backlog' | 'In Progress' | 'Review' | 'Done';

export interface Board {
  id: string;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Column {
  id: string;
  board_id: string;
  title: ColumnTitle;
  position: number;
}

export interface Card {
  id: string;
  board_id: string;
  column_id: string;
  title: string;
  description: string;
  priority: Priority;
  assignee_name: string;
  assignee_color: string;
  position: number;
  updated_at: string;
}

export interface PresenceUser {
  sessionId: string;
  displayName: string;
  avatarColor: string;
  activeCardId: string | null;
  lastSeen: string;
}

export interface ActivityEvent {
  id: string;
  boardId: string;
  actorName: string;
  actorColor: string;
  message: string;
  type: 'card_created' | 'card_updated' | 'card_moved' | 'card_deleted';
  timestamp: string;
}

export interface BoardSnapshot {
  board: Board;
  columns: Column[];
  cards: Card[];
}

export interface BoardSummary extends Board {
  cardCount: number;
  onlineCount: number;
  columnCounts: Record<ColumnTitle, number>;
}

export interface SyncBoardDataSchema {
  boards: Board[];
  columns: Column[];
  cards: Card[];
}

export type BoardStreamEvent =
  | {
      type: 'board_updated';
      board: Board;
      columns: Column[];
      cards: Card[];
      activity: ActivityEvent | null;
    }
  | {
      type: 'presence_updated';
      users: PresenceUser[];
    };

'use client';

import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react';
import { getInitials } from '@/lib/identity';
import type { Card, Column, PresenceUser, Priority } from '@/types/board';

interface KanbanCardProps {
  card: Card;
  prevColumn: Column | null;
  nextColumn: Column | null;
  isDragging: boolean;
  activeViewers: PresenceUser[];
  onOpen: (card: Card) => void;
  onMoveStep: (card: Card, targetColumnId: string) => void;
  onHoverChange: (cardId: string | null) => void;
  onDragStart: (event: React.DragEvent<HTMLDivElement>, card: Card) => void;
  onDragEnd: () => void;
  onCardDragOver: (
    event: React.DragEvent<HTMLDivElement>,
    card: Card
  ) => void;
}

const PRIORITY_STYLES: Record<
  Priority,
  { label: string; badge: string; dot: string }
> = {
  high: {
    label: 'High',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
    dot: 'bg-rose-500',
  },
  medium: {
    label: 'Medium',
    badge: 'border-amber-200 bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
  },
  low: {
    label: 'Low',
    badge: 'border-sky-200 bg-sky-50 text-sky-700',
    dot: 'bg-sky-500',
  },
};

export function KanbanCard({
  card,
  prevColumn,
  nextColumn,
  isDragging,
  activeViewers,
  onOpen,
  onMoveStep,
  onHoverChange,
  onDragStart,
  onDragEnd,
  onCardDragOver,
}: KanbanCardProps) {
  const priorityStyle = PRIORITY_STYLES[card.priority] ?? PRIORITY_STYLES.medium;
  const primaryViewer = activeViewers[0] ?? null;

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, card)}
      onDragEnd={onDragEnd}
      onDragOver={(e) => onCardDragOver(e, card)}
      onMouseEnter={() => onHoverChange(card.id)}
      onMouseLeave={() => onHoverChange(null)}
      onClick={() => onOpen(card)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(card);
        }
      }}
      style={
        primaryViewer
          ? {
              borderColor: primaryViewer.avatarColor,
              boxShadow: `0 0 0 2px ${primaryViewer.avatarColor}28`,
            }
          : undefined
      }
      className={`group relative cursor-grab rounded-xl border bg-white p-3.5 shadow-xs transition active:cursor-grabbing ${
        isDragging
          ? 'scale-[0.98] border-indigo-300 opacity-45 shadow-none'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      {/* Live Active Viewer Pill */}
      {activeViewers.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {activeViewers.map((viewer) => (
            <span
              key={viewer.sessionId}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
              style={{ backgroundColor: viewer.avatarColor }}
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              {viewer.displayName} active
            </span>
          ))}
        </div>
      )}

      {/* Top Row: Priority + Drag Handle */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${priorityStyle.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`} />
          {priorityStyle.label}
        </span>

        <GripVertical
          className="h-4 w-4 text-slate-300 opacity-0 transition group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>

      {/* Title & Description */}
      <h3 className="mt-2 text-sm font-semibold leading-snug text-slate-900">
        {card.title}
      </h3>

      {card.description && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {card.description}
        </p>
      )}

      {/* Footer: Assignee + Accessible Move Left/Right */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
            style={{ backgroundColor: card.assignee_color || '#6366f1' }}
          >
            {getInitials(card.assignee_name || 'U')}
          </span>
          <span className="truncate text-xs font-medium text-slate-600">
            {card.assignee_name || 'Unassigned'}
          </span>
        </div>

        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            disabled={!prevColumn}
            onClick={() => prevColumn && onMoveStep(card, prevColumn.id)}
            aria-label={
              prevColumn
                ? `Move "${card.title}" to ${prevColumn.title}`
                : 'Already in first column'
            }
            title={
              prevColumn
                ? `Move left to ${prevColumn.title}`
                : 'First column'
            }
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={!nextColumn}
            onClick={() => nextColumn && onMoveStep(card, nextColumn.id)}
            aria-label={
              nextColumn
                ? `Move "${card.title}" to ${nextColumn.title}`
                : 'Already in last column'
            }
            title={
              nextColumn
                ? `Move right to ${nextColumn.title}`
                : 'Last column'
            }
            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Trash2, Users, X } from 'lucide-react';
import type { Card, Column, PresenceUser, Priority } from '@/types/board';

interface CardModalProps {
  card: Card;
  columns: Column[];
  otherViewers: PresenceUser[];
  onlineUsers: PresenceUser[];
  onClose: () => void;
  onSave: (
    cardId: string,
    updates: {
      title: string;
      description: string;
      priority: Priority;
      assignee_name: string;
      column_id: string;
    }
  ) => Promise<void>;
  onDelete: (cardId: string) => Promise<void>;
}

const PRIORITIES: { value: Priority; label: string; style: string }[] = [
  {
    value: 'low',
    label: 'Low',
    style: 'border-sky-300 bg-sky-50 text-sky-800',
  },
  {
    value: 'medium',
    label: 'Medium',
    style: 'border-amber-300 bg-amber-50 text-amber-800',
  },
  {
    value: 'high',
    label: 'High',
    style: 'border-rose-300 bg-rose-50 text-rose-800',
  },
];

export function CardModal({
  card,
  columns,
  otherViewers,
  onlineUsers,
  onClose,
  onSave,
  onDelete,
}: CardModalProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [priority, setPriority] = useState<Priority>(card.priority);
  const [assigneeName, setAssigneeName] = useState(card.assignee_name);
  const [columnId, setColumnId] = useState(card.column_id);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Card title cannot be empty.');
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      await onSave(card.id, {
        title: trimmedTitle,
        description: description.trim(),
        priority,
        assignee_name: assigneeName.trim() || 'Unassigned',
        column_id: columnId,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save card changes.'
      );
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setIsSaving(true);
    try {
      await onDelete(card.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete card.');
      setIsSaving(false);
    }
  };

  const uniqueQuickAssignees = Array.from(
    new Set(
      onlineUsers
        .map((u) => u.displayName)
        .filter((name) => name && name !== 'Unassigned')
    )
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">
              {card.id}
            </span>
            <h2
              id="card-modal-title"
              className="text-sm font-semibold text-slate-700"
            >
              Edit Task Card
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close card modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Co-Viewer Banner */}
        {otherViewers.length > 0 && (
          <div className="flex items-center gap-2 border-b border-indigo-100 bg-indigo-50/80 px-6 py-2.5 text-xs font-medium text-indigo-800">
            <Users className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <div className="flex flex-wrap items-center gap-1.5">
              {otherViewers.map((viewer) => (
                <span
                  key={viewer.sessionId}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold shadow-2xs"
                >
                  <span
                    className="h-2 w-2 animate-pulse rounded-full"
                    style={{ backgroundColor: viewer.avatarColor }}
                  />
                  {viewer.displayName}
                </span>
              ))}
              <span>
                {otherViewers.length === 1
                  ? 'is currently viewing this card'
                  : 'are currently viewing this card'}
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="card-title-field"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Title
            </label>
            <input
              id="card-title-field"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
            />
          </div>

          <div>
            <label
              htmlFor="card-desc-field"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Description
            </label>
            <textarea
              id="card-desc-field"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria, links, or context..."
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Priority
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {PRIORITIES.map((option) => {
                  const active = priority === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPriority(option.value)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        active
                          ? `${option.style} ring-2 ring-indigo-500/20`
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="card-column-select"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Column
              </label>
              <select
                id="card-column-select"
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="card-assignee-field"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Assignee
            </label>
            <input
              id="card-assignee-field"
              type="text"
              maxLength={32}
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              placeholder="Assignee name"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
            />
            {uniqueQuickAssignees.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Online:</span>
                {uniqueQuickAssignees.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setAssigneeName(name)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleDelete}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                confirmDelete
                  ? 'bg-rose-600 text-white hover:bg-rose-500'
                  : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete ? 'Confirm Delete' : 'Delete Card'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

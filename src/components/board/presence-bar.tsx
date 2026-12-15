'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  Kanban,
  Pencil,
  X,
} from 'lucide-react';
import { AVATAR_COLORS, getInitials, type TabIdentity } from '@/lib/identity';
import type { Card, PresenceUser } from '@/types/board';

interface PresenceBarProps {
  boardId: string;
  boardTitle: string;
  identity: TabIdentity | null;
  users: PresenceUser[];
  cards: Card[];
  connectionState: 'connecting' | 'live' | 'reconnecting';
  onUpdateIdentity: (nextName: string, nextColor: string) => Promise<void>;
}

export function PresenceBar({
  boardId,
  boardTitle,
  identity,
  users,
  cards,
  connectionState,
  onUpdateIdentity,
}: PresenceBarProps) {
  const [copied, setCopied] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftColor, setDraftColor] = useState<string>(AVATAR_COLORS[0]);
  const [isSavingIdentity, setIsSavingIdentity] = useState(false);

  const cardTitleById = new Map(cards.map((c) => [c.id, c.title]));

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this board link:', url);
    }
  };

  const startEditing = () => {
    if (!identity) return;
    setDraftName(identity.displayName);
    setDraftColor(identity.avatarColor);
    setIsEditingName(true);
  };

  const handleSaveName = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = draftName.trim();
    if (!cleaned) return;
    setIsSavingIdentity(true);
    try {
      await onUpdateIdentity(cleaned, draftColor);
      setIsEditingName(false);
    } finally {
      setIsSavingIdentity(false);
    }
  };

  // Put self first in avatar stack, then others sorted alphabetically
  const sortedUsers = [...users].sort((a, b) => {
    if (identity && a.sessionId === identity.sessionId) return -1;
    if (identity && b.sessionId === identity.sessionId) return 1;
    return a.displayName.localeCompare(b.displayName);
  });

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Back to Lobby + Board Title */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            title="Back to all boards"
            aria-label="Back to all boards"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="flex min-w-0 items-center gap-2.5">
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white sm:flex">
              <Kanban className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-950 sm:text-lg">
                  {boardTitle}
                </h1>
                <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500 md:inline-block">
                  /board/{boardId}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Indicator, Online Avatars, Editable Name Badge, Copy Board Link */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Live SSE Connection Indicator */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              connectionState === 'live'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
            title={
              connectionState === 'live'
                ? 'Connected to real-time SSE stream'
                : 'Connecting to real-time stream'
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connectionState === 'live'
                  ? 'animate-pulse bg-emerald-500'
                  : 'animate-ping bg-amber-500'
              }`}
            />
            <span>
              {connectionState === 'live'
                ? 'Live'
                : connectionState === 'reconnecting'
                  ? 'Reconnecting'
                  : 'Connecting'}
            </span>
          </div>

          {/* Active Online User Avatars */}
          {sortedUsers.length > 0 && (
            <div
              className="flex items-center -space-x-2"
              aria-label={`${sortedUsers.length} online collaborators`}
            >
              {sortedUsers.slice(0, 6).map((user) => {
                const isSelf = identity?.sessionId === user.sessionId;
                const activeTitle = user.activeCardId
                  ? cardTitleById.get(user.activeCardId)
                  : undefined;

                const tooltip = `${user.displayName}${isSelf ? ' (You)' : ''}${
                  activeTitle ? ` · Viewing "${activeTitle}"` : ''
                }`;

                return (
                  <div
                    key={user.sessionId}
                    title={tooltip}
                    className="relative flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-xs ring-2 ring-white transition hover:z-10 hover:scale-105"
                    style={{
                      backgroundColor: user.avatarColor,
                      boxShadow: `0 0 0 2px #ffffff, 0 0 0 4px ${user.avatarColor}40`,
                    }}
                  >
                    {getInitials(user.displayName)}
                    {user.activeCardId && !isSelf && (
                      <span
                        className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
              {sortedUsers.length > 6 && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-700 ring-2 ring-white">
                  +{sortedUsers.length - 6}
                </div>
              )}
            </div>
          )}

          {/* Editable Display Name Badge */}
          {identity && !isEditingName && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white"
              title="Click to edit your display name and badge color"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: identity.avatarColor }}
              />
              <span className="max-w-[110px] truncate">
                {identity.displayName}
              </span>
              <Pencil className="h-3 w-3 text-slate-400" />
            </button>
          )}

          {identity && isEditingName && (
            <form
              onSubmit={handleSaveName}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-2 py-1 shadow-sm"
            >
              <div className="flex items-center gap-1">
                {AVATAR_COLORS.slice(0, 6).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setDraftColor(color)}
                    className={`h-4 w-4 rounded-full transition ${
                      draftColor === color
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-1'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
              <input
                type="text"
                autoFocus
                maxLength={28}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsEditingName(false);
                  }
                }}
                placeholder="Your name"
                className="w-24 border-l border-slate-200 pl-2 text-xs font-medium text-slate-900 outline-none"
              />
              <button
                type="submit"
                disabled={isSavingIdentity || !draftName.trim()}
                className="rounded-md bg-indigo-600 p-1 text-white transition hover:bg-indigo-500 disabled:opacity-50"
                aria-label="Save display name"
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsEditingName(false)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Cancel editing display name"
              >
                <X className="h-3 w-3" />
              </button>
            </form>
          )}

          {/* One-Click Copy Board Link */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.99]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Board Link
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

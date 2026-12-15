'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Copy,
  Kanban,
  Layers,
  Plus,
  Radio,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/time';
import type { BoardSummary } from '@/types/board';

interface LobbyClientProps {
  initialBoards: BoardSummary[];
}

function previewSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return slug || 'my-board';
}

export function LobbyClient({ initialBoards }: LobbyClientProps) {
  const router = useRouter();
  const [boards, setBoards] = useState<BoardSummary[]>(initialBoards);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedBoardId, setCopiedBoardId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const immediate = setTimeout(() => setNowMs(Date.now()), 0);
    const interval = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, []);

  const demoBoard =
    boards.find((b) => b.id === 'product-launch-q1') ?? boards[0] ?? null;

  const handleCopyBoardLink = async (boardId: string) => {
    const url = `${window.location.origin}/board/${boardId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBoardId(boardId);
      setTimeout(() => {
        setCopiedBoardId((prev) => (prev === boardId ? null : prev));
      }, 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      window.prompt('Copy this board URL:', url);
    }
  };

  const handleCreateBoard = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a board title.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: trimmedTitle,
          slug: customSlug.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });

      const payload = (await response.json()) as {
        board?: BoardSummary;
        error?: string;
      };

      if (!response.ok || !payload.board) {
        setError(payload.error ?? 'Could not create board.');
        setIsSubmitting(false);
        return;
      }

      const createdId = payload.board.id;
      setIsModalOpen(false);
      setTitle('');
      setCustomSlug('');
      setDescription('');

      // Refresh lobby list in background and navigate into the new board
      fetch('/api/boards')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { boards?: BoardSummary[] } | null) => {
          if (data?.boards) setBoards(data.boards);
        })
        .catch(() => undefined);

      router.push(`/board/${createdId}`);
    } catch {
      setError('Network error while creating board.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <Kanban className="h-5 w-5" />
            </span>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-950">
                SyncBoard
              </span>
              <span className="ml-2 hidden rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline-flex">
                Zero-Config Live Sync
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            {demoBoard && (
              <Link
                href={`/board/${demoBoard.id}`}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
              >
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Open Demo Board
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Create New Board
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Hero / Quick Launch Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                Real-Time Multiplayer Kanban · Local JSON + SSE
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Collaborate on tasks in real time, zero setup required.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Jump straight into a shared Kanban board, drag cards across
                columns, see live collaborator avatars and active card rings,
                and persist every change atomically to{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                  data/syncboard.json
                </code>
                .
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              {demoBoard && (
                <Link
                  href={`/board/${demoBoard.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Launch &ldquo;{demoBoard.title}&rdquo;
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
                New Board
              </button>
            </div>
          </div>
        </section>

        {/* Board Switcher Section */}
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Your Boards
              </h2>
              <p className="text-sm text-slate-500">
                Select any board to enter the live canvas or copy its link to
                test multiplayer in a second tab.
              </p>
            </div>
            <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700">
              {boards.length} {boards.length === 1 ? 'board' : 'boards'}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => {
              const doneCount = board.columnCounts.Done ?? 0;
              const progressPct =
                board.cardCount > 0
                  ? Math.round((doneCount / board.cardCount) * 100)
                  : 0;
              const isCopied = copiedBoardId === board.id;

              return (
                <div
                  key={board.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/board/${board.id}`}
                          className="block truncate text-base font-semibold text-slate-950 transition group-hover:text-indigo-600"
                        >
                          {board.title}
                        </Link>
                        <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                          /board/{board.id}
                        </p>
                      </div>

                      {board.onlineCount > 0 ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                          {board.onlineCount} online
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                          <Users className="h-3 w-3" />
                          0 online
                        </span>
                      )}
                    </div>

                    <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-slate-600">
                      {board.description ||
                        'Collaborative 4-column Kanban board with live drag-and-drop sync.'}
                    </p>

                    {/* Column Breakdown & Progress */}
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" />
                          {board.cardCount}{' '}
                          {board.cardCount === 1 ? 'card' : 'cards'}
                        </span>
                        <span>{progressPct}% done</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[11px]">
                        <div className="rounded-lg bg-slate-50 px-1.5 py-1">
                          <div className="font-semibold text-slate-700">
                            {board.columnCounts.Backlog}
                          </div>
                          <div className="truncate text-slate-400">Backlog</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-1.5 py-1">
                          <div className="font-semibold text-slate-700">
                            {board.columnCounts['In Progress']}
                          </div>
                          <div className="truncate text-slate-400">Active</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-1.5 py-1">
                          <div className="font-semibold text-slate-700">
                            {board.columnCounts.Review}
                          </div>
                          <div className="truncate text-slate-400">Review</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-1.5 py-1">
                          <div className="font-semibold text-emerald-700">
                            {board.columnCounts.Done}
                          </div>
                          <div className="truncate text-slate-400">Done</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <span
                      className="text-xs text-slate-400"
                      suppressHydrationWarning
                    >
                      Updated{' '}
                      {nowMs !== null
                        ? formatRelativeTime(board.updated_at, nowMs)
                        : 'recently'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyBoardLink(board.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                        title="Copy shareable board link"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </>
                        )}
                      </button>

                      <Link
                        href={`/board/${board.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Create Board Tile */}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsModalOpen(true);
              }}
              className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 p-6 text-center transition hover:border-indigo-300 hover:bg-indigo-50/30"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-semibold text-slate-900">
                Create New Board
              </span>
              <span className="mt-1 max-w-[220px] text-xs text-slate-500">
                Start a fresh 4-column board with a short shareable URL.
              </span>
            </button>
          </div>
        </section>
      </main>

      {/* Create New Board Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-board-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) {
              setIsModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="create-board-title"
                className="text-lg font-semibold text-slate-950"
              >
                Create New Board
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBoard} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="board-title-input"
                  className="block text-sm font-medium text-slate-700"
                >
                  Board Title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="board-title-input"
                  type="text"
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Alpha Team Sprint"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </div>

              <div>
                <label
                  htmlFor="board-slug-input"
                  className="block text-sm font-medium text-slate-700"
                >
                  Shareable Slug{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-slate-50 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-3 focus-within:ring-indigo-500/15">
                  <span className="pl-3.5 font-mono text-xs text-slate-400">
                    /board/
                  </span>
                  <input
                    id="board-slug-input"
                    type="text"
                    value={customSlug}
                    onChange={(e) => setCustomSlug(e.target.value)}
                    placeholder={previewSlug(title)}
                    className="w-full bg-transparent px-1.5 py-2.5 font-mono text-sm text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="board-desc-input"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="board-desc-input"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this board tracking?"
                  className="mt-1.5 w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {isSubmitting ? 'Creating...' : 'Create Board'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

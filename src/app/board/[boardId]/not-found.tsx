import Link from 'next/link';
import { ArrowLeft, Kanban } from 'lucide-react';

export default function BoardNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Kanban className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
        Board not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        This board doesn&apos;t exist yet or may have been removed from{' '}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
          data/syncboard.json
        </code>
        .
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Board Lobby
      </Link>
    </div>
  );
}

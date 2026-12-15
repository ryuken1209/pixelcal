'use client';

import { useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { formatRelativeTime } from '@/lib/time';
import type { ActivityEvent } from '@/types/board';

interface ActivityFeedProps {
  events: ActivityEvent[];
}

export function ActivityFeed({ events }: ActivityFeedProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  const [dismissedToastId, setDismissedToastId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const topEvent = events[0] ?? null;
  const shouldShowToast =
    !isExpanded &&
    topEvent !== null &&
    events.length > seenCount &&
    dismissedToastId !== topEvent.id;

  useEffect(() => {
    if (!shouldShowToast || !topEvent) return;
    const id = topEvent.id;
    const timer = setTimeout(() => {
      setDismissedToastId(id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [shouldShowToast, topEvent]);

  const unreadCount = isExpanded
    ? 0
    : Math.max(0, events.length - seenCount);

  return (
    <div className="fixed right-4 bottom-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col items-end gap-2">
      {/* Floating Toast Preview when Collapsed */}
      {shouldShowToast && topEvent && (
        <div className="w-full rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
          <div className="flex items-start gap-2.5">
            <span
              className="mt-1 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: topEvent.actorColor }}
            />
            <p className="text-xs leading-snug text-slate-700">
              {topEvent.message}
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Activity Feed Card */}
      <div className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            const next = !isExpanded;
            setIsExpanded(next);
            setSeenCount(events.length);
            if (!next && topEvent) {
              setDismissedToastId(topEvent.id);
            }
          }}
          className="flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-slate-50"
        >
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-indigo-600" />
            <span className="text-xs font-semibold text-slate-800">
              Live Activity
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {isExpanded && (
          <div className="max-h-56 overflow-y-auto border-t border-slate-100 px-3 py-2">
            {events.length === 0 ? (
              <p className="px-1 py-3 text-center text-xs text-slate-400">
                Real-time card moves and edits appear here.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {events.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition hover:bg-slate-50"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.actorColor }}
                      />
                      <span className="leading-snug text-slate-700">
                        {item.message}
                      </span>
                    </div>
                    <span
                      className="shrink-0 text-[10px] text-slate-400"
                      suppressHydrationWarning
                    >
                      {formatRelativeTime(item.timestamp, nowMs)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

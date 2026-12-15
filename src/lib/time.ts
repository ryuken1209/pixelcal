export function formatRelativeTime(isoString: string, nowMs?: number): string {
  const target = new Date(isoString).getTime();
  if (Number.isNaN(target)) return 'just now';

  const now = nowMs ?? Date.now();
  const diffSec = Math.max(0, Math.floor((now - target) / 1000));

  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;

  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

import { getTodayParts } from '@/lib/calendar-utils';
import { PixelCalWorkspace } from '@/components/calendar/pixel-cal-workspace';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const today = getTodayParts();

  return (
    <PixelCalWorkspace
      initialYear={today.year}
      initialMonthIndex={today.monthIndex}
      initialTodayIso={today.iso}
    />
  );
}

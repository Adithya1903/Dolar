import { format, isToday, isYesterday, differenceInMinutes, differenceInHours } from 'date-fns';

export function formatRelative(ts: number): string {
  const d = new Date(ts);
  const now = Date.now();
  const mins = differenceInMinutes(now, d);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (isToday(d)) {
    const hrs = differenceInHours(now, d);
    return `${hrs}h ago`;
  }
  if (isYesterday(d)) return `Yesterday at ${format(d, 'h:mm a')}`;
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return format(d, sameYear ? 'MMM d' : 'MMM d, yyyy');
}

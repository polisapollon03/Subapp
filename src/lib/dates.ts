// Pure date helpers. Dates are stored as local calendar days ("YYYY-MM-DD")
// so that time zones and daylight saving never shift a renewal by a day.

export type Cycle = 'weekly' | 'monthly' | 'yearly';

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISODate(new Date());
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Adds months, landing on `anchorDay` (clamped to the month's length). */
export function addMonths(iso: string, n: number, anchorDay: number): string {
  const d = parseISODate(iso);
  const total = d.getMonth() + n;
  const year = d.getFullYear() + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const day = Math.min(anchorDay, daysInMonth(year, month));
  return toISODate(new Date(year, month, day));
}

export function addCycle(iso: string, cycle: Cycle, anchorDay: number): string {
  switch (cycle) {
    case 'weekly':
      return addDays(iso, 7);
    case 'monthly':
      return addMonths(iso, 1, anchorDay);
    case 'yearly':
      return addMonths(iso, 12, anchorDay);
  }
}

/** Moves a renewal date forward by whole cycles until it is today or later. */
export function rollForward(
  iso: string,
  cycle: Cycle,
  anchorDay: number,
  todayIso: string = today(),
): string {
  let next = iso;
  // Guard against corrupt data causing an endless loop.
  for (let i = 0; next < todayIso && i < 5000; i++) {
    next = addCycle(next, cycle, anchorDay);
  }
  return next;
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = parseISODate(from);
  const b = parseISODate(to);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function relativeLabel(iso: string, todayIso: string = today()): string {
  const n = daysBetween(todayIso, iso);
  if (n < 0) return `${-n} day${n === -1 ? '' : 's'} ago`;
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 7) return `In ${n} days`;
  if (n < 14) return 'In 1 week';
  if (n < 60) return `In ${Math.round(n / 7)} weeks`;
  return `In ${Math.round(n / 30)} months`;
}

export function formatDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

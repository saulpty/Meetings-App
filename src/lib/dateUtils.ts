/** Safely parse any Postgres date/timestamp to a JS Date, avoiding Invalid Date */
export function parsePgDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  // Postgres may return "2026-04-30" or "2026-04-30T00:00:00.000Z"
  const s = raw.trim();
  // If it already has time info, parse directly
  if (s.includes('T') || s.includes(' ')) return new Date(s);
  // Plain date string — append noon UTC to avoid timezone shifts
  return new Date(s + 'T12:00:00.000Z');
}

export function formatMeetingDate(raw: string | null | undefined): string {
  const d = parsePgDate(raw);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortDate(raw: string | null | undefined): string {
  const d = parsePgDate(raw);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export interface DateRangeValue {
  from: string;
  to: string;
}

export const DATE_PICKER_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const DATE_RANGE_PRESETS = [
  { label: 'All Dates', arg: 'all' as const },
  { label: 'Today', arg: 0 },
  { label: 'Last 7d', arg: 7 },
  { label: 'This Month', arg: 'month' as const },
  { label: 'Last 90d', arg: 90 },
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatReadableDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function buildCalendarCells(viewDate: Date) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ iso: string | null; day: number | null }> = [];
  for (let i = 0; i < firstDay; i++) cells.push({ iso: null, day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ iso: toIsoDate(new Date(year, month, d)), day: d });
  }
  return cells;
}

export function resolveDatePreset(daysBack: number | 'all' | 'month'): DateRangeValue {
  if (daysBack === 'all') return { from: '', to: '' };
  const end = new Date();
  let start = new Date();
  if (daysBack === 'month') {
    start = new Date(end.getFullYear(), end.getMonth(), 1);
  } else {
    start.setDate(end.getDate() - daysBack);
  }
  return { from: toIsoDate(start), to: toIsoDate(end) };
}

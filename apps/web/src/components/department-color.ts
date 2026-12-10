/** Dark backgrounds, so the white greeting stays readable on all of them. */
const COLORS = [
  'bg-nav',
  'bg-emerald-900',
  'bg-violet-900',
  'bg-rose-900',
  'bg-cyan-900',
  'bg-amber-900',
  'bg-fuchsia-900',
  'bg-slate-700',
];

/**
 * Background that identifies a department: the same one every time, different for each
 * until the palette runs out. People without department get the default.
 */
export function departmentColor(departmentId: number | undefined): string {
  // Ids start at 1.
  return COLORS[((departmentId ?? 1) - 1) % COLORS.length] ?? 'bg-nav';
}

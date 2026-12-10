// The one place that says how much a mini-job may earn in a month. The limit
// changes every year with the minimum wage. Add one row each year, and keep in
// step with the frontend's lib/mini-job.ts.
const MINI_JOB_LIMITS_EUROS: Readonly<Record<number, number>> = {
  2025: 556,
  2026: 603,
  2027: 633,
};

const knownYears = Object.keys(MINI_JOB_LIMITS_EUROS)
  .map(Number)
  .sort((a, b) => a - b);

// The limit of a year. A year after the table uses the latest row and a year
// before it the first, so there is always an answer.
export function miniJobLimitFor(year: number): number {
  const first = knownYears[0] as number;
  const last = knownYears[knownYears.length - 1] as number;
  const known = Math.min(Math.max(year, first), last);
  const found = knownYears.filter((y) => y <= known).pop() as number;
  return MINI_JOB_LIMITS_EUROS[found] as number;
}

// The limit for a calendar date such as "2026-12-31".
export function miniJobLimitOn(date: string): number {
  return miniJobLimitFor(Number(date.slice(0, 4)));
}

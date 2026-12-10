// The monthly earnings limit of a mini-job, in euros. It changes every year
// with the minimum wage: add one row each year, and keep in step with the
// backend's lib/mini-job-limit.ts (the Summary asks the API for the figure it
// warns against; this is for places that name the limit without a Summary).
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

const wholeEuro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

// "limit €603 a month", for next to a mini-job's name. It is the limit of the
// given year, this year unless told otherwise.
export function miniJobLimitLabel(year = new Date().getFullYear()): string {
  return `limit ${wholeEuro.format(miniJobLimitFor(year))} a month`;
}

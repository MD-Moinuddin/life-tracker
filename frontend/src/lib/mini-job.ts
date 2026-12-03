// The monthly earnings limit of a mini-job, in euros. The Summary asks the API
// for the figure it warns against (backend summary.service); this is the same
// number for places that name the limit without a Summary, so change both
// together.
export const MINI_JOB_MONTHLY_LIMIT_EUROS = 540;

const wholeEuro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

// "limit €540 a month", for next to a mini-job's name.
export function miniJobLimitLabel(): string {
  return `limit ${wholeEuro.format(MINI_JOB_MONTHLY_LIMIT_EUROS)} a month`;
}

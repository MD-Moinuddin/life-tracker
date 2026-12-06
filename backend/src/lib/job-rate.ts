// The one place that says which hourly rate a day is paid at. Keep in step
// with the frontend's lib/job-rate.ts.

// Every job's first rate starts here, so a lookup always finds a rate.
export const RATE_FROM_START = "2000-01-01";

export interface RateEntry {
  hourlyRate: string;
  validFrom: string;
}

// The rate with the latest `validFrom` on or before `date`. A date before the
// earliest entry gets the earliest rate.
export function rateOn(rates: readonly RateEntry[], date: string): string {
  const sorted = [...rates].sort((a, b) =>
    a.validFrom.localeCompare(b.validFrom),
  );
  const first = sorted[0];
  if (!first) {
    throw new Error("A job always has at least one rate");
  }
  let found = first;
  for (const entry of sorted) {
    if (entry.validFrom <= date) {
      found = entry;
    }
  }
  return found.hourlyRate;
}

// Today as a calendar date. It is the server's UTC date, so around midnight in
// Germany the "current" rate can lag by one to two hours; prices of shifts and
// leave never use it.
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface RateRow {
  id: string;
  hourlyRate: { toFixed(digits: number): string };
  validFrom: Date;
}

// A @db.Date value is UTC midnight, so its UTC date part is the calendar date.
export function toRateResponse(row: RateRow) {
  return {
    id: row.id,
    hourlyRate: row.hourlyRate.toFixed(2),
    validFrom: row.validFrom.toISOString().slice(0, 10),
  };
}

export function toRateResponses(rows: readonly RateRow[]) {
  return rows
    .map(toRateResponse)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom));
}

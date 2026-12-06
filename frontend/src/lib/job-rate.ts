import { addDays } from "./dates";

// Which hourly rate a day is paid at. Keep in step with the backend's
// lib/job-rate.ts.

// Every job's first rate is valid from here, so a lookup always finds one.
export const RATE_FROM_START = "2000-01-01";

export interface JobRate {
  id: string;
  hourlyRate: string;
  validFrom: string;
}

// The entry with the latest `validFrom` on or before `date`. A date before the
// earliest entry gets the earliest entry.
export function rateEntryOn<T extends { validFrom: string }>(
  rates: readonly T[],
  date: string,
): T {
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
  return found;
}

export function rateOn(
  rates: readonly { hourlyRate: string; validFrom: string }[],
  date: string,
): string {
  return rateEntryOn(rates, date).hourlyRate;
}

// The newest rate, also when it starts in the future (for a form without a
// date yet).
export function latestRate(
  rates: readonly { hourlyRate: string; validFrom: string }[],
): string {
  return rateOn(rates, "9999-12-31");
}

export type RatePeriodStatus = "past" | "current" | "upcoming";

export interface RatePeriod<T> {
  rate: T;
  // The first day the rate applies, and the last (null while no later rate
  // follows it).
  from: string;
  until: string | null;
  // In effect `today`, already replaced by a later rate, or not started yet.
  status: RatePeriodStatus;
  // Days from `today` until an upcoming rate starts (0 for the others).
  daysUntil: number;
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (new Date(`${to}T00:00:00Z`).getTime() -
      new Date(`${from}T00:00:00Z`).getTime()) /
      86_400_000,
  );
}

// Every rate with the days it covers, oldest first: each rate runs until the
// day before the next one starts.
export function ratePeriods<T extends { validFrom: string }>(
  rates: readonly T[],
  today: string,
): RatePeriod<T>[] {
  const sorted = [...rates].sort((a, b) =>
    a.validFrom.localeCompare(b.validFrom),
  );
  const inEffect = sorted.length > 0 ? rateEntryOn(sorted, today) : undefined;
  return sorted.map((rate, index) => {
    const next = sorted[index + 1];
    const upcoming = rate.validFrom > today;
    return {
      rate,
      from: rate.validFrom,
      until: next ? addDays(next.validFrom, -1) : null,
      status: upcoming ? "upcoming" : rate === inEffect ? "current" : "past",
      daysUntil: upcoming ? daysBetween(today, rate.validFrom) : 0,
    };
  });
}

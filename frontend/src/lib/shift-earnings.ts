import { formatEuro } from "./money";

export function rateCentsOf(hourlyRate: string): number {
  return Math.round(Number(hourlyRate) * 100);
}

// What `minutes` at `hourlyRate` are worth, in cent-minutes (cents times
// minutes). Add these up per job and call centsOf once: the app's one
// rounding, the same as the backend's Summary.
export function priceOf(hourlyRate: string, minutes: number): number {
  return rateCentsOf(hourlyRate) * minutes;
}

// Cent-minutes to whole cents: divided by 60, rounded half up.
export function centsOf(price: number): number {
  return Math.round(price / 60);
}

// One shift, at the rate of its own date.
export function shiftEarningsCents(shift: {
  hourlyRate: string;
  workedMinutes: number;
}): number {
  return centsOf(priceOf(shift.hourlyRate, shift.workedMinutes));
}

export function formatCents(cents: number): string {
  return formatEuro((cents / 100).toFixed(2));
}

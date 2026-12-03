import type { Shift } from "./shifts-api";
import { totalsOf } from "./shift-groups";

// `now` is a local "YYYY-MM-DDTHH:mm" (see localNow). Both sides are written
// the same way, so comparing them as text compares the times.
export function hasFinished(
  shift: Pick<Shift, "endDate" | "endTime">,
  now: string,
): boolean {
  return `${shift.endDate}T${shift.endTime}` <= now;
}

export interface WeekFigures {
  shiftCount: number;
  finishedMinutes: number;
  totalMinutes: number;
  earnedCents: number;
  stillToComeCents: number;
  totalCents: number;
}

// The week's worked shifts in the Summary's words: earned so far (finished),
// still to come (not finished yet) and the total planned. Each money figure is
// rounded once per job (see totalsOf), and still to come is the total minus
// what is earned, so the three always add up. Paid leave is not included.
export function weekFigures(shifts: Shift[], now: string): WeekFigures {
  const earned = totalsOf(shifts.filter((shift) => hasFinished(shift, now)));
  const total = totalsOf(shifts);
  return {
    shiftCount: shifts.length,
    finishedMinutes: earned.minutes,
    totalMinutes: total.minutes,
    earnedCents: earned.cents,
    stillToComeCents: total.cents - earned.cents,
    totalCents: total.cents,
  };
}

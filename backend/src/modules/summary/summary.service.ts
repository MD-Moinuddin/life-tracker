import { Prisma } from "../../generated/prisma/client";
import { rateOn } from "../../lib/job-rate";
import { countedDays, daysInRange } from "../../lib/leave-days";
import { miniJobLimitOn } from "../../lib/mini-job-limit";
import { periodBounds } from "../../lib/period";
import { listLeaveInRange } from "../leave/leave.service";
import type { LeaveResponse } from "../leave/leave.service";
import { listShiftsInRange } from "../shifts/shift.service";
import type { SummaryQuery } from "./summary.schema";

type ShiftResponse = Awaited<ReturnType<typeof listShiftsInRange>>[number];
type JobResponse = ShiftResponse["job"];

interface JobTotals {
  jobId: string;
  name: string;
  type: string;
  // The rate on the latest day priced in the period, and that day.
  hourlyRate: string;
  rateDay: string;
  earnedMinutes: number;
  plannedMinutes: number;
  leaveEarnedMinutes: number;
  leavePlannedMinutes: number;
  // The exact sum of rate x minutes (not yet divided by 60 or rounded).
  earnedValue: Prisma.Decimal;
  plannedValue: Prisma.Decimal;
  leaveEarnedValue: Prisma.Decimal;
  leavePlannedValue: Prisma.Decimal;
}

interface Period {
  from: string;
  to: string;
  now: string;
}

const ZERO = new Prisma.Decimal(0);

function valueOf(hourlyRate: string, minutes: number) {
  return new Prisma.Decimal(hourlyRate).mul(minutes);
}

function noteRate(totals: JobTotals, day: string, hourlyRate: string) {
  if (day >= totals.rateDay) {
    totals.rateDay = day;
    totals.hourlyRate = hourlyRate;
  }
}

// Worked minutes come from shifts and leave minutes from paid leave; the two
// are kept apart so the existing fields keep meaning "worked". Every day is
// priced with the rate of its own date.
function groupByJob(
  shifts: ShiftResponse[],
  leave: LeaveResponse[],
  { from, to, now }: Period,
): JobTotals[] {
  const byJob = new Map<string, JobTotals>();

  function rowFor(job: JobResponse) {
    let totals = byJob.get(job.id);
    if (!totals) {
      totals = {
        jobId: job.id,
        name: job.name,
        type: job.type,
        hourlyRate: job.hourlyRate,
        rateDay: "",
        earnedMinutes: 0,
        plannedMinutes: 0,
        leaveEarnedMinutes: 0,
        leavePlannedMinutes: 0,
        earnedValue: ZERO,
        plannedValue: ZERO,
        leaveEarnedValue: ZERO,
        leavePlannedValue: ZERO,
      };
      byJob.set(job.id, totals);
    }
    return totals;
  }

  for (const shift of shifts) {
    const totals = rowFor(shift.job);
    const value = valueOf(shift.hourlyRate, shift.workedMinutes);
    noteRate(totals, shift.date, shift.hourlyRate);
    totals.plannedMinutes += shift.workedMinutes;
    totals.plannedValue = totals.plannedValue.plus(value);
    if (`${shift.endDate}T${shift.endTime}` <= now) {
      totals.earnedMinutes += shift.workedMinutes;
      totals.earnedValue = totals.earnedValue.plus(value);
    }
  }

  // A leave day is taken before today and planned from today on.
  const today = now.slice(0, 10);
  for (const entry of leave) {
    const days = daysInRange(
      countedDays(entry.startDate, entry.endDate, entry.weekdays),
      from,
      to,
    );
    if (days.length === 0) {
      continue;
    }
    const totals = rowFor(entry.job);
    for (const day of days) {
      const rate = rateOn(entry.job.rates, day);
      const value = valueOf(rate, entry.minutesPerDay);
      noteRate(totals, day, rate);
      totals.leavePlannedMinutes += entry.minutesPerDay;
      totals.leavePlannedValue = totals.leavePlannedValue.plus(value);
      if (day < today) {
        totals.leaveEarnedMinutes += entry.minutesPerDay;
        totals.leaveEarnedValue = totals.leaveEarnedValue.plus(value);
      }
    }
  }

  return [...byJob.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// The one rounding: the exact sum of rate x minutes, divided by 60, rounded
// half up to the cent.
function toAmount(value: Prisma.Decimal) {
  return value.div(60).toDecimalPlaces(2);
}

function sum(amounts: Prisma.Decimal[]) {
  return amounts.reduce(
    (total, amount) => total.plus(amount),
    new Prisma.Decimal(0),
  );
}

function sumMinutes(minutes: number[]) {
  return minutes.reduce((total, value) => total + value, 0);
}

export async function getSummary(
  userId: string,
  { range, date, now }: SummaryQuery,
) {
  const { from, to } = periodBounds(range, date);
  const [shifts, leave] = await Promise.all([
    listShiftsInRange(userId, { from, to }),
    listLeaveInRange(userId, { from, to }),
  ]);

  const rows = groupByJob(shifts, leave, { from, to, now }).map((job) => ({
    ...job,
    earnedAmount: toAmount(job.earnedValue),
    plannedAmount: toAmount(job.plannedValue),
    leaveEarnedAmount: toAmount(job.leaveEarnedValue),
    leavePlannedAmount: toAmount(job.leavePlannedValue),
  }));

  // Planned paid leave of mini-jobs counts towards the monthly limit.
  const miniJobPlanned = sum(
    rows
      .filter((row) => row.type === "mini_job")
      .map((row) => row.plannedAmount.plus(row.leavePlannedAmount)),
  );

  const miniJobLimit = new Prisma.Decimal(miniJobLimitOn(from));

  return {
    from,
    to,
    jobs: rows.map((row) => ({
      jobId: row.jobId,
      name: row.name,
      type: row.type,
      hourlyRate: row.hourlyRate,
      earnedMinutes: row.earnedMinutes,
      plannedMinutes: row.plannedMinutes,
      earnedAmount: row.earnedAmount.toFixed(2),
      plannedAmount: row.plannedAmount.toFixed(2),
      leave: {
        earnedMinutes: row.leaveEarnedMinutes,
        plannedMinutes: row.leavePlannedMinutes,
        earnedAmount: row.leaveEarnedAmount.toFixed(2),
        plannedAmount: row.leavePlannedAmount.toFixed(2),
      },
    })),
    totals: {
      earnedMinutes: sumMinutes(rows.map((row) => row.earnedMinutes)),
      plannedMinutes: sumMinutes(rows.map((row) => row.plannedMinutes)),
      earnedAmount: sum(rows.map((row) => row.earnedAmount)).toFixed(2),
      plannedAmount: sum(rows.map((row) => row.plannedAmount)).toFixed(2),
      leave: {
        earnedMinutes: sumMinutes(rows.map((row) => row.leaveEarnedMinutes)),
        plannedMinutes: sumMinutes(rows.map((row) => row.leavePlannedMinutes)),
        earnedAmount: sum(rows.map((row) => row.leaveEarnedAmount)).toFixed(2),
        plannedAmount: sum(rows.map((row) => row.leavePlannedAmount)).toFixed(
          2,
        ),
      },
    },
    miniJob:
      range === "month"
        ? {
            plannedAmount: miniJobPlanned.toFixed(2),
            threshold: miniJobLimit.toFixed(2),
            warning: miniJobPlanned.greaterThan(miniJobLimit),
          }
        : undefined,
  };
}

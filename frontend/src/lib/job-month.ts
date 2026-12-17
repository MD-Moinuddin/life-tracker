import type { Summary } from "./summary-api";

// An amount such as "408.00" in whole cents, so sums and differences are exact.
const toCents = (amount: string) => Math.round(Number(amount) * 100);

export interface JobMonthFigures {
  // Planned counts every shift of the month and the planned paid leave;
  // earned only what is already worked or taken.
  plannedCents: number;
  earnedCents: number;
}

// One job's figures in a month Summary. A job without shifts or leave in the
// month is not listed, and has none.
export function jobMonthFigures(
  summary: Summary,
  jobId: string,
): JobMonthFigures {
  const job = summary.jobs.find((candidate) => candidate.jobId === jobId);
  if (!job) {
    return { plannedCents: 0, earnedCents: 0 };
  }
  return {
    plannedCents: toCents(job.plannedAmount) + toCents(job.leave.plannedAmount),
    earnedCents: toCents(job.earnedAmount) + toCents(job.leave.earnedAmount),
  };
}

export interface MiniJobLimitFigures {
  // All mini-jobs together, as in the Summary: the limit is the person's.
  plannedCents: number;
  limitCents: number;
  // Never below zero; `isOver` says whether the limit is passed.
  leftCents: number;
  overCents: number;
  isOver: boolean;
}

// The month's planned mini-job earnings against the limit, or null when the
// Summary has no mini-job block (it is left out for a week).
export function miniJobLimitFigures(
  summary: Summary,
): MiniJobLimitFigures | null {
  const { miniJob } = summary;
  if (!miniJob) {
    return null;
  }
  const plannedCents = toCents(miniJob.plannedAmount);
  const limitCents = toCents(miniJob.threshold);
  return {
    plannedCents,
    limitCents,
    leftCents: Math.max(limitCents - plannedCents, 0),
    overCents: Math.max(plannedCents - limitCents, 0),
    isOver: miniJob.warning,
  };
}

import { describe, expect, it } from "vitest";
import { jobMonthFigures, miniJobLimitFigures } from "./job-month";
import type { Summary, SummaryJob } from "./summary-api";

const NO_LEAVE = {
  earnedMinutes: 0,
  plannedMinutes: 0,
  earnedAmount: "0.00",
  plannedAmount: "0.00",
};

function job(jobId: string, overrides: Partial<SummaryJob> = {}): SummaryJob {
  return {
    jobId,
    name: jobId,
    type: "mini_job",
    hourlyRate: "15.00",
    earnedMinutes: 0,
    plannedMinutes: 0,
    earnedAmount: "0.00",
    plannedAmount: "0.00",
    leave: NO_LEAVE,
    ...overrides,
  };
}

function summary(jobs: SummaryJob[], miniJob?: Summary["miniJob"]): Summary {
  return {
    from: "2026-12-01",
    to: "2026-12-31",
    jobs,
    totals: { ...job("x"), leave: NO_LEAVE },
    miniJob,
  };
}

describe("jobMonthFigures", () => {
  it("adds paid leave to the shifts, for planned and earned", () => {
    const figures = jobMonthFigures(
      summary([
        job("a", {
          plannedAmount: "400.10",
          earnedAmount: "136.00",
          leave: { ...NO_LEAVE, plannedAmount: "10.20", earnedAmount: "5.05" },
        }),
      ]),
      "a",
    );

    expect(figures).toEqual({ plannedCents: 41030, earnedCents: 14105 });
  });

  it("reads only the asked job", () => {
    const month = summary([
      job("a", { plannedAmount: "100.00" }),
      job("b", { plannedAmount: "200.00" }),
    ]);

    expect(jobMonthFigures(month, "b").plannedCents).toBe(20000);
  });

  it("has nothing for a job the month does not list", () => {
    expect(jobMonthFigures(summary([]), "a")).toEqual({
      plannedCents: 0,
      earnedCents: 0,
    });
  });
});

describe("miniJobLimitFigures", () => {
  it("says how much is left under the limit", () => {
    const figures = miniJobLimitFigures(
      summary([], {
        plannedAmount: "408.00",
        threshold: "603.00",
        warning: false,
      }),
    );

    expect(figures).toEqual({
      plannedCents: 40800,
      limitCents: 60300,
      leftCents: 19500,
      overCents: 0,
      isOver: false,
    });
  });

  it("says how far over the limit", () => {
    const figures = miniJobLimitFigures(
      summary([], {
        plannedAmount: "620.50",
        threshold: "603.00",
        warning: true,
      }),
    );

    expect(figures).toMatchObject({
      leftCents: 0,
      overCents: 1750,
      isOver: true,
    });
  });

  it("is null when the Summary has no mini-job block", () => {
    expect(miniJobLimitFigures(summary([]))).toBeNull();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { listLeaveInRange } from "../leave/leave.service";
import type { LeaveResponse } from "../leave/leave.service";
import { listShiftsInRange } from "../shifts/shift.service";
import { getSummary } from "./summary.service";

vi.mock("../shifts/shift.service", () => ({ listShiftsInRange: vi.fn() }));
vi.mock("../leave/leave.service", () => ({ listLeaveInRange: vi.fn() }));

type ShiftResponse = Awaited<ReturnType<typeof listShiftsInRange>>[number];

const job = {
  id: "job-1",
  name: "Cafe",
  hourlyRate: "14.60",
  type: "part_time" as const,
};

function shift(
  date: string,
  minutes: number,
  hourlyRate: string,
  over: Partial<ShiftResponse> = {},
): ShiftResponse {
  return {
    id: `shift-${date}-${hourlyRate}`,
    jobId: job.id,
    job,
    hourlyRate,
    date,
    startTime: "09:00",
    endTime: "17:00",
    endDate: date,
    breakMinutes: 0,
    workedMinutes: minutes,
    notes: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
    ...over,
  };
}

const leaveOverNewYear: LeaveResponse = {
  id: "leave-1",
  jobId: job.id,
  job: {
    ...job,
    rates: [
      { id: "r1", hourlyRate: "10.00", validFrom: "2000-01-01" },
      { id: "r2", hourlyRate: "20.00", validFrom: "2027-01-01" },
    ],
  },
  type: "paid_vacation",
  startDate: "2026-12-30",
  endDate: "2027-01-02",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  minutesPerDay: 60,
  notes: null,
  createdAt: new Date("2026-12-01T00:00:00Z"),
  updatedAt: new Date("2026-12-01T00:00:00Z"),
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listLeaveInRange).mockResolvedValue([]);
});

const later = "2027-02-01T00:00";

describe("summary across a raise", () => {
  it("keeps December at the old rate and January at the new one", async () => {
    vi.mocked(listShiftsInRange).mockResolvedValue([
      shift("2026-12-31", 480, "13.90"),
    ]);
    const december = await getSummary("u", {
      range: "month",
      date: "2026-12-15",
      now: later,
    });
    vi.mocked(listShiftsInRange).mockResolvedValue([
      shift("2027-01-01", 480, "14.60"),
    ]);
    const january = await getSummary("u", {
      range: "month",
      date: "2027-01-15",
      now: later,
    });

    expect(december.totals.plannedAmount).toBe("111.20");
    expect(january.totals.plannedAmount).toBe("116.80");
  });

  it("prices an overnight shift with the rate of the day it starts", async () => {
    vi.mocked(listShiftsInRange).mockResolvedValue([
      shift("2026-12-31", 480, "13.90", {
        startTime: "22:00",
        endTime: "06:00",
        endDate: "2027-01-01",
      }),
    ]);

    const summary = await getSummary("u", {
      range: "month",
      date: "2026-12-15",
      now: later,
    });

    expect(summary.totals.plannedAmount).toBe("111.20");
    expect(summary.totals.earnedAmount).toBe("111.20");
  });

  it("rounds once per job, not per shift", async () => {
    // 1 minute at 13.50 is 22.5 cents and at 13.70 is 22.83 cents. Rounded one
    // by one that is 0.23 + 0.23 = 0.46; added up and rounded once it is 0.45.
    vi.mocked(listShiftsInRange).mockResolvedValue([
      shift("2026-12-10", 1, "13.50"),
      shift("2026-12-11", 1, "13.70"),
    ]);

    const summary = await getSummary("u", {
      range: "month",
      date: "2026-12-15",
      now: later,
    });

    expect(summary.jobs[0]?.plannedAmount).toBe("0.45");
    expect(summary.totals.plannedAmount).toBe("0.45");
  });

  it("prices each leave day with its own rate across New Year", async () => {
    vi.mocked(listShiftsInRange).mockResolvedValue([]);
    vi.mocked(listLeaveInRange).mockResolvedValue([leaveOverNewYear]);

    const december = await getSummary("u", {
      range: "month",
      date: "2026-12-15",
      now: later,
    });
    const january = await getSummary("u", {
      range: "month",
      date: "2027-01-15",
      now: later,
    });

    expect(december.totals.leave.plannedAmount).toBe("20.00");
    expect(january.totals.leave.plannedAmount).toBe("40.00");
  });

  it("reports the rate of the last priced day as the job's rate", async () => {
    vi.mocked(listShiftsInRange).mockResolvedValue([
      shift("2026-12-31", 60, "13.90"),
      shift("2027-01-01", 60, "14.60"),
    ]);

    const week = await getSummary("u", {
      range: "week",
      date: "2026-12-30",
      now: later,
    });

    expect(week.jobs[0]?.hourlyRate).toBe("14.60");
    expect(week.jobs[0]?.plannedAmount).toBe("28.50");
  });
});

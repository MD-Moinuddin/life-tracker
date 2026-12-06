import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "../../generated/prisma/client";
import * as repository from "./shift.repository";
import { listShiftsInRange } from "./shift.service";

vi.mock("./shift.repository", () => ({ listShiftsByUser: vi.fn() }));

const rates = [
  {
    id: "r1",
    hourlyRate: new Prisma.Decimal("13.90"),
    validFrom: new Date("2000-01-01T00:00:00Z"),
  },
  {
    id: "r2",
    hourlyRate: new Prisma.Decimal("14.60"),
    validFrom: new Date("2027-01-01T00:00:00Z"),
  },
];

function row(date: string) {
  return {
    id: `shift-${date}`,
    jobId: "job-1",
    job: { id: "job-1", name: "Cafe", type: "part_time", rates },
    date: new Date(`${date}T00:00:00Z`),
    startTime: "22:00",
    endTime: "06:00",
    breakMinutes: 0,
    notes: null,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-01T00:00:00Z"),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("shift rates", () => {
  it("prices a shift with the rate on its start date, also when it ends after the raise", async () => {
    vi.mocked(repository.listShiftsByUser).mockResolvedValue([
      row("2026-12-31"),
      row("2027-01-01"),
    ] as never);

    const [before, after] = await listShiftsInRange("user-1", {
      from: "2026-12-01",
      to: "2027-01-31",
    });

    expect(before?.hourlyRate).toBe("13.90");
    expect(before?.endDate).toBe("2027-01-01");
    expect(after?.hourlyRate).toBe("14.60");
  });
});

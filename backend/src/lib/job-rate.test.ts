import { describe, expect, it } from "vitest";
import { RATE_FROM_START, rateOn, todayIso, toRateResponses } from "./job-rate";

const rates = [
  { hourlyRate: "14.60", validFrom: "2027-01-01" },
  { hourlyRate: "12.00", validFrom: RATE_FROM_START },
  { hourlyRate: "13.90", validFrom: "2026-01-01" },
];

describe("rateOn", () => {
  it("uses the rate of the latest entry on or before the day", () => {
    expect(rateOn(rates, "2025-06-01")).toBe("12.00");
    expect(rateOn(rates, "2026-12-31")).toBe("13.90");
  });

  it("switches on the day the rate starts", () => {
    expect(rateOn(rates, "2026-01-01")).toBe("13.90");
    expect(rateOn(rates, "2027-01-01")).toBe("14.60");
    expect(rateOn(rates, "2030-05-05")).toBe("14.60");
  });

  it("gives a day before the earliest entry the earliest rate", () => {
    expect(rateOn(rates, "1999-12-31")).toBe("12.00");
  });

  it("works with a single entry", () => {
    expect(
      rateOn(
        [{ hourlyRate: "9.50", validFrom: RATE_FROM_START }],
        "2026-03-03",
      ),
    ).toBe("9.50");
  });

  it("refuses an empty list", () => {
    expect(() => rateOn([], "2026-01-01")).toThrow();
  });
});

describe("todayIso", () => {
  it("is the UTC calendar date", () => {
    expect(todayIso(new Date("2027-01-01T00:30:00Z"))).toBe("2027-01-01");
  });
});

describe("toRateResponses", () => {
  it("formats rates with two decimals and dates as text, oldest first", () => {
    const rows = [
      {
        id: "b",
        hourlyRate: { toFixed: (d: number) => (14.6).toFixed(d) },
        validFrom: new Date("2027-01-01T00:00:00Z"),
      },
      {
        id: "a",
        hourlyRate: { toFixed: (d: number) => (12).toFixed(d) },
        validFrom: new Date("2000-01-01T00:00:00Z"),
      },
    ];
    expect(toRateResponses(rows)).toEqual([
      { id: "a", hourlyRate: "12.00", validFrom: "2000-01-01" },
      { id: "b", hourlyRate: "14.60", validFrom: "2027-01-01" },
    ]);
  });
});

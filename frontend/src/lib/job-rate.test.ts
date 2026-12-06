import { describe, expect, it } from "vitest";
import {
  RATE_FROM_START,
  latestRate,
  ratePeriods,
  rateEntryOn,
  rateOn,
} from "./job-rate";

const rates = [
  { id: "c", hourlyRate: "14.60", validFrom: "2027-01-01" },
  { id: "a", hourlyRate: "12.00", validFrom: RATE_FROM_START },
  { id: "b", hourlyRate: "13.90", validFrom: "2026-01-01" },
];

describe("rateOn", () => {
  it("uses the latest rate that started on or before the day", () => {
    expect(rateOn(rates, "2026-12-31")).toBe("13.90");
    expect(rateOn(rates, "2027-01-01")).toBe("14.60");
    expect(rateOn(rates, "2025-01-01")).toBe("12.00");
  });

  it("gives a day before the earliest entry the earliest rate", () => {
    expect(rateOn(rates, "1999-01-01")).toBe("12.00");
  });

  it("returns the entry itself with rateEntryOn", () => {
    expect(rateEntryOn(rates, "2026-06-01").id).toBe("b");
  });

  it("refuses an empty list", () => {
    expect(() => rateOn([], "2026-01-01")).toThrow();
  });
});

describe("latestRate", () => {
  it("is the newest rate, even one that starts in the future", () => {
    expect(latestRate(rates)).toBe("14.60");
  });
});

describe("ratePeriods", () => {
  const history = [
    { id: "a", hourlyRate: "15.00", validFrom: RATE_FROM_START },
    { id: "b", hourlyRate: "17.00", validFrom: "2026-12-10" },
    { id: "c", hourlyRate: "18.00", validFrom: "2027-07-01" },
  ];

  it("gives each rate the days it covers, ending the day before the next one", () => {
    const periods = ratePeriods(history, "2026-12-06");

    expect(periods.map(({ from, until }) => [from, until])).toEqual([
      [RATE_FROM_START, "2026-12-09"],
      ["2026-12-10", "2027-06-30"],
      ["2027-07-01", null],
    ]);
  });

  it("marks what is in effect today, what has ended and what is still to come", () => {
    expect(
      ratePeriods(history, "2026-12-06").map(({ status }) => status),
    ).toEqual(["current", "upcoming", "upcoming"]);
    expect(
      ratePeriods(history, "2026-12-10").map(({ status }) => status),
    ).toEqual(["past", "current", "upcoming"]);
    expect(
      ratePeriods(history, "2028-01-01").map(({ status }) => status),
    ).toEqual(["past", "past", "current"]);
  });

  it("counts the days until an upcoming rate starts", () => {
    const [, second] = ratePeriods(history, "2026-12-06");

    expect(second?.daysUntil).toBe(4);
  });

  it("sorts rates that arrive in any order", () => {
    const periods = ratePeriods([...history].reverse(), "2026-12-06");

    expect(periods.map(({ rate }) => rate.id)).toEqual(["a", "b", "c"]);
  });
});

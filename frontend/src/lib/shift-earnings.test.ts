import { describe, expect, it } from "vitest";
import {
  centsOf,
  formatCents,
  priceOf,
  shiftEarningsCents,
} from "./shift-earnings";

function earn(hourlyRate: string, workedMinutes: number) {
  return shiftEarningsCents({ hourlyRate, workedMinutes });
}

describe("shiftEarningsCents", () => {
  it("multiplies the rate by the worked time", () => {
    expect(earn("12.00", 480)).toBe(9600);
    expect(earn("12.50", 225)).toBe(4688);
  });

  it("rounds half a cent up, like the summary", () => {
    // 10.01 EUR x 30 min = 5.005 EUR
    expect(earn("10.01", 30)).toBe(501);
  });

  it("is zero for no worked time", () => {
    expect(earn("12.00", 0)).toBe(0);
  });
});

describe("formatCents", () => {
  it("formats whole cents as euros", () => {
    expect(formatCents(4688)).toBe("€46.88");
  });
});

describe("rounding once", () => {
  it("prices a shift with its own rate", () => {
    expect(
      shiftEarningsCents({ hourlyRate: "13.90", workedMinutes: 480 }),
    ).toBe(11120);
  });

  it("rounds the sum, not each part (13.50 and 13.70 for one minute each)", () => {
    const total = centsOf(priceOf("13.50", 1) + priceOf("13.70", 1));
    expect(total).toBe(45);
    expect(
      shiftEarningsCents({ hourlyRate: "13.50", workedMinutes: 1 }) +
        shiftEarningsCents({ hourlyRate: "13.70", workedMinutes: 1 }),
    ).toBe(46);
  });
});

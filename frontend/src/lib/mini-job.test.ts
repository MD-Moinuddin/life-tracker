import { describe, expect, it } from "vitest";
import { miniJobLimitFor, miniJobLimitLabel, miniJobLimitOn } from "./mini-job";

describe("miniJobLimitFor", () => {
  it("gives each known year its own limit", () => {
    expect(miniJobLimitFor(2025)).toBe(556);
    expect(miniJobLimitFor(2026)).toBe(603);
    expect(miniJobLimitFor(2027)).toBe(633);
  });

  it("uses the latest limit for a year after the table", () => {
    expect(miniJobLimitFor(2028)).toBe(633);
    expect(miniJobLimitFor(2040)).toBe(633);
  });

  it("uses the first limit for a year before the table", () => {
    expect(miniJobLimitFor(2024)).toBe(556);
  });
});

describe("miniJobLimitOn", () => {
  it("uses the limit of the year of the date", () => {
    expect(miniJobLimitOn("2026-12-31")).toBe(603);
    expect(miniJobLimitOn("2027-01-01")).toBe(633);
  });
});

describe("miniJobLimitLabel", () => {
  it("names the monthly limit of the given year in whole euros", () => {
    expect(miniJobLimitLabel(2026)).toBe("limit €603 a month");
    expect(miniJobLimitLabel(2027)).toBe("limit €633 a month");
  });

  it("defaults to this year", () => {
    expect(miniJobLimitLabel()).toBe(
      miniJobLimitLabel(new Date().getFullYear()),
    );
  });
});

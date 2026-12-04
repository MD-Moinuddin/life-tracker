import { describe, expect, it } from "vitest";
import { miniJobLimitLabel, MINI_JOB_MONTHLY_LIMIT_EUROS } from "./mini-job";

describe("miniJobLimitLabel", () => {
  it("names the monthly limit in whole euros", () => {
    expect(MINI_JOB_MONTHLY_LIMIT_EUROS).toBe(540);
    expect(miniJobLimitLabel()).toBe("limit €540 a month");
  });
});

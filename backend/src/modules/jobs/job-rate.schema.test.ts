import { describe, expect, it } from "vitest";
import { createRateSchema, updateRateSchema } from "./job-rate.schema";

describe("createRateSchema", () => {
  it("accepts a rate and a start date", () => {
    expect(
      createRateSchema.safeParse({
        hourlyRate: "14.60",
        validFrom: "2027-01-01",
      }).success,
    ).toBe(true);
  });

  it.each([
    [{ hourlyRate: "0", validFrom: "2027-01-01" }],
    [{ hourlyRate: "14.605", validFrom: "2027-01-01" }],
    [{ hourlyRate: "14.60", validFrom: "2027-13-01" }],
    [{ hourlyRate: "14.60", validFrom: "2000-01-01" }],
    [{ hourlyRate: "14.60" }],
  ])("rejects %j", (body) => {
    expect(createRateSchema.safeParse(body).success).toBe(false);
  });
});

describe("updateRateSchema", () => {
  it("needs at least one field", () => {
    expect(updateRateSchema.safeParse({}).success).toBe(false);
    expect(updateRateSchema.safeParse({ hourlyRate: "15.00" }).success).toBe(
      true,
    );
  });
});

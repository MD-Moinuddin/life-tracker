import { beforeEach, describe, expect, it, vi } from "vitest";
import { authedFetch } from "./authed-api";
import { createRate, deleteRate, updateRate } from "./rates-api";

vi.mock("./authed-api", () => ({ authedFetch: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
});

describe("rates API client", () => {
  it("adds a rate to a job", async () => {
    await createRate("job 1", { hourlyRate: "14.60", validFrom: "2027-01-01" });

    expect(authedFetch).toHaveBeenCalledWith("/api/jobs/job%201/rates", {
      method: "POST",
      body: { hourlyRate: "14.60", validFrom: "2027-01-01" },
    });
  });

  it("changes and deletes a rate", async () => {
    await updateRate("j", "r", { hourlyRate: "15.00" });
    await deleteRate("j", "r");

    expect(authedFetch).toHaveBeenNthCalledWith(1, "/api/jobs/j/rates/r", {
      method: "PATCH",
      body: { hourlyRate: "15.00" },
    });
    expect(authedFetch).toHaveBeenNthCalledWith(2, "/api/jobs/j/rates/r", {
      method: "DELETE",
    });
  });
});

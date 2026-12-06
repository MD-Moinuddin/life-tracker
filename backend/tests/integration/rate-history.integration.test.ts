import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../../src/app";
import { bearer, createTestUser, deleteTestUsers } from "./helpers";

let user: Awaited<ReturnType<typeof createTestUser>>;

beforeAll(async () => {
  user = await createTestUser("rates-e2e");
});
afterAll(async () => {
  await deleteTestUsers();
});

describe("a raise only changes the days from its start date", () => {
  it("keeps 2026 at 13.90 and prices 2027 at 14.60", async () => {
    const auth = bearer(user.token);
    const job = (
      await request(app)
        .post("/api/jobs")
        .set(auth)
        .send({ name: "Cafe", hourlyRate: "13.90", type: "part_time" })
        .expect(201)
    ).body as { id: string };
    await request(app)
      .post(`/api/jobs/${job.id}/rates`)
      .set(auth)
      .send({ hourlyRate: "14.60", validFrom: "2027-01-01" })
      .expect(201);

    for (const date of ["2026-12-31", "2027-01-01"]) {
      await request(app)
        .post("/api/shifts")
        .set(auth)
        .send({
          jobId: job.id,
          date,
          startTime: "09:00",
          endTime: "17:00",
          breakMinutes: 0,
        })
        .expect(201);
    }

    const shifts = await request(app)
      .get("/api/shifts")
      .query({ jobId: job.id })
      .set(auth)
      .expect(200);
    const rates = (
      shifts.body.items as { date: string; hourlyRate: string }[]
    ).map((shift) => [shift.date, shift.hourlyRate]);
    expect(rates).toEqual([
      ["2026-12-31", "13.90"],
      ["2027-01-01", "14.60"],
    ]);

    const now = "2027-02-01T00:00";
    const december = await request(app)
      .get("/api/summary")
      .query({ range: "month", date: "2026-12-15", now })
      .set(auth)
      .expect(200);
    const january = await request(app)
      .get("/api/summary")
      .query({ range: "month", date: "2027-01-15", now })
      .set(auth)
      .expect(200);
    expect(december.body.totals.earnedAmount).toBe("111.20");
    expect(january.body.totals.earnedAmount).toBe("116.80");
  });
});

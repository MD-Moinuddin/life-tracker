import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../../src/app";
import { bearer, createTestUser, deleteTestUsers } from "./helpers";

type TestUser = Awaited<ReturnType<typeof createTestUser>>;
let alice: TestUser;
let bob: TestUser;

beforeAll(async () => {
  alice = await createTestUser("alice-rates");
  bob = await createTestUser("bob-rates");
});
afterAll(async () => {
  await deleteTestUsers();
});

async function createJob(token: string) {
  const res = await request(app)
    .post("/api/jobs")
    .set(bearer(token))
    .send({ name: "Cafe", hourlyRate: "13.90", type: "part_time" });
  expect(res.status).toBe(201);
  return res.body as { id: string; rates: { id: string }[] };
}

describe("a new job", () => {
  it("starts with one rate valid from the start", async () => {
    const job = await createJob(alice.token);
    expect(job.rates).toEqual([
      { id: expect.any(String), hourlyRate: "13.90", validFrom: "2000-01-01" },
    ]);
  });
});

describe("rate routes", () => {
  it("adds, changes and deletes a raise", async () => {
    const job = await createJob(alice.token);

    const added = await request(app)
      .post(`/api/jobs/${job.id}/rates`)
      .set(bearer(alice.token))
      .send({ hourlyRate: "14.60", validFrom: "2027-01-01" });
    expect(added.status).toBe(201);
    expect(added.body).toMatchObject({
      hourlyRate: "14.60",
      validFrom: "2027-01-01",
    });

    const changed = await request(app)
      .patch(`/api/jobs/${job.id}/rates/${added.body.id}`)
      .set(bearer(alice.token))
      .send({ hourlyRate: "14.70", validFrom: "2027-02-01" });
    expect(changed.status).toBe(200);
    expect(changed.body).toMatchObject({
      hourlyRate: "14.70",
      validFrom: "2027-02-01",
    });

    const jobs = await request(app).get("/api/jobs").set(bearer(alice.token));
    const listed = (jobs.body as { id: string; rates: unknown[] }[]).find(
      (candidate) => candidate.id === job.id,
    );
    expect(listed?.rates).toHaveLength(2);

    const removed = await request(app)
      .delete(`/api/jobs/${job.id}/rates/${added.body.id}`)
      .set(bearer(alice.token));
    expect(removed.status).toBe(204);
  });

  it("refuses a second rate from the same date", async () => {
    const job = await createJob(alice.token);
    const body = { hourlyRate: "14.60", validFrom: "2027-01-01" };
    await request(app)
      .post(`/api/jobs/${job.id}/rates`)
      .set(bearer(alice.token))
      .send(body)
      .expect(201);

    const again = await request(app)
      .post(`/api/jobs/${job.id}/rates`)
      .set(bearer(alice.token))
      .send(body);

    expect(again.status).toBe(400);
    expect(again.body.error.fields.validFrom).toEqual([
      "This job already has a rate from that date",
    ]);
  });

  it("protects the first rate", async () => {
    const job = await createJob(alice.token);
    const first = job.rates[0]!.id;

    const move = await request(app)
      .patch(`/api/jobs/${job.id}/rates/${first}`)
      .set(bearer(alice.token))
      .send({ validFrom: "2026-01-01" });
    const remove = await request(app)
      .delete(`/api/jobs/${job.id}/rates/${first}`)
      .set(bearer(alice.token));
    const reprice = await request(app)
      .patch(`/api/jobs/${job.id}/rates/${first}`)
      .set(bearer(alice.token))
      .send({ hourlyRate: "14.00" });

    expect(move.status).toBe(400);
    expect(remove.status).toBe(400);
    expect(reprice.status).toBe(200);
  });

  it("hides another user's job and rates", async () => {
    const job = await createJob(alice.token);
    const add = await request(app)
      .post(`/api/jobs/${job.id}/rates`)
      .set(bearer(bob.token))
      .send({ hourlyRate: "14.60", validFrom: "2027-01-01" });
    const remove = await request(app)
      .delete(`/api/jobs/${job.id}/rates/${job.rates[0]!.id}`)
      .set(bearer(bob.token));

    expect(add.status).toBe(404);
    expect(remove.status).toBe(404);
  });

  it("needs a token", async () => {
    const res = await request(app).post("/api/jobs/any/rates");
    expect(res.status).toBe(401);
  });
});

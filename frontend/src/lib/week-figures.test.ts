import { describe, expect, it } from "vitest";
import { makeShift } from "../test/fixtures";
import { hasFinished, weekFigures } from "./week-figures";

describe("hasFinished", () => {
  const shift = { endDate: "2026-10-07", endTime: "17:00" };

  it("is false before the end and true from the end on", () => {
    expect(hasFinished(shift, "2026-10-07T16:59")).toBe(false);
    expect(hasFinished(shift, "2026-10-07T17:00")).toBe(true);
    expect(hasFinished(shift, "2026-10-08T00:00")).toBe(true);
  });

  it("uses the end date, so a night shift is not finished at midnight", () => {
    const night = { endDate: "2026-10-08", endTime: "02:00" };
    expect(hasFinished(night, "2026-10-07T23:59")).toBe(false);
    expect(hasFinished(night, "2026-10-08T02:00")).toBe(true);
  });
});

describe("weekFigures", () => {
  // Warehouse, EUR 12 an hour, 8h each (see makeShift).
  const done = makeShift({
    id: "a",
    date: "2026-10-05",
    endDate: "2026-10-05",
  });
  const upcoming = makeShift({
    id: "b",
    date: "2026-10-09",
    endDate: "2026-10-09",
  });

  it("splits the week into earned so far and still to come", () => {
    const figures = weekFigures([done, upcoming], "2026-10-07T12:00");

    expect(figures.shiftCount).toBe(2);
    expect(figures.finishedMinutes).toBe(480);
    expect(figures.totalMinutes).toBe(960);
    expect(figures.earnedCents).toBe(9600);
    expect(figures.totalCents).toBe(19200);
    expect(figures.stillToComeCents).toBe(9600);
  });

  it("always adds up: earned so far plus still to come is the total", () => {
    const figures = weekFigures([done, upcoming], "2026-10-09T10:00");

    expect(figures.earnedCents + figures.stillToComeCents).toBe(
      figures.totalCents,
    );
  });

  it("is all zero for an empty week", () => {
    expect(weekFigures([], "2026-10-07T12:00")).toEqual({
      shiftCount: 0,
      finishedMinutes: 0,
      totalMinutes: 0,
      earnedCents: 0,
      stillToComeCents: 0,
      totalCents: 0,
    });
  });
});

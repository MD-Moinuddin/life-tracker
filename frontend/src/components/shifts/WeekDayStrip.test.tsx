import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeShift } from "../../test/fixtures";
import { WeekDayStrip, weekDayId } from "./WeekDayStrip";

function renderStrip(shifts = [makeShift({ date: "2026-10-09" })]) {
  return render(
    <WeekDayStrip weekStart="2026-10-05" today="2026-10-07" shifts={shifts} />,
  );
}

describe("WeekDayStrip", () => {
  it("shows the seven days, Monday to Sunday", () => {
    renderStrip();

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(7);
    expect(buttons[0]?.getAttribute("aria-label")).toBe("Go to Mon 5 Oct");
    expect(buttons[6]?.getAttribute("aria-label")).toBe("Go to Sun 11 Oct");
  });

  it("fills today", () => {
    renderStrip();

    const today = screen.getByRole("button", { name: "Go to Wed 7 Oct" });
    expect(within(today).getByText("7").className).toContain("bg-accent");
    const other = screen.getByRole("button", { name: "Go to Thu 8 Oct" });
    expect(within(other).getByText("8").className).not.toContain("bg-accent");
  });

  it("puts a dot in the job's colour on days with shifts only", () => {
    const { container } = renderStrip();

    const friday = screen.getByRole("button", { name: "Go to Fri 9 Oct" });
    expect(friday.querySelectorAll("[class*='bg-job-']")).toHaveLength(1);
    const thursday = screen.getByRole("button", { name: "Go to Thu 8 Oct" });
    expect(thursday.querySelectorAll("[class*='bg-job-']")).toHaveLength(0);
    expect(container.querySelectorAll("[class*='bg-job-']")).toHaveLength(1);
  });

  it("shows one dot per job, not per shift", () => {
    renderStrip([
      makeShift({ id: "a", date: "2026-10-09" }),
      makeShift({ id: "b", date: "2026-10-09", startTime: "18:00" }),
    ]);

    const friday = screen.getByRole("button", { name: "Go to Fri 9 Oct" });
    expect(friday.querySelectorAll("[class*='bg-job-']")).toHaveLength(1);
  });

  it("scrolls to the day in the agenda when pressed", () => {
    const scrollIntoView = vi.fn();
    const target = document.createElement("div");
    target.id = weekDayId("2026-10-09");
    target.scrollIntoView = scrollIntoView;
    document.body.append(target);
    renderStrip();

    fireEvent.click(screen.getByRole("button", { name: "Go to Fri 9 Oct" }));

    expect(scrollIntoView).toHaveBeenCalled();
    target.remove();
  });
});

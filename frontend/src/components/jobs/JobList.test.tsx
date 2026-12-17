import { noVacation } from "../../test/fixtures";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { jobColor } from "../../lib/job-color";
import type { JobWithShiftCount } from "../../lib/jobs-api";
import { miniJobLimitLabel } from "../../lib/mini-job";
import { JobList } from "./JobList";

const jobs: JobWithShiftCount[] = [
  {
    id: "job-1",
    name: "Warehouse",
    hourlyRate: "12.00",
    rates: [{ id: "rate-1", hourlyRate: "12.00", validFrom: "2000-01-01" }],
    type: "part_time",
    createdAt: "2026-10-01T09:00:00.000Z",
    updatedAt: "2026-10-01T09:00:00.000Z",
    shiftCount: 3,
    ...noVacation,
  },
  {
    id: "job-2",
    name: "cafe",
    hourlyRate: "10.50",
    rates: [{ id: "rate-1", hourlyRate: "10.50", validFrom: "2000-01-01" }],
    type: "mini_job",
    createdAt: "2026-10-02T09:00:00.000Z",
    updatedAt: "2026-10-02T09:00:00.000Z",
    shiftCount: 0,
    ...noVacation,
  },
];

function renderList() {
  render(
    <MemoryRouter>
      <JobList jobs={jobs} />
    </MemoryRouter>,
  );
}

describe("JobList", () => {
  it("shows each job's name, type and hourly rate", () => {
    renderList();

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const warehouse = within(screen.getAllByRole("listitem")[0] as HTMLElement);
    expect(warehouse.getByText("Warehouse")).toBeDefined();
    expect(warehouse.getByText("Part-time job")).toBeDefined();
    expect(warehouse.getByText("€12.00")).toBeDefined();
    expect(warehouse.getByText("/ hour")).toBeDefined();
    const cafe = within(screen.getAllByRole("listitem")[1] as HTMLElement);
    expect(cafe.getByText("Mini-job")).toBeDefined();
    expect(cafe.getByText("€10.50")).toBeDefined();
  });

  it("shows how many shifts each job has", () => {
    renderList();

    expect(screen.getByText("3 shifts")).toBeDefined();
    expect(screen.getByText("0 shifts")).toBeDefined();
  });

  it("links each job's name to that job's page", () => {
    renderList();

    expect(
      screen.getByRole("link", { name: "Warehouse" }).getAttribute("href"),
    ).toBe("/jobs/job-1");
    expect(
      screen.getByRole("link", { name: "cafe" }).getAttribute("href"),
    ).toBe("/jobs/job-2");
  });

  it("marks each job with its colour on the left edge and in a monogram of its initial", () => {
    renderList();

    const [first, second] = screen.getAllByRole("listitem");
    expect(first?.className).toContain(jobColor("job-1").edge);
    expect(second?.className).toContain(jobColor("job-2").edge);
    const monogram = second?.querySelector("[aria-hidden=true]");
    expect(monogram?.textContent).toBe("C");
    expect(monogram?.className).toContain(jobColor("job-2").tile);
  });

  it("names the monthly limit next to a mini-job only", () => {
    renderList();

    expect(screen.getAllByText(miniJobLimitLabel())).toHaveLength(1);
    const [warehouse, cafe] = screen.getAllByRole("listitem");
    expect(within(warehouse as HTMLElement).queryByText(/limit/)).toBeNull();
    expect(
      within(cafe as HTMLElement).getByText(miniJobLimitLabel()),
    ).toBeDefined();
  });

  it("opens the job from the whole card, with a chevron that says so, and no menu", () => {
    const { container } = render(
      <MemoryRouter>
        <JobList jobs={jobs} />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: "Warehouse" });
    expect(link.className).toContain("after:absolute");
    expect(link.className).toContain("after:inset-0");
    expect(container.querySelectorAll("svg")).toHaveLength(2);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the job type as a badge in its own colour", () => {
    renderList();

    expect(screen.getByText("Part-time job").className).toContain(
      "bg-neutral-soft",
    );
    expect(screen.getByText("Mini-job").className).toContain("bg-accent-soft");
  });

  it("lays the cards out in a grid that grows with the screen", () => {
    renderList();

    const grid = screen.getByRole("list");
    expect(grid.className).toContain("sm:grid-cols-2");
    expect(grid.className).toContain("lg:grid-cols-3");
  });

  it("draws each job as a card with the shared look", () => {
    const { container } = render(
      <MemoryRouter>
        <JobList jobs={jobs} />
      </MemoryRouter>,
    );

    const card = container.querySelector("li");
    expect(card?.className).toContain("rounded-card");
    expect(card?.className).toContain("border-l-4");
    expect(container.innerHTML).not.toMatch(/slate-|indigo-|red-/);
  });
});

import { noVacation } from "../test/fixtures";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../components/ui/ToastProvider";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createJob, listJobs } from "../lib/jobs-api";
import type { JobWithShiftCount } from "../lib/jobs-api";
import { JobsPage } from "./JobsPage";

vi.mock("../lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/dates")>()),
  localNow: () => "2026-10-07T12:00",
}));

vi.mock("../lib/jobs-api", () => ({
  listJobs: vi.fn(),
  createJob: vi.fn(),
}));

const warehouse: JobWithShiftCount = {
  id: "job-1",
  name: "Warehouse",
  hourlyRate: "12.00",
  rates: [{ id: "rate-1", hourlyRate: "12.00", validFrom: "2000-01-01" }],
  type: "part_time",
  createdAt: "2026-10-01T09:00:00.000Z",
  updatedAt: "2026-10-01T09:00:00.000Z",
  shiftCount: 3,
  ...noVacation,
};

function renderPage() {
  render(
    <ToastProvider>
      <MemoryRouter>
        <JobsPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

function titleRow() {
  const heading = screen.getByRole("heading", { level: 1, name: "Jobs" });
  return within(heading.closest("header") as HTMLElement);
}

function fillInAddForm(dialog: HTMLElement) {
  fireEvent.change(within(dialog).getByLabelText("Name"), {
    target: { value: "Cafe" },
  });
  fireEvent.change(within(dialog).getByLabelText("Hourly rate"), {
    target: { value: "10,5" },
  });
  fireEvent.click(within(dialog).getByRole("radio", { name: /Mini-job/ }));
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("JobsPage", () => {
  it("shows a loading message, then the jobs", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);

    renderPage();

    expect(screen.getByText("Loading your jobs…")).toBeDefined();
    const list = await within(screen.getByRole("main")).findByRole("list");
    expect(within(list).getByText("Warehouse")).toBeDefined();
    expect(within(list).getByText("€12.00")).toBeDefined();
    expect(within(list).getByText("/ hour")).toBeDefined();
  });

  it("says how many jobs there are under the title", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);

    renderPage();

    expect(await titleRow().findByText("1 job")).toBeDefined();
  });

  it("keeps the Add job button in the page header, also on a phone", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);

    renderPage();

    const add = await titleRow().findByRole("button", { name: "Add job" });
    expect(add.className).not.toContain("fixed");
  });

  it("shows an empty state with one Add job button when there are no jobs", async () => {
    vi.mocked(listJobs).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText("No jobs yet")).toBeDefined();
    expect(within(screen.getByRole("main")).queryByRole("list")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Add job" })).toHaveLength(1);
    expect(titleRow().queryByRole("button")).toBeNull();
  });

  it("shows an error and no Add job button when the jobs cannot be loaded", async () => {
    vi.mocked(listJobs).mockRejectedValue(new Error("network down"));

    renderPage();

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Add job" })).toBeNull();
  });

  it("adds a job from a dialog and moves the Add job button next to the title", async () => {
    vi.mocked(listJobs).mockResolvedValue([]);
    vi.mocked(createJob).mockResolvedValue({
      id: "job-2",
      name: "Cafe",
      hourlyRate: "10.50",
      rates: [{ id: "rate-1", hourlyRate: "10.50", validFrom: "2000-01-01" }],
      type: "mini_job",
      createdAt: "2026-10-02T09:00:00.000Z",
      updatedAt: "2026-10-02T09:00:00.000Z",
      ...noVacation,
    });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Add job" }));

    const dialog = screen.getByRole("dialog", { name: "Add a job" });
    fillInAddForm(dialog);
    fireEvent.click(within(dialog).getByRole("button", { name: "Add job" }));

    await waitFor(() =>
      expect(createJob).toHaveBeenCalledWith({
        name: "Cafe",
        hourlyRate: "10.5",
        type: "mini_job",
        vacationHoursPerYear: null,
        vacationCarryOverHours: "0",
        vacationCarryOverYear: null,
      }),
    );
    const list = await within(screen.getByRole("main")).findByRole("list");
    expect(within(list).getByText("Cafe")).toBeDefined();
    expect(within(list).getByText("€10.50")).toBeDefined();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(titleRow().getByRole("button", { name: "Add job" })).toBeDefined();
  });

  it("opens the add dialog with an empty form every time", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);
    renderPage();
    await within(screen.getByRole("main")).findByRole("list");

    fireEvent.click(titleRow().getByRole("button", { name: "Add job" }));
    const dialog = screen.getByRole("dialog", { name: "Add a job" });
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "Half typed" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(titleRow().getByRole("button", { name: "Add job" }));

    const reopened = screen.getByRole("dialog", { name: "Add a job" });
    expect(
      (within(reopened).getByLabelText("Name") as HTMLInputElement).value,
    ).toBe("");
    expect(createJob).not.toHaveBeenCalled();
  });

  it("confirms in a message after a job is added", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);
    vi.mocked(createJob).mockResolvedValue({
      ...warehouse,
      id: "job-2",
      name: "Cafe",
    });
    renderPage();
    await titleRow().findByRole("button", { name: "Add job" });

    fireEvent.click(titleRow().getByRole("button", { name: "Add job" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a job" });
    fillInAddForm(dialog);
    fireEvent.click(within(dialog).getByRole("button", { name: "Add job" }));

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Job added"),
    );
  });

  it("has no Edit or Delete on the cards: the job's page has them", async () => {
    vi.mocked(listJobs).mockResolvedValue([warehouse]);
    renderPage();
    const list = await within(screen.getByRole("main")).findByRole("list");

    expect(within(list).queryByRole("button")).toBeNull();
    expect(
      within(list)
        .getByRole("link", { name: "Warehouse" })
        .getAttribute("href"),
    ).toBe("/jobs/job-1");
  });
});

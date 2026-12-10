import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/api-client";
import { deleteJob, listJobs, updateJob } from "../lib/jobs-api";
import type { JobWithShiftCount } from "../lib/jobs-api";
import { deleteLeave, listLeave, updateLeave } from "../lib/leave-api";
import type { Leave } from "../lib/leave-api";
import { createShift, listShifts } from "../lib/shifts-api";
import { getSummary } from "../lib/summary-api";
import type { Summary } from "../lib/summary-api";
import { ToastProvider } from "../components/ui/ToastProvider";
import { makeLeave, makeShift, noLeave, noVacation } from "../test/fixtures";
import { JobDetailPage } from "./JobDetailPage";

vi.mock("../lib/jobs-api", async (importOriginal) => ({
  withoutRate: (await importOriginal<typeof import("../lib/jobs-api")>())
    .withoutRate,
  listJobs: vi.fn(),
  updateJob: vi.fn(),
  deleteJob: vi.fn(),
}));
vi.mock("../lib/shifts-api", () => ({
  listShifts: vi.fn(),
  createShift: vi.fn(),
}));
vi.mock("../lib/summary-api", () => ({ getSummary: vi.fn() }));
vi.mock("../lib/leave-api", () => ({
  listLeave: vi.fn(),
  createLeave: vi.fn(),
  updateLeave: vi.fn(),
  deleteLeave: vi.fn(),
}));
vi.mock("../lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/dates")>()),
  localNow: () => "2026-10-07T12:00",
}));

const warehouse: JobWithShiftCount = {
  id: "job-1",
  name: "Warehouse",
  hourlyRate: "12.00",
  rates: [{ id: "rate-1", hourlyRate: "12.00", validFrom: "2000-01-01" }],
  type: "part_time",
  createdAt: "2026-10-01T09:00:00.000Z",
  updatedAt: "2026-10-01T09:00:00.000Z",
  shiftCount: 2,
  ...noVacation,
};

const cafe: JobWithShiftCount = {
  ...warehouse,
  name: "Cafe",
  hourlyRate: "14.00",
  vacationHoursPerYear: "80.00",
};
// December 2026 as the Summary reports it for the month card: nothing planned,
// and a mini-job block the way the API sends it.
const emptyMonth: Summary = {
  from: "2026-10-01",
  to: "2026-10-31",
  jobs: [],
  totals: {
    earnedMinutes: 0,
    plannedMinutes: 0,
    earnedAmount: "0.00",
    plannedAmount: "0.00",
    leave: noLeave,
  },
  miniJob: { plannedAmount: "0.00", threshold: "603.00", warning: false },
};

const march = makeLeave({ id: "mar" });
const august = makeLeave({
  id: "aug",
  startDate: "2026-08-03",
  endDate: "2026-08-14",
});
const december = makeLeave({
  id: "dec",
  startDate: "2026-12-28",
  endDate: "2026-12-29",
});
const otherJob = makeLeave({
  id: "other",
  jobId: "job-2",
  startDate: "2026-05-04",
  endDate: "2026-05-05",
});

function renderPage(path = "/jobs/job-1") {
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/jobs" element={<p>The jobs list</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listJobs).mockResolvedValue([warehouse]);
  vi.mocked(getSummary).mockResolvedValue(emptyMonth);
  vi.mocked(listShifts).mockResolvedValue({
    items: [
      makeShift({ id: "ended", date: "2026-10-05" }),
      makeShift({ id: "future", date: "2026-10-09" }),
    ],
    total: 2,
    limit: 500,
    offset: 0,
  });
});

describe("JobDetailPage", () => {
  it("shows the job's name, type and rate, with a link back to the jobs", async () => {
    renderPage();

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Warehouse",
    });
    expect(heading).toBeDefined();
    const header = within(heading.closest("header") as HTMLElement);
    expect(header.getByText("Part-time job")).toBeDefined();
    const payRate = within(
      screen.getByRole("heading", { name: "Pay rate" }).parentElement!,
    );
    expect(payRate.getByText("€12.00")).toBeDefined();
    expect(payRate.getByText("/ hour")).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Back to jobs" }).getAttribute("href"),
    ).toBe("/jobs");
  });

  it("opens the rate history from the Pay rate card and closes it again", async () => {
    renderPage();

    expect(screen.queryByRole("region", { name: "Pay rate" })).toBeNull();
    const toggle = await screen.findByRole("button", {
      name: "Manage rates ›",
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);

    const section = screen.getByRole("region", { name: "Pay rate" });
    expect(within(section).getByText(/From the start/)).toBeDefined();
    expect(within(section).getByText("€12.00")).toBeDefined();
    expect(
      within(section).getByRole("button", { name: /raise from a date/i }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Hide rates" }));

    expect(screen.queryByRole("region", { name: "Pay rate" })).toBeNull();
  });

  it("shows the type as a coloured badge and keeps the heading to the name only", async () => {
    renderPage();

    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading.textContent).toBe("Warehouse");
    expect(
      within(heading.closest("header") as HTMLElement).getByText(
        "Part-time job",
      ).className,
    ).toContain("bg-neutral-soft");
  });

  it("has a back link that is a comfortable tap target, and a header with no raw colours", async () => {
    renderPage();

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Warehouse",
    });
    expect(
      screen.getByRole("link", { name: "Back to jobs" }).className,
    ).toContain("min-h-11");
    expect(heading.closest("header")?.outerHTML).not.toMatch(
      /slate-|indigo-|red-/,
    );
  });

  it("shows only this job's shifts, as Upcoming and History", async () => {
    renderPage();

    const upcoming = within(
      await screen.findByRole("region", { name: "Upcoming shifts" }),
    );
    expect(await upcoming.findAllByRole("listitem")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "History" }));

    expect(
      within(
        screen.getByRole("region", { name: "Shift history" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(1);
    expect(listShifts).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: "job-1" }),
    );
  });

  it("is read-only: no action menu on the shifts", async () => {
    renderPage();
    const upcoming = within(
      await screen.findByRole("region", { name: "Upcoming shifts" }),
    );
    const rows = await upcoming.findAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.textContent).toContain("09:00");

    expect(screen.queryByRole("button", { name: /^Actions for / })).toBeNull();
  });

  it("explains that the job does not exist, and asks for no shifts", async () => {
    renderPage("/jobs/unknown");

    expect(
      await screen.findByText("This job does not exist, or it was deleted."),
    ).toBeDefined();
    expect(listShifts).not.toHaveBeenCalled();
  });

  it("shows an error when the job cannot be loaded", async () => {
    vi.mocked(listJobs).mockRejectedValue(new Error("network down"));

    renderPage();

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(listShifts).not.toHaveBeenCalled();
  });

  it("shows no vacation section and asks for no leave when the job does not track it", async () => {
    renderPage();

    await screen.findByRole("heading", { level: 1, name: "Warehouse" });
    expect(screen.queryByRole("heading", { name: /Paid vacation/ })).toBeNull();
    expect(listLeave).not.toHaveBeenCalled();
  });
});

describe("JobDetailPage key facts and shifts", () => {
  const miniJob: JobWithShiftCount = { ...warehouse, type: "mini_job" };

  function monthWith(
    miniJobBlock: Summary["miniJob"],
    plannedAmount = "408.00",
  ): Summary {
    return {
      ...emptyMonth,
      jobs: [
        {
          jobId: "job-1",
          name: "Warehouse",
          type: "mini_job",
          hourlyRate: "12.00",
          earnedMinutes: 0,
          plannedMinutes: 0,
          earnedAmount: "136.00",
          plannedAmount,
          leave: noLeave,
        },
      ],
      miniJob: miniJobBlock,
    };
  }

  // The page loads first, so the card is found once its heading is there.
  async function card(label: string) {
    const heading = await screen.findByRole("heading", { name: label });
    return within(heading.parentElement!);
  }

  it("sets a mini-job's planned month against the limit", async () => {
    vi.mocked(listJobs).mockResolvedValue([miniJob]);
    vi.mocked(getSummary).mockResolvedValue(
      monthWith({
        plannedAmount: "408.00",
        threshold: "603.00",
        warning: false,
      }),
    );
    renderPage();

    const month = await card("Mini-job limit · Oct 2026");
    expect(await month.findByText("€408.00")).toBeDefined();
    expect(
      month.getByText("€195.00 left before the €603.00 limit"),
    ).toBeDefined();
    expect(month.getByRole("progressbar").getAttribute("aria-valuetext")).toBe(
      "€408.00 of €603.00",
    );
    expect(getSummary).toHaveBeenCalledWith(
      expect.objectContaining({ range: "month", date: "2026-10-07" }),
    );
  });

  it("says how far over the limit a mini-job is", async () => {
    vi.mocked(listJobs).mockResolvedValue([miniJob]);
    vi.mocked(getSummary).mockResolvedValue(
      monthWith({
        plannedAmount: "620.50",
        threshold: "603.00",
        warning: true,
      }),
    );
    renderPage();

    const month = await card("Mini-job limit · Oct 2026");
    expect(
      await month.findByText("Over the €603.00 limit by €17.50"),
    ).toBeDefined();
  });

  it("shows a part-time job's month without a limit", async () => {
    vi.mocked(getSummary).mockResolvedValue(monthWith(undefined, "408.00"));
    renderPage();

    const month = await card("This month · Oct 2026");
    expect(await month.findByText("€408.00")).toBeDefined();
    expect(month.getByText("€136.00 earned so far")).toBeDefined();
    expect(month.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByText(/Mini-job limit/)).toBeNull();
  });

  it("offers a retry when the month cannot be loaded", async () => {
    vi.mocked(getSummary).mockRejectedValueOnce(new Error("down"));
    renderPage();

    const month = await card("This month · Oct 2026");
    expect(await month.findByText("Could not load this month.")).toBeDefined();
    vi.mocked(getSummary).mockResolvedValue(monthWith(undefined));
    fireEvent.click(month.getByRole("button", { name: "Retry" }));

    expect(await month.findByText("€408.00")).toBeDefined();
  });

  it("names the next raise on the Pay rate card", async () => {
    vi.mocked(listJobs).mockResolvedValue([
      {
        ...warehouse,
        rates: [
          { id: "rate-1", hourlyRate: "12.00", validFrom: "2000-01-01" },
          { id: "rate-2", hourlyRate: "14.00", validFrom: "2026-12-01" },
        ],
      },
    ]);
    renderPage();

    const payRate = await card("Pay rate");
    expect(await payRate.findByText("€12.00")).toBeDefined();
    expect(
      payRate.getByText("Raise to €14.00 from 1 December 2026"),
    ).toBeDefined();
  });

  it("says when no raise is planned", async () => {
    renderPage();

    const payRate = await card("Pay rate");
    expect(await payRate.findByText("No raise planned")).toBeDefined();
  });

  it("shows what is left of the vacation on a card that links to the section", async () => {
    vi.mocked(listJobs).mockResolvedValue([cafe]);
    vi.mocked(listLeave).mockResolvedValue([march, august, december, otherJob]);
    renderPage();

    const vacation = await card("Paid vacation · 2026");
    expect(await vacation.findByText("12h")).toBeDefined();
    expect(vacation.getByText("68h of 80h booked")).toBeDefined();
    expect(
      vacation.getByRole("link", { name: "Plan leave ›" }).getAttribute("href"),
    ).toBe("#paid-vacation");
    expect(
      (await screen.findByRole("region", { name: "Paid vacation 2026" })).id,
    ).toBe("paid-vacation");
  });

  it("puts the shifts under their own heading, without repeating the job's name", async () => {
    renderPage();

    const shifts = within(
      await screen.findByRole("region", { name: "Shifts" }),
    );
    const rows = await shifts.findAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.textContent).toContain("09:00");
    expect(rows[0]?.textContent).not.toContain("Warehouse");
  });

  it("adds a shift for this job without asking which job", async () => {
    vi.mocked(createShift).mockResolvedValue(makeShift());
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Add shift" }));

    const dialog = screen.getByRole("dialog", { name: "Add a shift" });
    fireEvent.change(within(dialog).getByLabelText("Start time"), {
      target: { value: "09:00" },
    });
    fireEvent.change(within(dialog).getByLabelText("End time"), {
      target: { value: "17:00" },
    });
    const callsBefore = vi.mocked(getSummary).mock.calls.length;
    fireEvent.click(within(dialog).getByRole("button", { name: "Add shift" }));

    await waitFor(() => expect(createShift).toHaveBeenCalled());
    expect(createShift).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: "job-1",
        date: "2026-10-07",
        startTime: "09:00",
        endTime: "17:00",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("status").textContent).toBe("Shift added");
    // The list, the jobs (shift count) and this month are fetched again.
    await waitFor(() =>
      expect(vi.mocked(getSummary).mock.calls.length).toBeGreaterThan(
        callsBefore,
      ),
    );
    expect(vi.mocked(listJobs).mock.calls.length).toBeGreaterThan(1);
  });
});

describe("JobDetailPage paid vacation", () => {
  beforeEach(() => {
    vi.mocked(listJobs).mockResolvedValue([cafe]);
    vi.mocked(listLeave).mockResolvedValue([march, august, december, otherJob]);
  });

  async function section() {
    await screen.findByRole("heading", {
      level: 2,
      name: "Paid vacation 2026",
    });
    await screen.findByRole("region", { name: "Paid vacation balance" });
    return within(screen.getByRole("region", { name: "Paid vacation 2026" }));
  }

  function card() {
    return within(
      screen.getByRole("region", { name: "Paid vacation balance" }),
    );
  }

  it("asks for the year's leave and shows the balance of this job only", async () => {
    renderPage();

    const vacation = await section();
    expect(listLeave).toHaveBeenCalledWith({
      from: "2026-01-01",
      to: "2026-12-31",
    });
    expect(card().getByText("Taken").parentElement?.textContent).toContain(
      "60h",
    );
    expect(card().getByText("Planned").parentElement?.textContent).toContain(
      "8h",
    );
    expect(card().getByText("Left").parentElement?.textContent).toContain(
      "12h",
    );
    expect(
      vacation.getByRole("img", { name: "12h left of 80h" }),
    ).toBeDefined();
    expect(vacation.queryByText("4 May to 5 May")).toBeNull();
  });

  it("shows a negative balance in words", async () => {
    vi.mocked(listJobs).mockResolvedValue([
      { ...cafe, vacationHoursPerYear: "60.00" },
    ]);
    renderPage();

    const vacation = await section();
    expect(card().getByText("Left").parentElement?.textContent).toContain(
      "−8h",
    );
    expect(vacation.getByText("You are over by 8h.")).toBeDefined();
  });

  it("shows the carry-over line for the shown year", async () => {
    vi.mocked(listJobs).mockResolvedValue([
      { ...cafe, vacationCarryOverHours: "8.00", vacationCarryOverYear: 2026 },
    ]);
    renderPage();

    const vacation = await section();
    expect(
      vacation.getByText("8h from last year expire on 31 March."),
    ).toBeDefined();
  });

  it("lists planned and taken leave", async () => {
    renderPage();

    const vacation = await section();
    expect(vacation.getByRole("region", { name: "Planned" })).toBeDefined();
    expect(vacation.getByRole("region", { name: "Taken" })).toBeDefined();
    expect(vacation.getAllByRole("listitem")).toHaveLength(3);
  });

  // The leave of the whole job (no range) decides which years can be chosen;
  // a range asks for one year.
  function leaveByCall(all: Leave[]) {
    vi.mocked(listLeave).mockImplementation(async (params) =>
      params?.jobId ? all : [march, august, december, otherJob],
    );
  }
  const in2027 = makeLeave({
    id: "y27",
    startDate: "2027-02-01",
    endDate: "2027-02-02",
  });
  const in2024 = makeLeave({
    id: "y24",
    startDate: "2024-02-05",
    endDate: "2024-02-06",
  });

  it("shows no year switch when all the leave is in the current year", async () => {
    leaveByCall([march, august]);
    renderPage();
    await section();

    expect(screen.queryByRole("group", { name: "Year" })).toBeNull();
  });

  it("ignores the leave of other jobs when deciding on the year switch", async () => {
    leaveByCall([march, { ...in2027, jobId: "job-2" }]);
    renderPage();
    await section();

    expect(screen.queryByRole("group", { name: "Year" })).toBeNull();
  });

  it("loads the chosen year", async () => {
    leaveByCall([march, in2027]);
    renderPage();
    await section();

    fireEvent.click(await screen.findByRole("button", { name: "2027" }));

    await screen.findByRole("heading", {
      level: 2,
      name: "Paid vacation 2027",
    });
    expect(listLeave).toHaveBeenCalledWith({
      from: "2027-01-01",
      to: "2027-12-31",
    });
    expect(
      screen.getByRole("button", { name: "2027" }).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("reaches leave from years back", async () => {
    leaveByCall([in2024, march]);
    renderPage();
    await section();

    fireEvent.click(await screen.findByRole("button", { name: "2024" }));

    await screen.findByRole("heading", {
      level: 2,
      name: "Paid vacation 2024",
    });
    expect(listLeave).toHaveBeenCalledWith({
      from: "2024-01-01",
      to: "2024-12-31",
    });
  });

  it("hides the year switch, and keeps the section, when the years cannot be loaded", async () => {
    vi.mocked(listLeave).mockImplementation(async (params) => {
      if (params?.jobId) throw new Error("down");
      return [march];
    });
    renderPage();
    await section();

    expect(screen.queryByRole("group", { name: "Year" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows only this job's leave in its shift lists, read-only", async () => {
    const otherTracked: JobWithShiftCount = {
      ...cafe,
      id: "job-2",
      name: "Bar",
    };
    vi.mocked(listJobs).mockResolvedValue([cafe, otherTracked]);
    vi.mocked(listLeave).mockResolvedValue([
      december,
      makeLeave({
        id: "bar-leave",
        jobId: "job-2",
        job: {
          id: "job-2",
          name: "Bar",
          hourlyRate: "14.00",
          rates: [
            { id: "rate-1", hourlyRate: "14.00", validFrom: "2000-01-01" },
          ],
          type: "part_time",
        },
        startDate: "2026-11-02",
        endDate: "2026-11-03",
      }),
    ]);
    renderPage();

    const upcoming = within(
      await screen.findByRole("region", { name: "Upcoming shifts" }),
    );
    expect(await upcoming.findByText("28 Dec to 29 Dec")).toBeDefined();
    expect(upcoming.queryByText("2 Nov to 3 Nov")).toBeNull();
    expect(upcoming.queryByText(/Paid leave · /)).toBeNull();
    expect(upcoming.getAllByText(/09:00/).length).toBeGreaterThan(0);
    expect(
      upcoming.queryByRole("button", { name: /^Actions for / }),
    ).toBeNull();
    expect(listLeave).toHaveBeenCalledWith({
      from: "2026-10-07",
      jobId: "job-1",
    });
  });

  it("reloads its shift lists after leave is deleted in the vacation section", async () => {
    vi.mocked(deleteLeave).mockResolvedValue(undefined);
    renderPage();
    await section();
    const before = vi.mocked(listShifts).mock.calls.length;

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for paid leave 9 Mar to 13 Mar",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete…" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Delete paid leave?",
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete paid leave" }),
    );

    await waitFor(() => expect(deleteLeave).toHaveBeenCalledWith("mar"));
    await waitFor(() =>
      expect(vi.mocked(listShifts).mock.calls.length).toBeGreaterThan(before),
    );
  });

  it("explains an empty year", async () => {
    vi.mocked(listLeave).mockResolvedValue([]);
    renderPage();

    await section();
    expect(screen.getByText("No paid leave in 2026 yet")).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Add paid leave" }),
    ).toBeDefined();
  });

  it("opens the add dialog for this job", async () => {
    renderPage();
    await section();

    fireEvent.click(screen.getByRole("button", { name: "Add paid leave" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Add paid leave",
    });
    expect(
      (within(dialog).getByLabelText("Job") as HTMLSelectElement).value,
    ).toBe("job-1");
  });

  it("edits a leave entry and reloads", async () => {
    vi.mocked(updateLeave).mockResolvedValue(march);
    renderPage();
    await section();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for paid leave 9 Mar to 13 Mar",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Edit paid leave",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Save/ }));

    await waitFor(() =>
      expect(updateLeave).toHaveBeenCalledWith("mar", expect.anything()),
    );
    await waitFor(() =>
      expect(vi.mocked(listLeave).mock.calls.length).toBeGreaterThan(1),
    );
  });

  it("deletes after confirming, then reloads", async () => {
    vi.mocked(deleteLeave).mockResolvedValue(undefined);
    renderPage();
    await section();
    const before = vi.mocked(listLeave).mock.calls.length;

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for paid leave 9 Mar to 13 Mar",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete…" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Delete paid leave?",
    });
    expect(within(dialog).getByText("9 Mar to 13 Mar")).toBeDefined();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete paid leave" }),
    );

    await waitFor(() => expect(deleteLeave).toHaveBeenCalledWith("mar"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await screen.findByText("Paid leave deleted");
    await waitFor(() =>
      expect(vi.mocked(listLeave).mock.calls.length).toBeGreaterThan(before),
    );
  });

  it("keeps the leave when the delete is cancelled", async () => {
    renderPage();
    await section();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for paid leave 9 Mar to 13 Mar",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete…" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Delete paid leave?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(deleteLeave).not.toHaveBeenCalled();
  });

  it("shows a failed delete inside the dialog", async () => {
    vi.mocked(deleteLeave).mockRejectedValue(new Error("down"));
    renderPage();
    await section();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for paid leave 9 Mar to 13 Mar",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete…" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Delete paid leave?",
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Delete paid leave" }),
    );

    expect(await within(dialog).findByRole("alert")).toBeDefined();
  });

  it("keeps the page working when the leave cannot be loaded, and retries", async () => {
    vi.mocked(listLeave).mockRejectedValue(new Error("down"));
    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Could not load paid leave");
    expect(
      screen.getByRole("heading", { level: 1, name: "Cafe" }),
    ).toBeDefined();
    expect(
      await screen.findByRole("region", { name: "Upcoming shifts" }),
    ).toBeDefined();

    vi.mocked(listLeave).mockResolvedValue([march]);
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));

    await screen.findByRole("region", { name: "Paid vacation balance" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  describe("editing and deleting the job", () => {
    async function openDeleteDialog() {
      fireEvent.click(
        await screen.findByRole("button", {
          name: "More actions for Warehouse",
        }),
      );
      fireEvent.click(screen.getByRole("menuitem", { name: "Delete job…" }));
    }

    beforeEach(() => {
      vi.mocked(listJobs).mockResolvedValue([warehouse]);
      vi.mocked(listShifts).mockResolvedValue({
        items: [],
        total: 0,
        limit: 500,
        offset: 0,
      });
      vi.mocked(listLeave).mockResolvedValue([]);
    });

    it("keeps Delete job out of the header, in the more-actions menu", async () => {
      renderPage();
      await screen.findByRole("heading", { level: 1, name: "Warehouse" });

      expect(screen.queryByRole("button", { name: "Delete job…" })).toBeNull();
      fireEvent.click(
        screen.getByRole("button", { name: "More actions for Warehouse" }),
      );
      expect(
        screen.getByRole("menuitem", { name: "Delete job…" }),
      ).toBeDefined();
    });

    it("edits the job in a dialog without sending the rate", async () => {
      vi.mocked(updateJob).mockResolvedValue({ ...warehouse, name: "Depot" });
      renderPage();
      fireEvent.click(await screen.findByRole("button", { name: "Edit job" }));

      const dialog = screen.getByRole("dialog", { name: "Edit job" });
      expect(
        (within(dialog).getByLabelText("Name") as HTMLInputElement).value,
      ).toBe("Warehouse");
      expect(within(dialog).queryByLabelText("Hourly rate")).toBeNull();
      vi.mocked(listJobs).mockResolvedValue([{ ...warehouse, name: "Depot" }]);
      fireEvent.change(within(dialog).getByLabelText("Name"), {
        target: { value: "Depot" },
      });
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Save changes" }),
      );

      await waitFor(() => expect(updateJob).toHaveBeenCalled());
      const body = vi.mocked(updateJob).mock.calls[0]?.[1];
      expect(vi.mocked(updateJob).mock.calls[0]?.[0]).toBe("job-1");
      expect(body).toMatchObject({ name: "Depot" });
      expect(body).not.toHaveProperty("hourlyRate");
      expect(
        await screen.findByRole("heading", { level: 1, name: "Depot" }),
      ).toBeDefined();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("keeps the vacation values when a job with vacation is saved unchanged", async () => {
      vi.mocked(listJobs).mockResolvedValue([
        { ...warehouse, vacationHoursPerYear: "80.00" },
      ]);
      vi.mocked(updateJob).mockResolvedValue(warehouse);
      renderPage();
      fireEvent.click(await screen.findByRole("button", { name: "Edit job" }));

      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Save changes",
        }),
      );

      await waitFor(() =>
        expect(updateJob).toHaveBeenCalledWith(
          "job-1",
          expect.objectContaining({ vacationHoursPerYear: "80.00" }),
        ),
      );
    });

    it("closes the edit dialog without saving on Cancel", async () => {
      renderPage();
      fireEvent.click(await screen.findByRole("button", { name: "Edit job" }));

      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Cancel",
        }),
      );

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(updateJob).not.toHaveBeenCalled();
    });

    it("keeps the edit dialog open with the server's error when saving fails", async () => {
      vi.mocked(updateJob).mockRejectedValue(
        new ApiError(400, "Validation failed", {
          name: ["Name is required"],
        }),
      );
      renderPage();
      fireEvent.click(await screen.findByRole("button", { name: "Edit job" }));

      const dialog = screen.getByRole("dialog");
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Save changes" }),
      );

      expect(await within(dialog).findByText("Name is required")).toBeDefined();
    });

    it("asks before deleting, naming the job and its shifts", async () => {
      vi.mocked(listJobs).mockResolvedValue([{ ...warehouse, shiftCount: 3 }]);
      renderPage();
      await openDeleteDialog();

      const dialog = screen.getByRole("dialog", { name: "Delete job?" });
      expect(
        within(dialog).getByText("Its 3 logged shifts will be deleted too."),
      ).toBeDefined();
      expect(deleteJob).not.toHaveBeenCalled();
    });

    it("deletes the job once confirmed, says so, and goes back to the jobs", async () => {
      vi.mocked(listJobs).mockResolvedValue([{ ...warehouse, shiftCount: 3 }]);
      vi.mocked(deleteJob).mockResolvedValue(undefined);
      renderPage();
      await openDeleteDialog();

      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Delete job",
        }),
      );

      await waitFor(() => expect(deleteJob).toHaveBeenCalledWith("job-1"));
      expect(await screen.findByText("The jobs list")).toBeDefined();
      expect(screen.getByRole("status").textContent).toBe(
        "Warehouse and its 3 shifts deleted",
      );
    });

    it("keeps the job when the delete is cancelled", async () => {
      renderPage();
      await openDeleteDialog();

      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Cancel",
        }),
      );

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(deleteJob).not.toHaveBeenCalled();
    });

    it("keeps the dialog open with the error when the delete fails", async () => {
      vi.mocked(deleteJob).mockRejectedValue(
        new ApiError(404, "Job not found"),
      );
      renderPage();
      await openDeleteDialog();

      const dialog = screen.getByRole("dialog", { name: "Delete job?" });
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Delete job" }),
      );

      expect(await within(dialog).findByText("Job not found")).toBeDefined();
    });
  });
});

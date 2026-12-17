import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRate, deleteRate } from "../../lib/rates-api";
import { PayRateSection } from "./PayRateSection";

vi.mock("../../lib/rates-api", () => ({
  createRate: vi.fn(),
  updateRate: vi.fn(),
  deleteRate: vi.fn(),
}));

// Today is 6 December 2026: the raise on 10 December has not started yet.
vi.mock("../../lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/dates")>()),
  localNow: () => "2026-12-06T10:00",
}));

const job = {
  id: "job-1",
  rates: [
    { id: "r1", hourlyRate: "15.00", validFrom: "2000-01-01" },
    { id: "r2", hourlyRate: "17.00", validFrom: "2026-12-10" },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("PayRateSection", () => {
  it("says which days each rate covers", () => {
    render(<PayRateSection job={job} onChanged={vi.fn()} />);

    expect(screen.getByText("Until 9 December 2026")).toBeDefined();
    expect(screen.getByText("From 10 December 2026")).toBeDefined();
    expect(screen.getByText("€15.00")).toBeDefined();
    expect(screen.getByText("€17.00")).toBeDefined();
  });

  it("says what is in effect now and when the raise starts", () => {
    render(<PayRateSection job={job} onChanged={vi.fn()} />);

    expect(screen.getAllByText("In effect now")).toHaveLength(1);
    expect(screen.getByText("Starts in 4 days")).toBeDefined();
  });

  it("calls a single rate from the start", () => {
    render(
      <PayRateSection
        job={{ id: "job-1", rates: [job.rates[0]!] }}
        onChanged={vi.fn()}
      />,
    );

    expect(screen.getByText("From the start")).toBeDefined();
    expect(screen.getByText("In effect now")).toBeDefined();
  });

  it("offers no delete for the first rate", () => {
    render(<PayRateSection job={job} onChanged={vi.fn()} />);

    expect(
      screen.getAllByRole("button", { name: /delete rate/i }),
    ).toHaveLength(1);
  });

  it("adds a raise and reloads", async () => {
    vi.mocked(createRate).mockResolvedValue({
      id: "r3",
      hourlyRate: "15.00",
      validFrom: "2100-01-01",
    });
    const onChanged = vi.fn();
    render(<PayRateSection job={job} onChanged={onChanged} />);

    fireEvent.click(screen.getByRole("button", { name: /raise from a date/i }));
    fireEvent.change(await screen.findByLabelText(/hourly rate/i), {
      target: { value: "15.00" },
    });
    fireEvent.change(screen.getByLabelText(/valid from/i), {
      target: { value: "2100-01-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save rate" }));

    await waitFor(() =>
      expect(createRate).toHaveBeenCalledWith("job-1", {
        hourlyRate: "15.00",
        validFrom: "2100-01-01",
      }),
    );
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("deletes a raise after confirming", async () => {
    vi.mocked(deleteRate).mockResolvedValue(undefined);
    const onChanged = vi.fn();
    render(<PayRateSection job={job} onChanged={onChanged} />);

    fireEvent.click(screen.getByRole("button", { name: /delete rate/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete rate" }));

    await waitFor(() => expect(deleteRate).toHaveBeenCalledWith("job-1", "r2"));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <PayRateSection job={job} onChanged={vi.fn()} />,
    );
    expect((await axe(container)).violations).toHaveLength(0);
  });
});

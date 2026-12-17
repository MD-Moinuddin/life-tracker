import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";
import { RateForm } from "./RateForm";

vi.mock("../../lib/dates", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/dates")>()),
  localNow: () => "2026-10-07T12:00",
}));

describe("RateForm", () => {
  it("submits the rate and the start date", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <RateForm isFirst={false} submitLabel="Save rate" onSubmit={onSubmit} />,
    );

    fireEvent.change(screen.getByLabelText(/hourly rate/i), {
      target: { value: "14,60" },
    });
    fireEvent.change(screen.getByLabelText(/valid from/i), {
      target: { value: "2027-01-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save rate" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        hourlyRate: "14.60",
        validFrom: "2027-01-01",
      }),
    );
  });

  it("starts a new raise on 1 January of next year", () => {
    render(
      <RateForm isFirst={false} submitLabel="Save rate" onSubmit={vi.fn()} />,
    );

    expect(
      (screen.getByLabelText(/valid from/i) as HTMLInputElement).value,
    ).toBe("2027-01-01");
  });

  it("asks for a valid rate and a date", async () => {
    const onSubmit = vi.fn();
    render(
      <RateForm isFirst={false} submitLabel="Save rate" onSubmit={onSubmit} />,
    );

    fireEvent.change(screen.getByLabelText(/valid from/i), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save rate" }));

    expect(await screen.findByText(/enter the hourly rate/i)).toBeDefined();
    expect(screen.getByText(/pick the date/i)).toBeDefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("warns that a past date also changes days that already passed", () => {
    render(
      <RateForm isFirst={false} submitLabel="Save rate" onSubmit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText(/valid from/i), {
      target: { value: "2020-01-01" },
    });

    expect(screen.getByText(/already passed/i)).toBeDefined();
  });

  it("does not let the first rate move", () => {
    render(
      <RateForm
        isFirst
        initial={{ hourlyRate: "13.90", validFrom: "2000-01-01" }}
        submitLabel="Save rate"
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText(/valid from/i)).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <RateForm isFirst={false} submitLabel="Save rate" onSubmit={vi.fn()} />,
    );
    expect((await axe(container)).violations).toHaveLength(0);
  });
});

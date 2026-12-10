import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Shift } from "../../lib/shifts-api";
import { makeShift } from "../../test/fixtures";
import { ShiftRow } from "./ShiftRow";

function renderRow(
  shift: Shift = makeShift(),
  props: Partial<Parameters<typeof ShiftRow>[0]> = {},
) {
  return render(
    <ul>
      <ShiftRow shift={shift} today="2026-10-01" {...props} />
    </ul>,
  );
}

function setPhone(isPhone: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isPhone,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ShiftRow", () => {
  it("shows the job, the times, the earnings and the worked time", () => {
    renderRow(makeShift({ workedMinutes: 450, notes: "Early start" }));

    expect(screen.getByText("Warehouse")).toBeDefined();
    expect(screen.getByRole("listitem").textContent).toContain(
      "Sat 3 Oct, 09:00 to 17:00, 7h 30m",
    );
    expect(screen.getByText("09:00 to 17:00 · 7h 30m")).toBeDefined();
    expect(screen.getByText("€90.00")).toBeDefined();
    expect(screen.getByText("Early start")).toBeDefined();
  });

  it("starts with the times instead of the job where the page names the job", () => {
    renderRow(makeShift({ workedMinutes: 450 }), { showJob: false });

    expect(screen.queryByText("Warehouse")).toBeNull();
    expect(screen.getByText("09:00 to 17:00")).toBeDefined();
    expect(screen.getByText("7h 30m")).toBeDefined();
    expect(screen.getByText("€90.00")).toBeDefined();
  });

  it("marks a shift that ends the next day", () => {
    renderRow(
      makeShift({
        startTime: "22:00",
        endTime: "02:00",
        endDate: "2026-10-04",
        workedMinutes: 240,
      }),
    );

    expect(screen.getByRole("listitem").textContent).toContain(
      "22:00 to 02:00 (next day)",
    );
  });

  it("shows a friendly label for a day that is close", () => {
    renderRow(makeShift({ date: "2026-10-03" }), { today: "2026-10-01" });

    expect(screen.getByText("In 2 days")).toBeDefined();
  });

  it("draws Today as the strong label", () => {
    renderRow(makeShift({ date: "2026-10-01" }), { today: "2026-10-01" });

    expect(screen.getByText("Today").className).toContain("bg-accent");
  });

  it("can leave the day label out where a heading already says it", () => {
    renderRow(makeShift({ date: "2026-10-01" }), {
      today: "2026-10-01",
      showRelativeDay: false,
    });

    expect(screen.queryByText("Today")).toBeNull();
  });

  it("has no label for a day further away", () => {
    renderRow(makeShift({ date: "2026-12-01" }));

    expect(screen.queryByText(/^In \d+ days$/)).toBeNull();
  });

  it("marks the job with its colour on the left edge", () => {
    renderRow();

    expect(screen.getByRole("listitem").className).toMatch(/border-l-job-\d/);
  });

  it("highlights the next shift", () => {
    renderRow(makeShift(), { isNext: true });

    expect(screen.getByRole("listitem").className).toContain("bg-accent-soft");
  });

  it("has an action menu named after the shift, with Edit and Delete", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const shift = makeShift();
    renderRow(shift, { onEdit, onDelete });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actions for Warehouse, Sat 3 Oct, 09:00 to 17:00",
      }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit shift" }));
    expect(onEdit).toHaveBeenCalledWith(shift);

    fireEvent.click(screen.getByRole("button", { name: /^Actions for / }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete shift…" }));
    expect(onDelete).toHaveBeenCalledWith(shift);
  });

  it("offers only the actions it was given", () => {
    renderRow(makeShift(), { onEdit: vi.fn() });

    fireEvent.click(screen.getByRole("button", { name: /^Actions for / }));

    expect(screen.getAllByRole("menuitem")).toHaveLength(1);
    expect(
      screen.queryByRole("menuitem", { name: "Delete shift…" }),
    ).toBeNull();
  });

  it("has no menu without handlers", () => {
    renderRow();

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the times in words, with the next day named, and no job type", () => {
    renderRow(
      makeShift({
        startTime: "18:00",
        endTime: "00:00",
        endDate: "2026-10-04",
        workedMinutes: 360,
      }),
    );

    expect(screen.getByText("18:00 to 00:00 (next day) · 6h")).toBeDefined();
    expect(screen.queryByText("Part-time job")).toBeNull();
  });

  it("opens the shift to edit when the row is pressed on a screen", () => {
    const onEdit = vi.fn();
    const shift = makeShift();
    renderRow(shift, { onEdit, onDelete: vi.fn() });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Edit Warehouse, Sat 3 Oct, 09:00 to 17:00",
      }),
    );

    expect(onEdit).toHaveBeenCalledWith(shift);
  });

  it("is not pressable without handlers", () => {
    renderRow();

    expect(screen.queryByRole("button")).toBeNull();
  });

  describe("on a phone", () => {
    it("opens a sheet with Edit, Delete and Cancel when the row is pressed", () => {
      setPhone(true);
      const onEdit = vi.fn();
      const onDelete = vi.fn();
      const shift = makeShift();
      renderRow(shift, { onEdit, onDelete });

      fireEvent.click(
        screen.getByRole("button", {
          name: "Actions for Warehouse, Sat 3 Oct, 09:00 to 17:00",
        }),
      );
      const sheet = within(screen.getByRole("dialog", { hidden: true }));
      expect(
        sheet.getByRole("button", { name: "Cancel", hidden: true }),
      ).toBeDefined();

      fireEvent.click(
        sheet.getByRole("button", { name: "Edit shift", hidden: true }),
      );
      expect(onEdit).toHaveBeenCalledWith(shift);
      expect(onDelete).not.toHaveBeenCalled();
    });

    it("deletes from the sheet", () => {
      setPhone(true);
      const onDelete = vi.fn();
      const shift = makeShift();
      renderRow(shift, { onEdit: vi.fn(), onDelete });

      fireEvent.click(screen.getByRole("button", { name: /^Actions for / }));
      fireEvent.click(
        screen.getByRole("button", { name: "Delete shift…", hidden: true }),
      );

      expect(onDelete).toHaveBeenCalledWith(shift);
    });

    it("closes the sheet on Cancel without doing anything", () => {
      setPhone(true);
      const onEdit = vi.fn();
      renderRow(makeShift(), { onEdit, onDelete: vi.fn() });

      fireEvent.click(screen.getByRole("button", { name: /^Actions for / }));
      fireEvent.click(
        screen.getByRole("button", { name: "Cancel", hidden: true }),
      );

      expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
      expect(onEdit).not.toHaveBeenCalled();
    });
  });
});

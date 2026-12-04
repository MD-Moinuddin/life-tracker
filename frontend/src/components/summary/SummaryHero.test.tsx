import { leave40h, noLeave } from "../../test/fixtures";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SummaryHero } from "./SummaryHero";
import source from "./SummaryHero.tsx?raw";

describe("SummaryHero", () => {
  const week = {
    earnedMinutes: 720,
    plannedMinutes: 2265,
    earnedAmount: "174.00",
    plannedAmount: "549.00",
    leave: noLeave,
  };

  it("says in one sentence how much is earned of how much is planned", () => {
    render(<SummaryHero totals={week} />);

    const totals = screen.getByRole("region", { name: "Totals" });
    expect(totals.querySelector("p")?.textContent).toBe(
      "You have earned €174.00 of €549.00 planned.",
    );
  });

  it("shows earned so far, still to come and total planned, which add up", () => {
    render(<SummaryHero totals={week} />);

    const totals = within(screen.getByRole("region", { name: "Totals" }));
    expect(totals.getByText("earned so far")).toBeDefined();
    expect(totals.getByText("12h finished")).toBeDefined();
    expect(totals.getByText("still to come")).toBeDefined();
    // 549.00 - 174.00, and 37h 45m - 12h.
    expect(totals.getByText("€375.00")).toBeDefined();
    expect(totals.getByText("25h 45m to go")).toBeDefined();
    expect(totals.getByText("total planned")).toBeDefined();
    expect(totals.getAllByText("€549.00").length).toBeGreaterThan(0);
    expect(totals.getByText("37h 45m scheduled")).toBeDefined();
  });

  it("no longer shows a percentage", () => {
    render(<SummaryHero totals={week} />);

    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("reads the bar as the amount earned of the amount planned", () => {
    render(<SummaryHero totals={week} />);

    const bar = screen.getByRole("progressbar", {
      name: "Planned earnings so far",
    });
    expect(bar.getAttribute("aria-valuetext")).toBe("€174.00 of €549.00");
  });

  it("handles a period with nothing planned", () => {
    render(
      <SummaryHero
        totals={{
          earnedMinutes: 0,
          plannedMinutes: 0,
          earnedAmount: "0.00",
          plannedAmount: "0.00",
          leave: noLeave,
        }}
      />,
    );

    expect(screen.getByText("still to come")).toBeDefined();
    expect(screen.getByText("0m to go")).toBeDefined();
  });

  describe("with paid leave", () => {
    const withLeave = {
      earnedMinutes: 2160,
      plannedMinutes: 4320,
      earnedAmount: "504.00",
      plannedAmount: "1008.00",
      leave: leave40h,
    };

    it("adds earned leave to Earned and says how it is made up", () => {
      render(<SummaryHero totals={withLeave} />);

      const totals = screen.getByRole("region", { name: "Totals" });
      expect(within(totals).getAllByText("€1,064.00").length).toBeGreaterThan(
        0,
      );
      expect(
        within(totals).getByText("worked €504.00 + paid leave €560.00"),
      ).toBeDefined();
      expect(within(totals).queryByText("36h finished")).toBeNull();
    });

    it("plans worked and leave together", () => {
      render(<SummaryHero totals={withLeave} />);

      const totals = screen.getByRole("region", { name: "Totals" });
      expect(within(totals).getAllByText("€1,568.00").length).toBeGreaterThan(
        0,
      );
      expect(within(totals).getByText("112h scheduled")).toBeDefined();
      // Still to come: 1,568.00 - 1,064.00, and 112h - 76h.
      expect(within(totals).getByText("€504.00")).toBeDefined();
      expect(within(totals).getByText("36h to go")).toBeDefined();
    });

    it("adds a Paid leave stat with the hours taken", () => {
      render(<SummaryHero totals={withLeave} />);

      const totals = screen.getByRole("region", { name: "Totals" });
      expect(within(totals).getByText("Paid leave")).toBeDefined();
      expect(within(totals).getByText("€560.00")).toBeDefined();
      expect(within(totals).getByText("40h taken")).toBeDefined();
    });

    it("puts the sun next to the words Paid leave", () => {
      render(<SummaryHero totals={withLeave} />);

      const label = screen.getByText("Paid leave");
      expect(label.querySelector("svg")).not.toBeNull();
      expect(label.textContent).toBe("Paid leave");
    });

    it("writes every class string out in full", () => {
      expect(source).not.toMatch(/\.replace\(/);
      expect(source).not.toMatch(/["`\s]![a-z]/);
    });

    it("shows no Paid leave stat when none is planned", () => {
      render(<SummaryHero totals={{ ...withLeave, leave: noLeave }} />);

      expect(screen.queryByText("Paid leave")).toBeNull();
      expect(screen.getByText("36h finished")).toBeDefined();
    });

    it("shows the stat for leave that is only planned, with zero taken", () => {
      render(
        <SummaryHero
          totals={{
            ...withLeave,
            leave: { ...leave40h, earnedMinutes: 0, earnedAmount: "0.00" },
          }}
        />,
      );

      expect(screen.getByText("Paid leave")).toBeDefined();
      expect(screen.getByText("0m taken")).toBeDefined();
      expect(
        screen.getByText("worked €504.00 + paid leave €0.00"),
      ).toBeDefined();
    });

    it("uses only design tokens", () => {
      const { container } = render(<SummaryHero totals={withLeave} />);

      expect(container.innerHTML).not.toMatch(/slate-|indigo-|red-/);
    });
  });
});

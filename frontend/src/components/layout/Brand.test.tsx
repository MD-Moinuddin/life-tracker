import { APP_NAME } from "../../lib/app-name";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Brand } from "./Brand";

describe("Brand", () => {
  it("shows the product name", () => {
    render(<Brand />);

    expect(screen.getByText(APP_NAME)).toBeDefined();
  });

  it("hides the decorative logo mark from screen readers", () => {
    const { container } = render(<Brand />);

    const mark = container.querySelector("svg");
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(mark?.querySelector("rect")?.getAttribute("class")).toContain(
      "fill-accent",
    );
  });

  it("appends extra classes to the base look", () => {
    render(<Brand className="text-base" />);

    const brand = screen.getByText(APP_NAME);
    expect(brand.className).toContain("text-base");
    expect(brand.className).toContain("font-bold");
  });
});

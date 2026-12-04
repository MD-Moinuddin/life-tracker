import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import favicon from "../../../public/favicon.svg?raw";
import { LogoMark } from "./LogoMark";

describe("LogoMark", () => {
  it("is decorative and takes the size from its class", () => {
    const { container } = render(<LogoMark className="h-7 w-7" />);

    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("class")).toContain("h-7");
  });

  it("draws the ring and the euro with shapes, not text", () => {
    const { container } = render(<LogoMark />);

    expect(container.querySelector("text")).toBeNull();
    expect(container.querySelectorAll("circle")).toHaveLength(2);
  });

  it("uses only design tokens", () => {
    const { container } = render(<LogoMark />);

    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it("matches the favicon shapes, so the two stay in step", () => {
    const { container } = render(<LogoMark />);

    for (const path of container.querySelectorAll("path")) {
      expect(favicon).toContain(`d="${path.getAttribute("d")}"`);
    }
    expect(favicon).toContain('stroke-dasharray="75 107"');
  });
});

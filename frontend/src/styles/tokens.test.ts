import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../lib/contrast.ts";

// Read from disk rather than `?raw`: Tailwind's Vite plugin compiles the
// stylesheet and drops unused @theme variables, which left the import empty.
const tokensCss = readFileSync(join(__dirname, "tokens.css"), "utf8");

function color(name: string): string {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(
    tokensCss,
  );
  if (!match?.[1]) {
    throw new Error(`Token --color-${name} not found in tokens.css`);
  }
  return match[1];
}

// [text colour, background colour] for every pair the UI renders.
const TEXT_PAIRS: [string, string][] = [
  ["ink", "page"],
  ["ink", "surface"],
  ["ink", "neutral-soft"],
  ["ink-muted", "page"],
  ["ink-muted", "surface"],
  ["ink-muted", "neutral-soft"],
  ["on-accent", "accent"],
  ["on-accent", "accent-hover"],
  ["on-accent", "danger"],
  ["on-accent", "danger-hover"],
  ["accent", "surface"],
  ["accent", "page"],
  ["accent", "accent-soft"],
  ["accent-hover", "surface"],
  ["accent-hover", "page"],
  ["accent-ink", "accent-soft"],
  ["success", "surface"],
  ["success-ink", "success-soft"],
  ["warning-ink", "warning-soft"],
  ["danger", "surface"],
  ["danger", "page"],
  ["danger", "danger-soft"],
  ["danger-ink", "danger-soft"],
  ["leave-ink", "leave-soft"],
];

// [UI component colour, neighbouring colour]. Boundaries and indicators of
// controls need 3:1 (WCAG 1.4.11 non-text contrast).
const NON_TEXT_PAIRS: [string, string][] = [
  ["control-border", "surface"],
  ["control-border", "page"],
  ["control-border", "neutral-soft"],
  ["accent", "page"],
  ["accent", "surface"],
  ["accent", "neutral-soft"],
  ["warning", "neutral-soft"],
  ["warning", "surface"],
  ["danger", "surface"],
  ["danger", "page"],
  ["job-1", "surface"],
  ["job-2", "surface"],
  ["job-3", "surface"],
  ["job-4", "surface"],
  ["job-5", "surface"],
  ["job-6", "surface"],
  ["leave", "surface"],
  ["leave-edge", "surface"],
];

describe("design tokens", () => {
  it.each(TEXT_PAIRS)("%s text on %s meets WCAG AA (4.5:1)", (text, bg) => {
    expect(contrastRatio(color(text), color(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NON_TEXT_PAIRS)(
    "%s against %s meets WCAG non-text contrast (3:1)",
    (component, neighbour) => {
      expect(
        contrastRatio(color(component), color(neighbour)),
      ).toBeGreaterThanOrEqual(3);
    },
  );

  it("finds every token it is asked about", () => {
    expect(() => color("does-not-exist")).toThrow(/not found/);
  });
});

describe("light colour scheme", () => {
  const indexCss = readFileSync(join(__dirname, "..", "index.css"), "utf8");
  const indexHtml = readFileSync(
    join(__dirname, "..", "..", "index.html"),
    "utf8",
  );

  it("tells the browser the app is light, so its own controls are drawn light", () => {
    expect(indexCss).toMatch(/:root\s*{\s*color-scheme:\s*light;/);
  });

  it("says so before the stylesheet loads, so nothing flashes dark", () => {
    expect(indexHtml).toContain('<meta name="color-scheme" content="light" />');
  });
});

// A colour at some opacity over a solid background, as the browser draws it.
function blend(top: string, alpha: number, bottom: string): string {
  const mix = (start: number) => {
    const a = parseInt(top.slice(start, start + 2), 16);
    const b = parseInt(bottom.slice(start, start + 2), 16);
    return Math.round(a * alpha + b * (1 - alpha))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

describe("shift blocks tinted in the job colour", () => {
  // The week board fills a block with the job colour at 10% over the surface,
  // and writes the time and money in ink and the job name in ink-muted.
  it.each([1, 2, 3, 4, 5, 6])(
    "keep ink and ink-muted readable on job-%i (4.5:1)",
    (n) => {
      const tint = blend(color(`job-${n}`), 0.1, color("surface"));
      expect(contrastRatio(color("ink"), tint)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color("ink-muted"), tint)).toBeGreaterThanOrEqual(
        4.5,
      );
    },
  );

  it("keep ink-muted readable on the tinted weekend columns (4.5:1)", () => {
    const weekend = blend(color("neutral-soft"), 0.5, color("surface"));
    expect(contrastRatio(color("ink-muted"), weekend)).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});

describe("the focus ring", () => {
  const indexCss = readFileSync(join(__dirname, "..", "index.css"), "utf8");

  it("is 3px wide, in the accent colour", () => {
    expect(indexCss).toMatch(
      /:focus-visible\s*\{\s*outline:\s*3px solid var\(--color-accent\)/,
    );
  });

  it("is visible against the page and the surface (3:1)", () => {
    expect(
      contrastRatio(color("accent"), color("page")),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contrastRatio(color("accent"), color("surface")),
    ).toBeGreaterThanOrEqual(3);
  });

  it("is switched off for no one, and motion is cut for those who ask", () => {
    expect(indexCss).toContain("prefers-reduced-motion: reduce");
    expect(indexCss).not.toMatch(/outline:\s*none/);
  });
});

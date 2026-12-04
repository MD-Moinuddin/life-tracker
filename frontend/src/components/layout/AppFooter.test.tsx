import { APP_NAME } from "../../lib/app-name";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppFooter } from "./AppFooter";

describe("AppFooter", () => {
  it("is the page's footer landmark with the brand and the year", () => {
    render(
      <MemoryRouter>
        <AppFooter />
      </MemoryRouter>,
    );

    const footer = screen.getByRole("contentinfo");
    expect(footer.textContent).toContain(APP_NAME);
    expect(footer.textContent).toContain(`© ${new Date().getFullYear()}`);
  });

  it("links the brand back to the dashboard", () => {
    render(
      <MemoryRouter>
        <AppFooter />
      </MemoryRouter>,
    );

    expect(
      screen
        .getByRole("link", { name: new RegExp(APP_NAME) })
        .getAttribute("href"),
    ).toBe("/dashboard");
  });
});

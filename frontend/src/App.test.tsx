import { APP_NAME } from "./lib/app-name";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { LANDING_HEADLINE } from "./components/landing/landing-content";
import { ApiError } from "./lib/api-client";
import { refresh } from "./lib/auth-api";
import { startDemoSession } from "./lib/demo/demo-session";
import { hasSessionHint, saveSessionHint } from "./lib/session-hint";
import { useAuthStore } from "./store/auth-store";

vi.mock("./lib/auth-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./lib/auth-api")>()),
  refresh: vi.fn(),
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  // A visitor with no valid session cookie.
  vi.mocked(refresh).mockRejectedValue(new Error("no session"));
});

afterEach(() => {
  useAuthStore.setState({
    user: null,
    accessToken: null,
    isInitialized: false,
  });
});

describe("App routing for a logged-out visitor", () => {
  it("shows the landing page at /", async () => {
    renderAt("/");

    expect(
      await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE }),
    ).toBeDefined();
  });

  it("shows the landing page for an unknown URL", async () => {
    renderAt("/nope");

    expect(
      await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE }),
    ).toBeDefined();
  });

  it("sends every protected page to the homepage, not the login form", async () => {
    for (const path of ["/dashboard", "/jobs", "/shifts", "/summary"]) {
      const { unmount } = renderAt(path);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: LANDING_HEADLINE,
        }),
      ).toBeDefined();
      expect(
        screen.queryByRole("heading", { name: "Welcome back" }),
      ).toBeNull();
      unmount();
      useAuthStore.setState({ isInitialized: false });
    }
  });

  it("takes the logo on the login page back to the landing page", async () => {
    renderAt("/login");

    fireEvent.click(
      (
        await screen.findAllByRole("link", { name: APP_NAME })
      )[0] as HTMLElement,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE }),
    ).toBeDefined();
  });

  it("keeps /login and /signup working", async () => {
    const { unmount } = renderAt("/login");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Welcome back" }),
    ).toBeDefined();
    unmount();

    renderAt("/signup");
    expect(await screen.findByRole("heading", { level: 1 })).toBeDefined();
  });

  it("shows the forgot password page", async () => {
    renderAt("/forgot-password");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Reset your password",
      }),
    ).toBeDefined();
  });

  it("shows the reset password page, and an invalid-link message without a token", async () => {
    renderAt("/reset-password");

    expect(
      await screen.findByText("This reset link is invalid or has expired."),
    ).toBeDefined();
  });

  it("shows the new password form when the link has a token", async () => {
    renderAt("/reset-password?token=abc123");

    expect(await screen.findByLabelText("New password")).toBeDefined();
  });
});

describe("App session restore", () => {
  it("does not wait for the server when the visitor never signed in", async () => {
    renderAt("/");

    expect(
      await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE }),
    ).toBeDefined();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("tries to restore the session when the visitor signed in before", async () => {
    saveSessionHint();

    renderAt("/");

    await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("forgets the hint when the server rejects the session", async () => {
    saveSessionHint();
    vi.mocked(refresh).mockRejectedValue(new ApiError(401, "Unauthorized"));

    renderAt("/");

    await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE });
    expect(hasSessionHint()).toBe(false);
  });

  it("keeps the hint when the server cannot be reached", async () => {
    saveSessionHint();
    vi.mocked(refresh).mockRejectedValue(new TypeError("Failed to fetch"));

    renderAt("/");

    await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE });
    expect(hasSessionHint()).toBe(true);
  });
});

describe("leaving the demo from the banner", () => {
  async function startInDemo() {
    startDemoSession("2026-11-17");
    useAuthStore.setState({ isInitialized: true });
    renderAt("/dashboard");
    await screen.findByRole("region", { name: "Demo mode" });
  }

  it("Sign up goes to the signup page, not the homepage", async () => {
    await startInDemo();

    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(
      await screen.findByRole("heading", { name: "Create your account" }),
    ).toBeDefined();
  });

  it("Exit demo goes to the homepage", async () => {
    await startInDemo();

    fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: LANDING_HEADLINE }),
    ).toBeDefined();
  });
});

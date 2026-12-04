import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "./app-name";

// Read from disk because these files are outside src (and the backend is
// outside the frontend); excluded from tsc like styles/tokens.test.ts, which
// does the same.
const html = readFileSync(join(__dirname, "../../index.html"), "utf8");
const backendName = readFileSync(
  join(__dirname, "../../../backend/src/lib/app-name.ts"),
  "utf8",
);

describe("APP_NAME", () => {
  it("is the name in the page title and the social title", () => {
    expect(html).toContain(
      `<title>${APP_NAME}: work, shifts and earnings</title>`,
    );
    expect(html).toContain(`content="${APP_NAME}: work, shifts and earnings"`);
  });

  it("is the name on the backend's emails", () => {
    expect(backendName).toContain(`APP_NAME = "${APP_NAME}"`);
  });
});

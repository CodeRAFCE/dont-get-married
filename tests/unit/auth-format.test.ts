import { describe, expect, it } from "vitest";
import { maskEmail, safeNextPath } from "@/features/auth/format";

describe("maskEmail", () => {
  it("keeps the first and last characters of the local part", () => {
    expect(maskEmail(" priya@example.com ")).toBe("p•••a@example.com");
  });

  it("handles very short local parts and invalid input", () => {
    expect(maskEmail("pr@example.com")).toBe("p•@example.com");
    expect(maskEmail("not-an-email")).toBe("not-an-email");
  });
});

describe("safeNextPath", () => {
  it("allows same-site paths", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/onboarding?step=2")).toBe("/onboarding?step=2");
  });

  it("falls back to home for anything that could leave the site", () => {
    for (const path of [
      "//evil.example",
      "https://evil.example",
      "/\\evil.example",
      "dashboard",
      undefined,
      42,
    ]) {
      expect(safeNextPath(path)).toBe("/");
    }
  });
});

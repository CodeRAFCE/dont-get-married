import { describe, expect, it } from "vitest";
import {
  FIELD_MESSAGES,
  loginSchema,
  meetsPasswordRequirements,
  PASSWORD_REQUIREMENTS,
  registerSchema,
  resetPasswordSchema,
  validateForm,
} from "@/features/auth/validation";

const validRegistration = {
  fullName: "Priya Sharma",
  email: "priya@example.com",
  password: "Mehendi2027",
};

describe("password requirements", () => {
  it("accepts 8 to 64 characters with a letter and a number", () => {
    expect(meetsPasswordRequirements("abcdefg1")).toBe(true);
    expect(meetsPasswordRequirements(`a1${"x".repeat(62)}`)).toBe(true);
  });

  it("rejects 7 or 65 characters", () => {
    expect(meetsPasswordRequirements("abcdef1")).toBe(false);
    expect(meetsPasswordRequirements(`a1${"x".repeat(63)}`)).toBe(false);
  });

  it("requires both a letter and a number", () => {
    expect(meetsPasswordRequirements("12345678")).toBe(false);
    expect(meetsPasswordRequirements("abcdefgh")).toBe(false);
  });

  it("counts an emoji as one character and accepts non-Latin letters", () => {
    const length = PASSWORD_REQUIREMENTS.find(({ id }) => id === "length");
    expect(length?.isMet(`a1${"😀".repeat(6)}`)).toBe(true);
    expect(meetsPasswordRequirements("प्रिया2027ab")).toBe(true);
  });
});

describe("validateForm", () => {
  it("trims the email and returns parsed data", () => {
    const result = validateForm(loginSchema, {
      email: "  priya@example.com ",
      password: "anything",
    });
    expect(result).toEqual({
      ok: true,
      data: { email: "priya@example.com", password: "anything" },
    });
  });

  it("reports one message per field, starting with the required message", () => {
    const result = validateForm(loginSchema, { email: " ", password: "" });
    expect(result).toEqual({
      ok: false,
      errors: {
        email: FIELD_MESSAGES.emailEmpty,
        password: FIELD_MESSAGES.passwordEmpty,
      },
    });
  });

  it("rejects a malformed email", () => {
    const result = validateForm(loginSchema, {
      email: "priya@example",
      password: "x",
    });
    expect(result.ok ? null : result.errors.email).toBe(
      FIELD_MESSAGES.emailInvalid,
    );
  });

  it("does not apply strength rules at log in", () => {
    expect(
      validateForm(loginSchema, { email: "a@example.com", password: "1" }).ok,
    ).toBe(true);
  });

  it("validates registration names and password strength", () => {
    expect(validateForm(registerSchema, validRegistration).ok).toBe(true);
    const result = validateForm(registerSchema, {
      ...validRegistration,
      fullName: "x".repeat(101),
      password: "short",
    });
    expect(result.ok ? null : result.errors).toEqual({
      fullName: FIELD_MESSAGES.nameLong,
      password: FIELD_MESSAGES.passwordWeak,
    });
  });

  it("reports a password mismatch even when the new password is weak", () => {
    const result = validateForm(resetPasswordSchema, {
      password: "weak",
      confirmPassword: "different",
    });
    expect(result.ok ? null : result.errors).toEqual({
      password: FIELD_MESSAGES.passwordWeak,
      confirmPassword: FIELD_MESSAGES.confirmMismatch,
    });
  });

  it("asks for confirmation before comparing", () => {
    const result = validateForm(resetPasswordSchema, {
      password: "",
      confirmPassword: "",
    });
    expect(result.ok ? null : result.errors).toEqual({
      password: FIELD_MESSAGES.resetPasswordEmpty,
      confirmPassword: FIELD_MESSAGES.confirmEmpty,
    });
  });
});

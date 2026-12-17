import { describe, expect, it } from "vitest";
import { COVER_MAX_BYTES } from "@/features/onboarding/constants";
import {
  COVER_ERRORS,
  DETAILS_ERRORS,
  EMAIL_ERRORS,
} from "@/features/onboarding/copy";
import {
  daysUntilWedding,
  effectiveTitle,
  formatFileSize,
  suggestTitle,
  validateCoverFile,
  validateDetails,
  validateFamilyEmail,
  validatePartnerEmail,
} from "@/features/onboarding/format";
import type { WeddingDetails } from "@/features/onboarding/types";
import { initialsFromEmail, initialsFromName } from "@/lib/initials";

const TODAY = "2026-12-08";

function details(overrides: Partial<WeddingDetails> = {}): WeddingDetails {
  return {
    partnerOne: "Ananya",
    partnerTwo: "Kabir",
    title: "",
    titleEdited: false,
    weddingDate: "2027-02-14",
    timezone: "Asia/Kolkata",
    location: "",
    description: "",
    ...overrides,
  };
}

describe("wedding title", () => {
  it("suggests a title once both names are filled in", () => {
    expect(suggestTitle(" Ananya ", "Kabir")).toBe("Ananya & Kabir’s Wedding");
    expect(suggestTitle("Ananya", "  ")).toBe("");
  });

  it("uses the suggestion until the organizer edits the title", () => {
    expect(effectiveTitle(details())).toBe("Ananya & Kabir’s Wedding");
    expect(
      effectiveTitle(details({ titleEdited: true, title: "Our big day" })),
    ).toBe("Our big day");
  });
});

describe("validateDetails", () => {
  it("accepts both names and a date from today", () => {
    expect(validateDetails(details({ weddingDate: TODAY }), TODAY)).toEqual({});
  });

  it("requires both names and a date", () => {
    expect(
      validateDetails(
        details({ partnerOne: " ", partnerTwo: "", weddingDate: "" }),
        TODAY,
      ),
    ).toEqual({
      partnerOne: DETAILS_ERRORS.partnerOne,
      partnerTwo: DETAILS_ERRORS.partnerTwo,
      weddingDate: DETAILS_ERRORS.dateMissing,
    });
  });

  it("rejects yesterday", () => {
    expect(
      validateDetails(details({ weddingDate: "2026-12-07" }), TODAY)
        .weddingDate,
    ).toBe(DETAILS_ERRORS.datePast);
  });

  it("allows exactly five years ahead, not a day more", () => {
    expect(
      validateDetails(details({ weddingDate: "2031-12-08" }), TODAY)
        .weddingDate,
    ).toBeUndefined();
    expect(
      validateDetails(details({ weddingDate: "2031-12-09" }), TODAY)
        .weddingDate,
    ).toBe(DETAILS_ERRORS.dateTooFar);
  });

  it("holds text fields to the wedding API's limits", () => {
    const ok = details({
      weddingDate: TODAY,
      partnerOne: "a".repeat(80),
      location: "l".repeat(120),
      description: "d".repeat(280),
    });
    expect(validateDetails(ok, TODAY)).toEqual({});
    expect(
      validateDetails(
        details({
          weddingDate: TODAY,
          partnerTwo: "b".repeat(81),
          location: "l".repeat(121),
          description: "d".repeat(281),
        }),
        TODAY,
      ),
    ).toEqual({
      partnerTwo: DETAILS_ERRORS.tooLong(80),
      location: DETAILS_ERRORS.tooLong(120),
      description: DETAILS_ERRORS.tooLong(280),
    });
  });

  it("checks only a title the user typed, not a long suggestion", () => {
    const longNames = {
      partnerOne: "a".repeat(60),
      partnerTwo: "b".repeat(60),
    };
    expect(
      validateDetails(details({ weddingDate: TODAY, ...longNames }), TODAY),
    ).toEqual({});
    expect(
      validateDetails(
        details({
          weddingDate: TODAY,
          title: "t".repeat(121),
          titleEdited: true,
        }),
        TODAY,
      ).title,
    ).toBe(DETAILS_ERRORS.tooLong(120));
  });
});

describe("daysUntilWedding", () => {
  it("counts whole days and ignores past or missing dates", () => {
    expect(daysUntilWedding("2027-02-14", TODAY)).toBe(68);
    expect(daysUntilWedding(TODAY, TODAY)).toBe(0);
    expect(daysUntilWedding("2026-12-01", TODAY)).toBeNull();
    expect(daysUntilWedding("", TODAY)).toBeNull();
  });
});

describe("invitation emails", () => {
  it("checks the partner's address", () => {
    expect(validatePartnerEmail("", "priya@example.com")).toBe(
      EMAIL_ERRORS.partnerEmpty,
    );
    expect(validatePartnerEmail("kabir@", "priya@example.com")).toBe(
      EMAIL_ERRORS.invalid,
    );
    expect(
      validatePartnerEmail(" PRIYA@example.com ", "priya@example.com"),
    ).toBe(EMAIL_ERRORS.partnerOwn);
    expect(
      validatePartnerEmail("kabir@example.com", "priya@example.com"),
    ).toBeNull();
  });

  it("rejects family emails already used elsewhere", () => {
    const context = {
      ownEmail: "priya@example.com",
      partnerEmail: "kabir@example.com",
      listed: ["meera@example.com"],
    };
    expect(validateFamilyEmail("", context)).toBe(EMAIL_ERRORS.familyEmpty);
    expect(validateFamilyEmail("priya@example.com", context)).toBe(
      EMAIL_ERRORS.familyOwn,
    );
    expect(validateFamilyEmail("Kabir@Example.com", context)).toBe(
      EMAIL_ERRORS.familyPartner,
    );
    expect(validateFamilyEmail("meera@example.com", context)).toBe(
      EMAIL_ERRORS.familyDuplicate,
    );
    expect(validateFamilyEmail("dadi@example.com", context)).toBeNull();
  });
});

describe("validateCoverFile", () => {
  it("accepts JPG, PNG and WebP up to exactly 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) {
      expect(validateCoverFile({ type, size: COVER_MAX_BYTES })).toBeNull();
    }
  });

  it("rejects other types and anything over 10 MB", () => {
    expect(validateCoverFile({ type: "image/gif", size: 1000 })).toEqual(
      COVER_ERRORS.type,
    );
    expect(
      validateCoverFile({ type: "image/png", size: COVER_MAX_BYTES + 1 }),
    ).toEqual(COVER_ERRORS.size("10.0 MB"));
  });
});

describe("formatFileSize", () => {
  it("uses KB below 1 MB", () => {
    expect(formatFileSize(13_883)).toBe("14 KB");
    expect(formatFileSize(200)).toBe("1 KB");
    expect(formatFileSize(3.2 * 1048576)).toBe("3.2 MB");
  });
});

describe("initials", () => {
  it("takes first and last name initials", () => {
    expect(initialsFromName("Priya Malhotra")).toBe("PM");
    expect(initialsFromName("Priya Devi Malhotra")).toBe("PM");
    expect(initialsFromName("priya")).toBe("PR");
    expect(initialsFromName("  ")).toBe("?");
  });

  it("uses the letters of an email's local part", () => {
    expect(initialsFromEmail("kabir.m@example.com")).toBe("KA");
    expect(initialsFromEmail("42@example.com")).toBe("?");
  });
});

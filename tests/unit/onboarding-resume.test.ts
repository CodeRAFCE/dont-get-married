import { describe, expect, it } from "vitest";
import {
  detailsFromWedding,
  parseResumeStep,
} from "@/features/onboarding/resume";
import { coupleLabel, defaultWeddingTitle } from "@/features/wedding/title";

describe("parseResumeStep", () => {
  it("accepts only the optional steps", () => {
    expect(parseResumeStep("2")).toBe(2);
    expect(parseResumeStep("3")).toBe(3);
    expect(parseResumeStep("4")).toBe(4);
  });

  it("rejects step 1 and anything else", () => {
    for (const value of [undefined, "1", "5", "0", "abc", "", ["2", "3"]]) {
      expect(parseResumeStep(value)).toBeNull();
    }
  });
});

describe("detailsFromWedding", () => {
  const wedding = {
    partnerOneName: "Rahul",
    partnerTwoName: "Priya",
    title: "Rahul & Priya’s Wedding",
    weddingDate: "2027-02-22",
    timezone: "Asia/Kolkata",
    location: null,
    description: null,
  };

  it("fills the form and leaves the title following the names", () => {
    expect(detailsFromWedding(wedding)).toEqual({
      partnerOne: "Rahul",
      partnerTwo: "Priya",
      title: "Rahul & Priya’s Wedding",
      titleEdited: false,
      weddingDate: "2027-02-22",
      timezone: "Asia/Kolkata",
      location: "",
      description: "",
    });
  });

  it("keeps a custom title and optional text as written", () => {
    const details = detailsFromWedding({
      ...wedding,
      title: "Rahul weds Priya",
      location: "Jaipur",
      description: "A small celebration",
    });
    expect(details).toMatchObject({
      title: "Rahul weds Priya",
      titleEdited: true,
      location: "Jaipur",
      description: "A small celebration",
    });
  });
});

describe("wedding titles", () => {
  it("names the couple, and waits for both names", () => {
    expect(defaultWeddingTitle(" Rahul ", "Priya")).toBe(
      "Rahul & Priya’s Wedding",
    );
    expect(defaultWeddingTitle("Rahul", "")).toBe("");
    expect(
      coupleLabel({ partnerOneName: "Rahul", partnerTwoName: "Priya" }),
    ).toBe("Rahul & Priya");
  });

  it("keeps a derived title of exactly 120 characters whole", () => {
    // 53 + " & " + 54 + "’s Wedding" = 120.
    const title = defaultWeddingTitle("A".repeat(53), "B".repeat(54));
    expect(title).toBe(`${"A".repeat(53)} & ${"B".repeat(54)}’s Wedding`);
    expect(title).toHaveLength(120);
  });

  it("cuts longer derived titles to 120 characters", () => {
    const name = "A".repeat(80);
    expect(defaultWeddingTitle(name, name)).toBe(`${name} & ${"A".repeat(37)}`);
  });

  it("drops the space left at the end of a cut title", () => {
    // The first 120 characters end with " & ", so the trailing space goes.
    const first = "A".repeat(117);
    expect(defaultWeddingTitle(first, "Priya")).toBe(`${first} &`);
  });
});

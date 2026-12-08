import { describe, expect, it } from "vitest";
import { countdownFor } from "@/features/dashboard/countdown";
import { countdownSubline, daysToGoUnit } from "@/features/dashboard/copy";

describe("countdownFor", () => {
  const noonUtc = new Date("2026-12-08T12:00:00Z");

  it("counts days until the wedding", () => {
    expect(countdownFor("2027-02-14", "Asia/Kolkata", noonUtc)).toEqual({
      kind: "before",
      days: 68,
    });
    expect(countdownFor("2026-12-09", "Asia/Kolkata", noonUtc)).toEqual({
      kind: "before",
      days: 1,
    });
  });

  it("says today on the day and never goes negative after", () => {
    expect(countdownFor("2026-12-08", "Asia/Kolkata", noonUtc)).toEqual({
      kind: "today",
    });
    expect(countdownFor("2026-11-01", "Asia/Kolkata", noonUtc)).toEqual({
      kind: "after",
    });
  });

  it("counts from today's date in the wedding's time zone", () => {
    // 20:00 UTC on 8 Dec is already 9 Dec in India, still 8 Dec in New York.
    const evening = new Date("2026-12-08T20:00:00Z");
    expect(countdownFor("2026-12-09", "Asia/Kolkata", evening)).toEqual({
      kind: "today",
    });
    expect(countdownFor("2026-12-09", "America/New_York", evening)).toEqual({
      kind: "before",
      days: 1,
    });
  });
});

describe("countdown wording", () => {
  it("uses singular and plural units", () => {
    expect(daysToGoUnit(1)).toBe("day to go");
    expect(daysToGoUnit(70)).toBe("days to go");
  });

  it("describes events under the countdown", () => {
    expect(countdownSubline({ kind: "before", days: 70 }, 0)).toBe(
      "No events added yet",
    );
    expect(countdownSubline({ kind: "today" }, 1)).toBe("1 event");
    expect(countdownSubline({ kind: "before", days: 3 }, 4)).toBe("4 events");
    expect(countdownSubline({ kind: "after" }, 4)).toBe(
      "Your workspace and memories stay here",
    );
  });
});

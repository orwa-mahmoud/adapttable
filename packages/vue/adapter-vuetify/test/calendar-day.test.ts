import { dayFromText, textFromDay } from "../src/controls/calendarDay";

describe("the calendar day a filter or an editor holds as text", () => {
  it("reads YYYY-MM-DD as that day on the reader's own calendar", () => {
    const day = dayFromText("2026-03-08");
    expect(day).not.toBeNull();
    expect(day?.getFullYear()).toBe(2026);
    expect(day?.getMonth()).toBe(2);
    expect(day?.getDate()).toBe(8);
  });

  it("writes the local day whatever the time of day", () => {
    expect(textFromDay(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
    expect(textFromDay(new Date(2026, 0, 1, 23, 30))).toBe("2026-01-01");
    expect(textFromDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it.each(["2026-01-01", "2026-12-31", "2024-02-29", "0099-06-05"])(
    "round-trips %s",
    (text) => {
      const day = dayFromText(text);
      if (!day) throw new Error(`${text} names a real day`);
      expect(textFromDay(day)).toBe(text);
    }
  );

  it.each(["", "2026-02-31", "2026-13-01", "2026-1-5", "2026-10-07T10:30"])(
    "reads %j as no day",
    (text) => {
      expect(dayFromText(text)).toBeNull();
    }
  );
});

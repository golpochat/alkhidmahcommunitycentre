import { describe, expect, it } from "vitest";
import {
  parseIfiTimetable,
  timingsFromIfiDay,
  timingsFromIfiTimetable,
} from "@/lib/prayer-times-ifi-pure";
import { parseDateParam } from "@/lib/prayer-times-pure";

const sampleDay = [
  [6, 43],
  [8, 37],
  [12, 29],
  [14, 0],
  [16, 16],
  [18, 4],
];

function sampleTimetable() {
  const months: Record<string, Record<string, typeof sampleDay>> = {};
  for (let month = 1; month <= 12; month += 1) {
    months[String(month)] = { "1": sampleDay, "29": sampleDay };
  }
  return months;
}

describe("IFI timetable parsing", () => {
  it("maps a Dublin day row to Adhan and Sunrise times", () => {
    expect(timingsFromIfiDay(sampleDay)).toEqual({
      Fajr: "06:43",
      Sunrise: "08:37",
      Dhuhr: "12:29",
      Asr: "14:00",
      Maghrib: "16:16",
      Isha: "18:04",
    });
  });

  it("reads month and day keys from the yearly table", () => {
    const timetable = parseIfiTimetable(sampleTimetable());
    expect(timetable).not.toBeNull();
    expect(
      timingsFromIfiTimetable(timetable!, parseDateParam("2026-12-29")),
    ).toMatchObject({
      Fajr: "06:43",
      Maghrib: "16:16",
    });
  });

  it("rejects an incomplete timetable", () => {
    expect(parseIfiTimetable({ "1": { "1": sampleDay } })).toBeNull();
  });
});

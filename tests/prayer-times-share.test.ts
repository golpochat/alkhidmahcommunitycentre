import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import {
  buildPrayerTimesShareCaption,
  buildPrayerTimesShareDateLine,
  buildPrayerTimesShareRows,
} from "@/lib/prayer-times-share";
import {
  DISPLAY_TIMEZONE,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-pure";

function schedule(
  overrides: Partial<PrayerTimesResponse> = {},
): PrayerTimesResponse {
  return {
    date: "2026-12-27",
    englishDate: "Sunday 27 December 2026",
    hijriDate: "18 Rajab 1448",
    hijriDateArabic: null,
    sunrise: "08:41",
    isFriday: false,
    prayers: {
      fajr: {
        adhan: "06:27",
        iqama: "07:00",
        iqamaDisplay: "07:00",
        adhanDisplay: "06:27",
      },
      dhuhr: {
        adhan: "12:27",
        iqama: "12:50",
        iqamaDisplay: "12:50",
        adhanDisplay: "12:27",
      },
      asr: {
        adhan: "13:57",
        iqama: "14:17",
        iqamaDisplay: "14:17",
        adhanDisplay: "13:57",
      },
      maghrib: {
        adhan: "16:13",
        iqama: "16:20",
        iqamaDisplay: "16:20",
        adhanDisplay: "16:13",
      },
      isha: {
        adhan: "17:43",
        iqama: "19:30",
        iqamaDisplay: "19:30",
        adhanDisplay: "17:43",
      },
    },
    jumuah: [],
    configuredJumuah: [
      { index: 1, adhan: "13:00", iqama: "13:15" },
      { index: 2, adhan: "14:00", iqama: "14:15" },
    ],
    eid: { type: null, prayers: [] },
    nextPrayer: null,
    tomorrow: {
      date: "2026-12-28",
      englishDate: "Monday 28 December 2026",
      hijriDate: "19 Rajab 1448",
      sunrise: "08:41",
      dhuhr: {
        adhan: "12:27",
        iqama: "12:50",
        iqamaDisplay: "12:50",
        adhanDisplay: "12:27",
      },
    },
    ...overrides,
  };
}

function dublinDate(isoLocal: string) {
  return DateTime.fromISO(isoLocal, { zone: DISPLAY_TIMEZONE }).toJSDate();
}

describe("prayer times share", () => {
  it("keeps the English date and advances Hijri after Maghrib", () => {
    expect(
      buildPrayerTimesShareDateLine(
        schedule(),
        dublinDate("2026-12-27T17:00:00"),
      ),
    ).toBe("Sunday 27 December 2026  ·  19 Rajab 1448");
  });

  it("keeps the daytime date before Maghrib", () => {
    expect(
      buildPrayerTimesShareDateLine(
        schedule(),
        dublinDate("2026-12-27T12:00:00"),
      ),
    ).toBe("Sunday 27 December 2026  ·  18 Rajab 1448");
  });

  it("builds a short caption with the website link", () => {
    expect(
      buildPrayerTimesShareCaption(
        "Al Khidmah Community Centre",
        "https://alkhidmah.ie/#prayer-times",
      ),
    ).toBe(
      "Al Khidmah Community Centre prayer times\nhttps://alkhidmah.ie/#prayer-times",
    );
  });

  it("matches the homepage timetable rows on a weekday", () => {
    const rows = buildPrayerTimesShareRows(schedule());

    expect(rows.map((row) => row.name)).toEqual([
      "Fajr",
      "Sunrise",
      "Dhuhr",
      "Asr",
      "Maghrib",
      "Isha",
    ]);
    expect(rows[2]?.notice).toBe("1st Jumu'ah: 13:00, 2nd Jumu'ah: 14:00");
    expect(rows[5]).toMatchObject({ adhan: "17:43", iqama: "19:30" });
  });

  it("keeps the saved Isha adhan when Iqama was entered as a morning time", () => {
    const rows = buildPrayerTimesShareRows(
      schedule({
        prayers: {
          ...schedule().prayers,
          isha: {
            adhan: "17:43",
            iqama: "07:30",
            iqamaDisplay: "07:30",
            adhanDisplay: "17:43",
          },
        },
      }),
    );

    expect(rows.find((row) => row.name === "Isha")).toMatchObject({
      adhan: "17:43",
      iqama: "07:30",
    });
  });

  it("uses a single Jumu'ah row without numbering when only one prayer is configured", () => {
    const rows = buildPrayerTimesShareRows(
      schedule({
        isFriday: true,
        jumuah: [{ index: 1, adhan: "13:30", iqama: "13:45" }],
      }),
    );

    expect(rows.map((row) => row.name)).toContain("Jumu'ah");
    expect(rows.map((row) => row.name)).not.toContain("1st Jumu'ah");
  });

  it("uses Jumu'ah rows on Friday", () => {
    const rows = buildPrayerTimesShareRows(
      schedule({
        isFriday: true,
        jumuah: [
          { index: 1, adhan: "13:00", iqama: "13:15" },
          { index: 2, adhan: "14:00", iqama: "14:15" },
        ],
      }),
    );

    expect(rows.map((row) => row.name)).toEqual([
      "Fajr",
      "Sunrise",
      "1st Jumu'ah",
      "2nd Jumu'ah",
      "Asr",
      "Maghrib",
      "Isha",
    ]);
  });
});

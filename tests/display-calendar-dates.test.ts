import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import { resolveDisplayCalendarDates } from "@/lib/display-timezone";
import {
  DISPLAY_TIMEZONE,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-pure";

function schedule(
  overrides: Partial<PrayerTimesResponse> = {},
): PrayerTimesResponse {
  return {
    date: "2027-01-01",
    englishDate: "Friday 1 January 2027",
    hijriDate: "23 Rajab 1448",
    hijriDateArabic: null,
    sunrise: "08:37",
    isFriday: true,
    prayers: {
      fajr: {
        adhan: "06:43",
        iqama: "07:08",
        iqamaDisplay: "07:08",
        adhanDisplay: "06:43",
      },
      dhuhr: null,
      asr: {
        adhan: "14:03",
        iqama: "14:18",
        iqamaDisplay: "14:18",
        adhanDisplay: "14:03",
      },
      maghrib: {
        adhan: "16:19",
        iqama: "16:29",
        iqamaDisplay: "16:29",
        adhanDisplay: "16:19",
      },
      isha: {
        adhan: "19:35",
        iqama: "19:45",
        iqamaDisplay: "19:45",
        adhanDisplay: "19:35",
      },
    },
    jumuah: [{ index: 1, adhan: "13:30", iqama: "13:45" }],
    configuredJumuah: [{ index: 1, adhan: "13:30", iqama: "13:45" }],
    eid: { type: null, prayers: [] },
    nextPrayer: null,
    tomorrow: {
      date: "2027-01-02",
      englishDate: "Saturday 2 January 2027",
      hijriDate: "24 Rajab 1448",
      sunrise: "08:37",
      dhuhr: {
        adhan: "12:30",
        iqama: "12:50",
        iqamaDisplay: "12:50",
        adhanDisplay: "12:30",
      },
    },
    ...overrides,
  };
}

function dublinDate(isoLocal: string) {
  return DateTime.fromISO(isoLocal, { zone: DISPLAY_TIMEZONE }).toJSDate();
}

describe("display calendar dates", () => {
  it("keeps both dates before Maghrib", () => {
    expect(
      resolveDisplayCalendarDates(
        schedule(),
        dublinDate("2027-01-01T16:18:00"),
      ),
    ).toEqual({
      englishDate: "Friday 1 January 2027",
      hijriDate: "23 Rajab 1448",
    });
  });

  it("keeps the English date and advances Hijri at Maghrib", () => {
    expect(
      resolveDisplayCalendarDates(
        schedule(),
        dublinDate("2027-01-01T16:19:00"),
      ),
    ).toEqual({
      englishDate: "Friday 1 January 2027",
      hijriDate: "24 Rajab 1448",
    });
  });
});

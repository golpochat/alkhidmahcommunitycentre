import { describe, expect, it } from "vitest";
import {
  normalizeRawTimings,
  parseCachedHijri,
  rawTimingsFromCacheRow,
} from "@/lib/prayer-timing-cache-pure";
import {
  dublinDateKey,
  markDisplayPayloadSaved,
  promoteDisplayPayloadToToday,
} from "@/lib/display-today-cache";
import type { DisplayTodayResponse } from "@/components/display/display-layout-props";
import type { PrayerTimesResponse } from "@/lib/prayer-times-pure";
import { DateTime } from "luxon";

function slot(adhan: string, iqama: string) {
  return { adhan, iqama, iqamaDisplay: iqama };
}

function schedule(date: string, fajr: string): PrayerTimesResponse {
  return {
    date,
    englishDate: date,
    hijriDate: null,
    hijriDateArabic: null,
    sunrise: "08:00",
    isFriday: false,
    prayers: {
      fajr: slot(fajr, "06:00"),
      dhuhr: slot("12:30", "13:00"),
      asr: slot("14:30", "15:00"),
      maghrib: slot("16:10", "16:15"),
      isha: slot("18:00", "18:30"),
    },
    jumuah: [],
    configuredJumuah: [],
    eid: { type: null, prayers: [] },
    nextPrayer: null,
  };
}

function payload(today: string, tomorrow: string): DisplayTodayResponse {
  return {
    schedule: schedule(today, "05:40"),
    tomorrowSchedule: schedule(tomorrow, "05:42"),
    seasonal: { isRamadan: false, isEid: false, isJumuah: false },
    weather: {
      temperature: null,
      weatherCode: null,
      windSpeed: null,
      description: "Weather unavailable",
    },
    fetchedAt: "2026-12-24T12:00:00.000Z",
  };
}

describe("raw prayer timing cache", () => {
  it("normalizes AlAdhan times and rejects incomplete rows", () => {
    expect(
      normalizeRawTimings({
        Fajr: "05:41 (GMT)",
        Sunrise: "08:12 (GMT)",
        Dhuhr: "12:20 (GMT)",
        Asr: "13:55 (GMT)",
        Maghrib: "16:08 (GMT)",
        Isha: "17:40 (GMT)",
      }),
    ).toEqual({
      Fajr: "05:41",
      Sunrise: "08:12",
      Dhuhr: "12:20",
      Asr: "13:55",
      Maghrib: "16:08",
      Isha: "17:40",
    });

    expect(normalizeRawTimings({ Fajr: "05:41", Maghrib: "16:08" })).toBeNull();
  });

  it("reads cached raw timings without treating them as mosque times", () => {
    const parsed = rawTimingsFromCacheRow({
      fajr: "05:41",
      sunrise: "08:12",
      dhuhr: "12:20",
      asr: "13:55",
      maghrib: "16:08",
      isha: "17:40",
      hijriJson: {
        date: "14-07-1448",
        day: "14",
        month: { en: "Rajab", ar: "رَجَب" },
        year: "1448",
      },
    });

    expect(parsed?.apiTimings.Fajr).toBe("05:41");
    expect(parsed?.hijri?.month.en).toBe("Rajab");
    expect(parseCachedHijri({ day: "14" })).toBeNull();
  });
});

describe("display midnight rollover", () => {
  it("promotes tomorrow's saved schedule when the Dublin date changes", () => {
    const rolled = promoteDisplayPayloadToToday(
      payload("2026-12-24", "2026-12-25"),
      "2026-12-25",
    );

    expect(rolled?.schedule.date).toBe("2026-12-25");
    expect(rolled?.schedule.prayers.fajr.adhan).toBe("05:42");
    expect(rolled?.schedule.degraded).toBe(true);
    expect(rolled?.schedule.warning).toContain("Using saved times");
  });

  it("keeps today's payload when the date has not changed", () => {
    const current = payload("2026-12-24", "2026-12-25");
    expect(promoteDisplayPayloadToToday(current, "2026-12-24")).toBe(current);
  });

  it("marks a cached payload as using saved times", () => {
    const marked = markDisplayPayloadSaved(payload("2026-12-24", "2026-12-25"));
    expect(marked.schedule.degraded).toBe(true);
  });

  it("uses the Europe/Dublin calendar date", () => {
    const utcLate = DateTime.fromISO("2026-06-24T23:30:00", {
      zone: "utc",
    }).toJSDate();
    expect(dublinDateKey(utcLate)).toBe("2026-06-25");
  });
});

import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SALAH_MODE,
  parseSalahModeSettings,
  resolveActiveSalahWindow,
} from "@/lib/display-salah-mode";
import { DISPLAY_TIMEZONE, type PrayerTimesResponse } from "@/lib/prayer-times-pure";
import type { SeasonalFlags } from "@/lib/seasonal-types";

const seasonal: SeasonalFlags = {
  isRamadan: false,
  isEid: false,
  isJumuah: false,
};

function dublinDate(isoLocal: string) {
  return DateTime.fromISO(isoLocal, { zone: DISPLAY_TIMEZONE }).toJSDate();
}

function schedule(overrides: Partial<PrayerTimesResponse> = {}): PrayerTimesResponse {
  return {
    date: "2026-12-27",
    englishDate: null,
    hijriDate: null,
    hijriDateArabic: null,
    sunrise: "08:40",
    isFriday: false,
    prayers: {
      fajr: { adhan: "06:30", iqama: "06:45", iqamaDisplay: "06:45" },
      dhuhr: { adhan: "12:20", iqama: "12:35", iqamaDisplay: "12:35" },
      asr: { adhan: "14:10", iqama: "14:25", iqamaDisplay: "14:25" },
      maghrib: { adhan: "16:10", iqama: "16:15", iqamaDisplay: "16:15" },
      isha: { adhan: "17:40", iqama: "17:55", iqamaDisplay: "17:55" },
    },
    jumuah: [],
    configuredJumuah: [],
    eid: { type: null, prayers: [] },
    nextPrayer: null,
    ...overrides,
  };
}

describe("display-salah-mode", () => {
  it("uses recommended defaults when settings are missing", () => {
    expect(parseSalahModeSettings(null)).toEqual(DEFAULT_SALAH_MODE);
  });

  it("starts Dhuhr Salah Mode at Iqama and ends after 10 minutes", () => {
    const today = schedule();
    expect(
      resolveActiveSalahWindow(
        today,
        seasonal,
        DEFAULT_SALAH_MODE,
        dublinDate("2026-12-27T12:34:00"),
      ),
    ).toBeNull();

    expect(
      resolveActiveSalahWindow(
        today,
        seasonal,
        DEFAULT_SALAH_MODE,
        dublinDate("2026-12-27T12:35:00"),
      )?.prayer,
    ).toBe("Dhuhr");

    expect(
      resolveActiveSalahWindow(
        today,
        seasonal,
        DEFAULT_SALAH_MODE,
        dublinDate("2026-12-27T12:45:00"),
      ),
    ).toBeNull();
  });

  it("uses Friday Jumu'ah Iqama instead of Dhuhr", () => {
    const friday = schedule({
      date: "2026-12-25",
      isFriday: true,
      prayers: {
        ...schedule().prayers,
        dhuhr: null,
      },
      jumuah: [{ index: 1, adhan: "13:00", iqama: "13:15" }],
    });

    expect(
      resolveActiveSalahWindow(
        friday,
        { ...seasonal, isJumuah: true },
        DEFAULT_SALAH_MODE,
        dublinDate("2026-12-25T13:20:00"),
      )?.prayer,
    ).toBe("Jumu'ah 1");
  });

  it("keeps Ramadan Isha active after midnight using the previous day", () => {
    const previous = schedule({
      date: "2026-03-10",
      prayers: {
        ...schedule().prayers,
        isha: { adhan: "19:40", iqama: "23:40", iqamaDisplay: "23:40" },
      },
    });
    const nextDay = schedule({ date: "2026-03-11" });

    expect(
      resolveActiveSalahWindow(
        nextDay,
        { ...seasonal, isRamadan: true },
        DEFAULT_SALAH_MODE,
        dublinDate("2026-03-11T00:20:00"),
        previous,
        { ...seasonal, isRamadan: true },
      )?.prayer,
    ).toBe("Isha and Taraweeh");
  });
});

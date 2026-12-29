import type { AlAdhanResponse, AlAdhanTimings } from "@/types";
import { normalizeTime } from "@/lib/prayer-times-pure";

export const SAVED_TIMES_WARNING =
  "Using saved times. Live IFI timetable is temporarily unavailable.";

export type RawPrayerTimings = {
  apiTimings: AlAdhanTimings;
  hijri: AlAdhanResponse["data"]["date"]["hijri"] | null;
};

export function parseCachedHijri(
  value: unknown,
): AlAdhanResponse["data"]["date"]["hijri"] | null {
  if (!value || typeof value !== "object") return null;

  const hijri = value as {
    date?: unknown;
    day?: unknown;
    year?: unknown;
    month?: { en?: unknown; ar?: unknown };
  };

  if (
    typeof hijri.date !== "string" ||
    typeof hijri.day !== "string" ||
    typeof hijri.year !== "string" ||
    !hijri.month ||
    typeof hijri.month.en !== "string" ||
    typeof hijri.month.ar !== "string"
  ) {
    return null;
  }

  return {
    date: hijri.date,
    day: hijri.day,
    month: { en: hijri.month.en, ar: hijri.month.ar },
    year: hijri.year,
  };
}

export function normalizeRawTimings(
  timings: Partial<AlAdhanTimings> | null | undefined,
): AlAdhanTimings | null {
  if (!timings) return null;

  const fajr = normalizeTime(timings.Fajr);
  const sunrise = normalizeTime(timings.Sunrise);
  const dhuhr = normalizeTime(timings.Dhuhr);
  const asr = normalizeTime(timings.Asr);
  const maghrib = normalizeTime(timings.Maghrib);
  const isha = normalizeTime(timings.Isha);

  if (!fajr || !dhuhr || !asr || !maghrib || !isha) {
    return null;
  }

  return {
    Fajr: fajr,
    Sunrise: sunrise ?? "",
    Dhuhr: dhuhr,
    Asr: asr,
    Maghrib: maghrib,
    Isha: isha,
  };
}

export function rawTimingsFromCacheRow(row: {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  hijriJson?: unknown;
}): RawPrayerTimings | null {
  const apiTimings = normalizeRawTimings({
    Fajr: row.fajr,
    Sunrise: row.sunrise,
    Dhuhr: row.dhuhr,
    Asr: row.asr,
    Maghrib: row.maghrib,
    Isha: row.isha,
  });

  if (!apiTimings) return null;

  return {
    apiTimings,
    hijri: parseCachedHijri(row.hijriJson),
  };
}

import "server-only";

import { Prisma } from "@prisma/client";
import { addMonths } from "date-fns";
import { db } from "@/lib/db";
import {
  fetchAlAdhanGregorianCalendar,
} from "@/lib/prayer-times-aladhan";
import { fetchIfiTimetable } from "@/lib/prayer-times-ifi";
import { timingsFromIfiTimetable } from "@/lib/prayer-times-ifi-pure";
import {
  parseAlAdhanGregorianDate,
  parseDateParam,
  toDateKey,
} from "@/lib/prayer-times-pure";
import {
  normalizeRawTimings,
  rawTimingsFromCacheRow,
  type RawPrayerTimings,
} from "@/lib/prayer-timing-cache-pure";
import type { AlAdhanResponse, AlAdhanTimings } from "@/types";

const PREFETCH_TTL_MS = 6 * 60 * 60 * 1000;

let lastPrefetchAt = 0;
let prefetchInFlight: Promise<{ saved: number }> | null = null;

function cacheDate(date: Date) {
  return parseDateParam(toDateKey(date));
}

function hijriJsonValue(
  hijri: AlAdhanResponse["data"]["date"]["hijri"] | null | undefined,
): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (!hijri) return Prisma.JsonNull;
  return {
    date: hijri.date,
    day: hijri.day,
    month: { en: hijri.month.en, ar: hijri.month.ar },
    year: hijri.year,
  };
}

export async function saveRawPrayerTimings(
  date: Date,
  timings: Partial<AlAdhanTimings>,
  hijri?: AlAdhanResponse["data"]["date"]["hijri"] | null,
) {
  const apiTimings = normalizeRawTimings(timings);
  if (!apiTimings) return;

  const dateValue = cacheDate(date);
  const payload = {
    fajr: apiTimings.Fajr,
    sunrise: apiTimings.Sunrise,
    dhuhr: apiTimings.Dhuhr,
    asr: apiTimings.Asr,
    maghrib: apiTimings.Maghrib,
    isha: apiTimings.Isha,
    hijriJson: hijriJsonValue(hijri),
    fetchedAt: new Date(),
  };

  await db.prayerTimingCache.upsert({
    where: { date: dateValue },
    create: {
      date: dateValue,
      ...payload,
    },
    update: payload,
  });
}

export async function getRawPrayerTimingsForDate(
  date: Date,
): Promise<RawPrayerTimings | null> {
  try {
    const row = await db.prayerTimingCache.findUnique({
      where: { date: cacheDate(date) },
    });

    if (!row) return null;
    return rawTimingsFromCacheRow(row);
  } catch {
    return null;
  }
}

async function saveCalendarMonth(month: number, year: number) {
  const calendar = await fetchAlAdhanGregorianCalendar(month, year);
  let ifiTimetable = null;
  try {
    ifiTimetable = await fetchIfiTimetable();
  } catch {
    ifiTimetable = null;
  }

  let saved = 0;

  for (const day of calendar.data) {
    const dateKey = parseAlAdhanGregorianDate(day.date.gregorian.date);
    const date = parseDateParam(dateKey);
    const ifiTimings = ifiTimetable
      ? timingsFromIfiTimetable(ifiTimetable, date)
      : null;
    const apiTimings = normalizeRawTimings(ifiTimings ?? day.timings);
    if (!apiTimings) continue;

    await saveRawPrayerTimings(date, apiTimings, day.date.hijri);
    saved += 1;
  }

  return saved;
}

export async function refreshPrayerTimingCache(now = new Date()) {
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const next = addMonths(new Date(currentYear, currentMonth - 1, 1), 1);

  const savedCurrent = await saveCalendarMonth(currentMonth, currentYear);
  const savedNext = await saveCalendarMonth(next.getMonth() + 1, next.getFullYear());

  lastPrefetchAt = Date.now();
  return { saved: savedCurrent + savedNext };
}

export async function ensurePrayerTimingCachePrefetched() {
  if (Date.now() - lastPrefetchAt < PREFETCH_TTL_MS) {
    return { saved: 0, skipped: true };
  }

  if (!prefetchInFlight) {
    prefetchInFlight = refreshPrayerTimingCache().finally(() => {
      prefetchInFlight = null;
    });
  }

  const result = await prefetchInFlight;
  return { ...result, skipped: false };
}

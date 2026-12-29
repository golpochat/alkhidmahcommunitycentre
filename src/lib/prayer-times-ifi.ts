import "server-only";

import {
  parseIfiTimetable,
  timingsFromIfiTimetable,
  type IfiTimetable,
} from "@/lib/prayer-times-ifi-pure";
import { toDateKey } from "@/lib/prayer-times-pure";
import type { AlAdhanTimings } from "@/types";

export const IFI_TIMETABLE_URL = "https://islamicfoundation.ie/api/timetable/";

const IFI_FETCH_TIMEOUT_MS = 12_000;
const IFI_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

type CacheEntry = {
  value: IfiTimetable;
  expiresAt: number;
};

let timetableCache: CacheEntry | null = null;

export async function fetchIfiTimetable(): Promise<IfiTimetable> {
  if (timetableCache && Date.now() < timetableCache.expiresAt) {
    return timetableCache.value;
  }

  const response = await fetch(IFI_TIMETABLE_URL, {
    signal: AbortSignal.timeout(IFI_FETCH_TIMEOUT_MS),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`IFI timetable request failed (${response.status})`);
  }

  const parsed = parseIfiTimetable(await response.json());
  if (!parsed) {
    throw new Error("IFI timetable response was invalid");
  }

  timetableCache = {
    value: parsed,
    expiresAt: Date.now() + IFI_CACHE_TTL_MS,
  };

  return parsed;
}

export async function fetchIfiTimings(date: Date): Promise<AlAdhanTimings> {
  const timetable = await fetchIfiTimetable();
  const timings = timingsFromIfiTimetable(timetable, date);
  if (!timings) {
    throw new Error(`IFI timetable has no times for ${toDateKey(date)}`);
  }
  return timings;
}

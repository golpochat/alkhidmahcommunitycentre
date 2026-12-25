import { DateTime } from "luxon";
import type { DisplayTodayResponse } from "@/components/display/display-layout-props";
import type { SerializedDisplaySettings } from "@/lib/display-settings-types";
import { DISPLAY_TIMEZONE } from "@/lib/prayer-times-pure";
import { SAVED_TIMES_WARNING } from "@/lib/prayer-timing-cache-pure";

export const DISPLAY_TODAY_CACHE_KEY = "alkhidmah-display-today-v1";
export const DISPLAY_SETTINGS_CACHE_KEY = "alkhidmah-display-settings-v1";

export function dublinDateKey(now: Date = new Date()) {
  return DateTime.fromJSDate(now, { zone: DISPLAY_TIMEZONE }).toFormat(
    "yyyy-MM-dd",
  );
}

export function readCachedDisplayToday(): DisplayTodayResponse | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(DISPLAY_TODAY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DisplayTodayResponse;
    if (!parsed?.schedule?.date || !parsed.schedule.prayers) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedDisplayToday(payload: DisplayTodayResponse) {
  if (typeof window === "undefined") return;
  localStorage.setItem(DISPLAY_TODAY_CACHE_KEY, JSON.stringify(payload));
}

export function readCachedDisplaySettings(): SerializedDisplaySettings | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(DISPLAY_SETTINGS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedDisplaySettings;
    if (!parsed?.id || !Array.isArray(parsed.enabledPanels)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedDisplaySettings(settings: SerializedDisplaySettings) {
  if (typeof window === "undefined") return;
  localStorage.setItem(DISPLAY_SETTINGS_CACHE_KEY, JSON.stringify(settings));
}

export function markDisplayPayloadSaved(
  payload: DisplayTodayResponse,
): DisplayTodayResponse {
  return {
    ...payload,
    schedule: {
      ...payload.schedule,
      degraded: true,
      warning: payload.schedule.warning ?? SAVED_TIMES_WARNING,
    },
    tomorrowSchedule: payload.tomorrowSchedule
      ? {
          ...payload.tomorrowSchedule,
          degraded: true,
          warning: payload.tomorrowSchedule.warning ?? SAVED_TIMES_WARNING,
        }
      : payload.tomorrowSchedule,
  };
}

export function promoteDisplayPayloadToToday(
  payload: DisplayTodayResponse,
  todayKey: string,
): DisplayTodayResponse | null {
  if (payload.schedule.date === todayKey) {
    return payload;
  }

  const tomorrow = payload.tomorrowSchedule;
  if (!tomorrow || tomorrow.date !== todayKey) {
    return null;
  }

  return markDisplayPayloadSaved({
    ...payload,
    schedule: {
      ...tomorrow,
      tomorrow: tomorrow.tomorrow ?? null,
    },
    seasonal: {
      ...payload.seasonal,
      isJumuah: tomorrow.isFriday,
      isEid: Boolean(tomorrow.eid.type),
    },
  });
}

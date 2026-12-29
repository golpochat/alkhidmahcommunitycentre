import { DateTime } from "luxon";
import {
  DISPLAY_TIMEZONE,
  getDisplayMinutes,
  normalizeTime,
  parseTimeToMinutes,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-pure";
import type { SeasonalFlags } from "@/lib/seasonal-types";

export interface SalahModeDurations {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  jumuah: number;
  ramadanIsha: number;
}

export interface SalahModeSettings {
  enabled: boolean;
  startDelayMinutes: number;
  durations: SalahModeDurations;
}

export interface SalahModeWindow {
  key: string;
  prayer: string;
  scheduleDate: string;
  startMinutes: number;
  durationMinutes: number;
}

const MIN_DURATION = 1;
const MAX_DURATION = 180;
const MAX_DELAY = 15;

export const DEFAULT_SALAH_MODE: SalahModeSettings = {
  enabled: true,
  startDelayMinutes: 0,
  durations: {
    fajr: 15,
    dhuhr: 10,
    asr: 10,
    maghrib: 10,
    isha: 10,
    jumuah: 20,
    ramadanIsha: 90,
  },
};

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function parseSalahModeSettings(value: unknown): SalahModeSettings {
  if (!value || typeof value !== "object") {
    return {
      ...DEFAULT_SALAH_MODE,
      durations: { ...DEFAULT_SALAH_MODE.durations },
    };
  }

  const raw = value as Partial<SalahModeSettings> & {
    durations?: Partial<SalahModeDurations>;
  };
  const durations: Partial<SalahModeDurations> =
    raw.durations && typeof raw.durations === "object" ? raw.durations : {};

  return {
    enabled: raw.enabled !== false,
    startDelayMinutes: clampInt(
      raw.startDelayMinutes,
      0,
      MAX_DELAY,
      DEFAULT_SALAH_MODE.startDelayMinutes,
    ),
    durations: {
      fajr: clampInt(durations.fajr, MIN_DURATION, MAX_DURATION, DEFAULT_SALAH_MODE.durations.fajr),
      dhuhr: clampInt(durations.dhuhr, MIN_DURATION, MAX_DURATION, DEFAULT_SALAH_MODE.durations.dhuhr),
      asr: clampInt(durations.asr, MIN_DURATION, MAX_DURATION, DEFAULT_SALAH_MODE.durations.asr),
      maghrib: clampInt(
        durations.maghrib,
        MIN_DURATION,
        MAX_DURATION,
        DEFAULT_SALAH_MODE.durations.maghrib,
      ),
      isha: clampInt(durations.isha, MIN_DURATION, MAX_DURATION, DEFAULT_SALAH_MODE.durations.isha),
      jumuah: clampInt(
        durations.jumuah,
        MIN_DURATION,
        MAX_DURATION,
        DEFAULT_SALAH_MODE.durations.jumuah,
      ),
      ramadanIsha: clampInt(
        durations.ramadanIsha,
        MIN_DURATION,
        MAX_DURATION,
        DEFAULT_SALAH_MODE.durations.ramadanIsha,
      ),
    },
  };
}

function prayerStartMinutes(
  iqama: string | null | undefined,
  adhan: string | null | undefined,
) {
  const time = normalizeTime(iqama) ?? normalizeTime(adhan);
  if (!time) return null;
  return parseTimeToMinutes(time);
}

function dateKeyOffset(dateKey: string, days: number) {
  return DateTime.fromISO(dateKey, { zone: DISPLAY_TIMEZONE })
    .plus({ days })
    .toFormat("yyyy-MM-dd");
}

function pushWindow(
  windows: SalahModeWindow[],
  scheduleDate: string,
  prayer: string,
  iqama: string | null | undefined,
  adhan: string | null | undefined,
  delayMinutes: number,
  durationMinutes: number,
) {
  const start = prayerStartMinutes(iqama, adhan);
  if (start == null) return;

  windows.push({
    key: `${scheduleDate}:${prayer}:${start}`,
    prayer,
    scheduleDate,
    startMinutes: start + delayMinutes,
    durationMinutes,
  });
}

export function buildSalahModeWindows(
  schedule: PrayerTimesResponse,
  seasonal: SeasonalFlags,
  settings: SalahModeSettings,
): SalahModeWindow[] {
  const windows: SalahModeWindow[] = [];
  const { durations, startDelayMinutes } = settings;
  const date = schedule.date;

  pushWindow(
    windows,
    date,
    "Fajr",
    schedule.prayers.fajr.iqama,
    schedule.prayers.fajr.adhan,
    startDelayMinutes,
    durations.fajr,
  );

  const jumuahSlots =
    schedule.isFriday && schedule.jumuah.length > 0
      ? schedule.jumuah
      : schedule.isFriday && schedule.configuredJumuah.length > 0
        ? schedule.configuredJumuah
        : [];

  if (jumuahSlots.length > 0) {
    for (const slot of jumuahSlots) {
      pushWindow(
        windows,
        date,
        jumuahSlots.length > 1 ? `Jumu'ah ${slot.index}` : "Jumu'ah",
        slot.iqama,
        slot.adhan,
        startDelayMinutes,
        durations.jumuah,
      );
    }
  } else if (schedule.prayers.dhuhr) {
    pushWindow(
      windows,
      date,
      "Dhuhr",
      schedule.prayers.dhuhr.iqama,
      schedule.prayers.dhuhr.adhan,
      startDelayMinutes,
      durations.dhuhr,
    );
  }

  pushWindow(
    windows,
    date,
    "Asr",
    schedule.prayers.asr.iqama,
    schedule.prayers.asr.adhan,
    startDelayMinutes,
    durations.asr,
  );
  pushWindow(
    windows,
    date,
    "Maghrib",
    schedule.prayers.maghrib.iqama,
    schedule.prayers.maghrib.adhan,
    startDelayMinutes,
    durations.maghrib,
  );
  pushWindow(
    windows,
    date,
    seasonal.isRamadan ? "Isha and Taraweeh" : "Isha",
    schedule.prayers.isha.iqama,
    schedule.prayers.isha.adhan,
    startDelayMinutes,
    seasonal.isRamadan ? durations.ramadanIsha : durations.isha,
  );

  if (seasonal.isEid) {
    for (const prayer of schedule.eid.prayers) {
      pushWindow(
        windows,
        date,
        `Eid ${prayer.index}`,
        prayer.iqama,
        prayer.adhan,
        startDelayMinutes,
        durations.jumuah,
      );
    }
  }

  return windows;
}

function minutesFromScheduleStart(
  window: SalahModeWindow,
  now: Date,
) {
  const todayKey = DateTime.fromJSDate(now, { zone: DISPLAY_TIMEZONE }).toFormat(
    "yyyy-MM-dd",
  );
  const nowMinutes = getDisplayMinutes(now);

  if (todayKey === window.scheduleDate) {
    return nowMinutes;
  }

  if (todayKey === dateKeyOffset(window.scheduleDate, 1)) {
    return nowMinutes + 24 * 60;
  }

  return null;
}

export function resolveActiveSalahWindow(
  schedule: PrayerTimesResponse | null,
  seasonal: SeasonalFlags,
  settings: SalahModeSettings,
  now: Date,
  previousSchedule?: PrayerTimesResponse | null,
  previousSeasonal?: SeasonalFlags | null,
): SalahModeWindow | null {
  if (!settings.enabled) return null;

  const windows = [
    ...(schedule ? buildSalahModeWindows(schedule, seasonal, settings) : []),
    ...(previousSchedule
      ? buildSalahModeWindows(
          previousSchedule,
          previousSeasonal ?? seasonal,
          settings,
        )
      : []),
  ];

  let active: SalahModeWindow | null = null;

  for (const window of windows) {
    const elapsedBase = minutesFromScheduleStart(window, now);
    if (elapsedBase == null) continue;
    if (
      elapsedBase >= window.startMinutes &&
      elapsedBase < window.startMinutes + window.durationMinutes
    ) {
      if (!active || window.startMinutes >= active.startMinutes) {
        active = window;
      }
    }
  }

  return active;
}

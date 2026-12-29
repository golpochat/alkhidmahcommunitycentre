import { toDateKey } from "@/lib/prayer-times-pure";
import type { AlAdhanTimings } from "@/types";

export type IfiDayRow = [number, number][];
export type IfiTimetable = Record<string, Record<string, IfiDayRow>>;

function asHourMinute(value: unknown): [number, number] | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const hours = Number(value[0]);
  const minutes = Number(value[1]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return [hours, minutes];
}

function formatHourMinute(hours: number, minutes: number) {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseIfiTimetable(value: unknown): IfiTimetable | null {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  const timetable: IfiTimetable = {};

  for (let month = 1; month <= 12; month += 1) {
    const monthRow = source[String(month)];
    if (!monthRow || typeof monthRow !== "object") return null;

    const days: Record<string, IfiDayRow> = {};
    for (const [dayKey, dayValue] of Object.entries(
      monthRow as Record<string, unknown>,
    )) {
      if (!Array.isArray(dayValue) || dayValue.length < 6) return null;
      const parsedDay: IfiDayRow = [];
      for (let index = 0; index < 6; index += 1) {
        const pair = asHourMinute(dayValue[index]);
        if (!pair) return null;
        parsedDay.push(pair);
      }
      days[dayKey] = parsedDay;
    }

    if (Object.keys(days).length === 0) return null;
    timetable[String(month)] = days;
  }

  return timetable;
}

export function timingsFromIfiDay(day: unknown): AlAdhanTimings | null {
  if (!Array.isArray(day) || day.length < 6) return null;

  const fajr = asHourMinute(day[0]);
  const sunrise = asHourMinute(day[1]);
  const dhuhr = asHourMinute(day[2]);
  const asr = asHourMinute(day[3]);
  const maghrib = asHourMinute(day[4]);
  const isha = asHourMinute(day[5]);

  if (!fajr || !sunrise || !dhuhr || !asr || !maghrib || !isha) {
    return null;
  }

  return {
    Fajr: formatHourMinute(fajr[0], fajr[1]),
    Sunrise: formatHourMinute(sunrise[0], sunrise[1]),
    Dhuhr: formatHourMinute(dhuhr[0], dhuhr[1]),
    Asr: formatHourMinute(asr[0], asr[1]),
    Maghrib: formatHourMinute(maghrib[0], maghrib[1]),
    Isha: formatHourMinute(isha[0], isha[1]),
  };
}

export function timingsFromIfiTimetable(
  timetable: IfiTimetable,
  date: Date,
): AlAdhanTimings | null {
  const dateKey = toDateKey(date);
  const [, month, day] = dateKey.split("-");
  const monthKey = String(Number(month));
  const dayKey = String(Number(day));
  return timingsFromIfiDay(timetable[monthKey]?.[dayKey]);
}

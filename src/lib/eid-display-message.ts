import { DateTime } from "luxon";
import {
  DISPLAY_TIMEZONE,
  formatPrayerTime12h,
  getEidPrayerLabel,
  getEidShortName,
  normalizeTime,
  type EidType,
} from "@/lib/prayer-times-pure";
import type { SerializedMessage } from "@/lib/message-types";

export const EID_DISPLAY_MESSAGE_ID = "eid-prayer-auto";

export interface EidDisplayPrayer {
  index: number;
  time: string;
}

export interface EidDisplayWindowInput {
  eidDate: string;
  maghribTime: string | null;
  lastPrayerTime: string | null;
  now?: Date;
}

function dublinDateTime(dateKey: string, time: string) {
  return DateTime.fromISO(`${dateKey}T${time}`, { zone: DISPLAY_TIMEZONE });
}

function dublinDateKey(now: Date) {
  return DateTime.fromJSDate(now, { zone: DISPLAY_TIMEZONE }).toISODate();
}

export function getEidDisplayWindow({
  eidDate,
  maghribTime,
  lastPrayerTime,
}: Omit<EidDisplayWindowInput, "now">) {
  const eidDay = DateTime.fromISO(eidDate, { zone: DISPLAY_TIMEZONE }).startOf(
    "day",
  );
  if (!eidDay.isValid) return null;

  const previousDay = eidDay.minus({ days: 1 }).toISODate();
  const lastPrayer = normalizeTime(lastPrayerTime);
  if (!previousDay || !lastPrayer) return null;

  const maghrib = normalizeTime(maghribTime);
  const startsAt = maghrib
    ? dublinDateTime(previousDay, maghrib)
    : eidDay;
  const endsAt = dublinDateTime(eidDate, lastPrayer);
  if (!startsAt.isValid || !endsAt.isValid) return null;

  return { previousDay, startsAt, endsAt };
}

export function isEidDisplayMessageActive({
  eidDate,
  maghribTime,
  lastPrayerTime,
  now = new Date(),
}: EidDisplayWindowInput) {
  const window = getEidDisplayWindow({
    eidDate,
    maghribTime,
    lastPrayerTime,
  });
  if (!window) return false;

  const current = DateTime.fromJSDate(now, { zone: DISPLAY_TIMEZONE });
  const todayKey = dublinDateKey(now);
  if (!todayKey) return false;

  if (todayKey === eidDate) {
    return current <= window.endsAt;
  }

  if (todayKey === window.previousDay && normalizeTime(maghribTime)) {
    return current >= window.startsAt;
  }

  return false;
}

export interface ParsedEidDisplayMessageBody {
  dateLabel: string;
  prayers: Array<{ label: string; time: string }>;
}

export function parseEidDisplayMessageBody(
  body: string,
): ParsedEidDisplayMessageBody | null {
  const lines = body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) return null;

  const prayers = lines.slice(1).map((line) => {
    const match = line.match(/^(.*?)\s+[—-]\s+(.+)$/);
    if (!match) return null;
    return { label: match[1], time: match[2] };
  });

  if (prayers.some((prayer) => !prayer)) return null;

  return {
    dateLabel: lines[0],
    prayers: prayers as Array<{ label: string; time: string }>,
  };
}

export function buildEidDisplayMessageBody(
  eidDate: string,
  prayers: EidDisplayPrayer[],
) {
  const dateLabel = DateTime.fromISO(eidDate, { zone: DISPLAY_TIMEZONE }).toFormat(
    "cccc, d LLLL yyyy",
  );
  const lines = prayers
    .slice()
    .sort((a, b) => a.index - b.index)
    .map(
      (prayer) =>
        `${getEidPrayerLabel(prayer.index, prayers.length)} — ${formatPrayerTime12h(prayer.time)}`,
    );

  return [dateLabel, ...lines].join("\n");
}

export function buildEidDisplayMessage({
  eidType,
  eidDate,
  prayers,
  maghribTime,
  durationSeconds,
  now = new Date(),
}: {
  eidType: Exclude<EidType, null>;
  eidDate: string;
  prayers: EidDisplayPrayer[];
  maghribTime: string | null;
  durationSeconds: number;
  now?: Date;
}): SerializedMessage | null {
  const validPrayers = prayers.filter((prayer) => normalizeTime(prayer.time));
  if (!validPrayers.length) return null;

  const lastPrayerTime =
    validPrayers
      .map((prayer) => normalizeTime(prayer.time) as string)
      .sort()
      .at(-1) ?? null;

  if (
    !isEidDisplayMessageActive({
      eidDate,
      maghribTime,
      lastPrayerTime,
      now,
    })
  ) {
    return null;
  }

  const window = getEidDisplayWindow({
    eidDate,
    maghribTime,
    lastPrayerTime,
  });
  if (!window) return null;

  const startsAt = window.startsAt.toUTC().toISO();
  const endsAt = window.endsAt.toUTC().toISO();

  return {
    id: EID_DISPLAY_MESSAGE_ID,
    title: getEidShortName(eidType),
    body: buildEidDisplayMessageBody(eidDate, validPrayers),
    state: "PRIORITY",
    status: "ACTIVE",
    includeInRotation: true,
    startsAt,
    endsAt,
    durationSeconds,
    priorityOrder: 0,
    normalOrder: null,
    createdAt: startsAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

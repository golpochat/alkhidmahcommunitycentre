export const OPENING_HOUR_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type OpeningHourDayName = (typeof OPENING_HOUR_DAYS)[number];

export interface OpeningHoursDay {
  day: OpeningHourDayName;
  closed: boolean;
  open: string;
  close: string;
}

export const DEFAULT_OPENING_HOURS: OpeningHoursDay[] = OPENING_HOUR_DAYS.map(
  (day) => ({
    day,
    closed: false,
    open: "09:00",
    close: "21:00",
  }),
);

export const DEFAULT_OPENING_HOURS_NOTE = "Open for all daily prayers";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isOpeningHourDayName(value: unknown): value is OpeningHourDayName {
  return (
    typeof value === "string" &&
    (OPENING_HOUR_DAYS as readonly string[]).includes(value)
  );
}

function normalizeTime(value: unknown, fallback: string) {
  return typeof value === "string" && TIME_PATTERN.test(value) ? value : fallback;
}

export function normalizeOpeningHours(value: unknown): OpeningHoursDay[] {
  const rows = Array.isArray(value) ? value : [];

  return OPENING_HOUR_DAYS.map((day) => {
    const match = rows.find(
      (item) =>
        item &&
        typeof item === "object" &&
        isOpeningHourDayName((item as OpeningHoursDay).day) &&
        (item as OpeningHoursDay).day === day,
    ) as Partial<OpeningHoursDay> | undefined;

    return {
      day,
      closed: Boolean(match?.closed),
      open: normalizeTime(match?.open, "09:00"),
      close: normalizeTime(match?.close, "21:00"),
    };
  });
}

export function parseOpeningHours(raw: string | undefined): OpeningHoursDay[] {
  if (!raw?.trim()) return DEFAULT_OPENING_HOURS;

  try {
    return normalizeOpeningHours(JSON.parse(raw) as unknown);
  } catch {
    return DEFAULT_OPENING_HOURS;
  }
}

export function serializeOpeningHours(days: OpeningHoursDay[]) {
  return JSON.stringify(normalizeOpeningHours(days));
}

export function formatOpeningTime(value: string) {
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;

  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function formatOpeningHoursDay(day: OpeningHoursDay) {
  if (day.closed) return "Closed";
  return `${formatOpeningTime(day.open)} – ${formatOpeningTime(day.close)}`;
}

export function validateOpeningHoursDay(day: OpeningHoursDay) {
  if (day.closed) return null;
  if (!TIME_PATTERN.test(day.open) || !TIME_PATTERN.test(day.close)) {
    return "Enter valid opening and closing times";
  }
  if (day.close <= day.open) {
    return "Closing time must be after opening time";
  }
  return null;
}

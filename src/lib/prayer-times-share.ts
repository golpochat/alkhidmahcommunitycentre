import { resolveDisplayCalendarDates } from "@/lib/display-timezone";
import {
  FOLLOWS_MAGHRIB_LABEL,
  formatAdhanDisplay,
  formatIqamaDisplay,
  formatJumuahNoticeLine,
  formatPrayerTime24h,
  getEidPrayerLabel,
  getEidPrayerTime,
  getJumuahOrdinalLabel,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-client";

export interface PrayerTimesShareRow {
  name: string;
  adhan: string;
  iqama: string;
  muted?: boolean;
  notice?: string;
}

export function buildPrayerTimesShareCaption(siteName: string, pageUrl: string) {
  return `${siteName} prayer times\n${pageUrl}`;
}

export function buildWhatsAppShareUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildPrayerTimesShareFilename(date: string) {
  return `prayer-times-${date}.png`;
}

export function buildPrayerTimesShareDateLine(
  schedule: PrayerTimesResponse,
  now: Date = new Date(),
) {
  const dates = resolveDisplayCalendarDates(schedule, now);
  return [dates.englishDate, dates.hijriDate].filter(Boolean).join("  ·  ");
}

function isExplicitCombinedMaghribIsha(schedule: PrayerTimesResponse) {
  const isha = schedule.prayers.isha;
  if (isha.iqamaDisplay === FOLLOWS_MAGHRIB_LABEL) return true;

  const adhanText = isha.adhanDisplay?.trim().toLowerCase();
  const iqamaText = isha.iqamaDisplay?.trim().toLowerCase();
  return Boolean(
    adhanText?.includes("maghrib") || iqamaText?.includes("maghrib"),
  );
}

export function buildPrayerTimesShareRows(
  schedule: PrayerTimesResponse,
): PrayerTimesShareRow[] {
  const rows: PrayerTimesShareRow[] = [
    {
      name: "Fajr",
      adhan: formatAdhanDisplay(schedule.prayers.fajr),
      iqama: formatIqamaDisplay(schedule.prayers.fajr),
    },
  ];

  if (schedule.sunrise) {
    rows.push({
      name: "Sunrise",
      adhan: formatPrayerTime24h(schedule.sunrise),
      iqama: "—",
      muted: true,
    });
  }

  if (schedule.isFriday && schedule.jumuah.length > 0) {
    for (const slot of schedule.jumuah) {
      rows.push({
        name: getJumuahOrdinalLabel(slot.index, schedule.jumuah.length),
        adhan: formatPrayerTime24h(slot.adhan),
        iqama: formatPrayerTime24h(slot.iqama ?? slot.adhan),
      });
    }
  } else if (schedule.prayers.dhuhr) {
    rows.push({
      name: "Dhuhr",
      adhan: formatAdhanDisplay(schedule.prayers.dhuhr),
      iqama: formatIqamaDisplay(schedule.prayers.dhuhr),
      notice:
        schedule.configuredJumuah.length > 0
          ? formatJumuahNoticeLine(schedule.configuredJumuah)
          : undefined,
    });
  }

  const combinedMaghribIsha = isExplicitCombinedMaghribIsha(schedule);
  const afterMaghribLabel =
    schedule.prayers.isha.iqamaDisplay ??
    schedule.prayers.isha.adhanDisplay ??
    FOLLOWS_MAGHRIB_LABEL;

  rows.push(
    {
      name: "Asr",
      adhan: formatAdhanDisplay(schedule.prayers.asr),
      iqama: formatIqamaDisplay(schedule.prayers.asr),
    },
    {
      name: "Maghrib",
      adhan: formatAdhanDisplay(schedule.prayers.maghrib),
      iqama: formatIqamaDisplay(schedule.prayers.maghrib),
    },
    {
      name: "Isha",
      adhan: combinedMaghribIsha
        ? afterMaghribLabel
        : formatAdhanDisplay(schedule.prayers.isha),
      iqama: combinedMaghribIsha
        ? afterMaghribLabel
        : formatIqamaDisplay(schedule.prayers.isha),
    },
  );

  if (schedule.eid.type && schedule.eid.prayers.length > 0) {
    for (const prayer of schedule.eid.prayers) {
      const time = formatPrayerTime24h(getEidPrayerTime(prayer));
      rows.push({
        name: getEidPrayerLabel(prayer.index, schedule.eid.prayers.length),
        adhan: time,
        iqama: time,
      });
    }
  }

  return rows;
}

import {
  formatAdhanDisplay,
  formatIqamaDisplay,
  formatPrayerTime24h,
  getJumuahOrdinalLabel,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-client";

function prayerLine(name: string, adhan: string, iqama: string) {
  return `${name}: Adhan ${adhan} · Iqama ${iqama}`;
}

export function buildPrayerTimesShareText(
  schedule: PrayerTimesResponse,
  siteName: string,
  pageUrl: string,
) {
  const lines = [
    siteName,
    `Prayer Timetable${schedule.englishDate ? ` — ${schedule.englishDate}` : ""}`,
    "",
    prayerLine(
      "Fajr",
      formatAdhanDisplay(schedule.prayers.fajr),
      formatIqamaDisplay(schedule.prayers.fajr),
    ),
  ];

  if (schedule.sunrise) {
    lines.push(`Sunrise: ${formatPrayerTime24h(schedule.sunrise)}`);
  }

  if (schedule.isFriday && schedule.jumuah.length > 0) {
    lines.push(
      prayerLine(
        "Dhuhr",
        formatPrayerTime24h(schedule.prayers.dhuhr?.adhan),
        formatPrayerTime24h(schedule.prayers.dhuhr?.iqama),
      ),
    );
    for (const slot of schedule.jumuah) {
      lines.push(
        `${getJumuahOrdinalLabel(slot.index)}: Adhan ${formatPrayerTime24h(slot.adhan)} · Iqama ${formatPrayerTime24h(slot.iqama ?? slot.adhan)}`,
      );
    }
  } else if (schedule.prayers.dhuhr) {
    lines.push(
      prayerLine(
        "Dhuhr",
        formatAdhanDisplay(schedule.prayers.dhuhr),
        formatIqamaDisplay(schedule.prayers.dhuhr),
      ),
    );
  }

  lines.push(
    prayerLine(
      "Asr",
      formatAdhanDisplay(schedule.prayers.asr),
      formatIqamaDisplay(schedule.prayers.asr),
    ),
    prayerLine(
      "Maghrib",
      formatAdhanDisplay(schedule.prayers.maghrib),
      formatIqamaDisplay(schedule.prayers.maghrib),
    ),
    prayerLine(
      "Isha",
      formatAdhanDisplay(schedule.prayers.isha),
      formatIqamaDisplay(schedule.prayers.isha),
    ),
    "",
    pageUrl,
  );

  return lines.join("\n");
}

export function buildWhatsAppShareUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

"use client";

import { useLiveNow } from "@/hooks/useLiveNow";
import { resolveDisplayCalendarDates } from "@/lib/display-timezone";
import {
  findNextPrayer,
  formatCountdown,
  formatLiveClock,
  formatNextPrayerCountdownLabel,
  getCountdownToNextPrayer,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-client";

interface PrayerTimesClockHeaderProps {
  englishDate: string | null;
  hijriDate: string | null;
  schedule?: PrayerTimesResponse;
}

export function PrayerTimesClockHeader({
  englishDate,
  hijriDate,
  schedule,
}: PrayerTimesClockHeaderProps) {
  const now = useLiveNow();
  const dates = schedule
    ? resolveDisplayCalendarDates(schedule, now)
    : { englishDate, hijriDate };

  return (
    <div className="prayer-times-clock-header">
      {dates.englishDate && (
        <p className="prayer-times-english-date">{dates.englishDate}</p>
      )}
      <p className="prayer-times-live-clock" aria-live="off">
        {now ? formatLiveClock(now) : "--:--:--"}
      </p>
      {dates.hijriDate && (
        <p className="prayer-times-hijri-date">{dates.hijriDate}</p>
      )}
    </div>
  );
}

interface PrayerTimesCountdownFooterProps {
  schedule: PrayerTimesResponse;
}

export function PrayerTimesCountdownFooter({
  schedule,
}: PrayerTimesCountdownFooterProps) {
  const now = useLiveNow();
  if (!now) return null;

  const nextPrayer = findNextPrayer(schedule, now);
  if (!nextPrayer) return null;

  const countdownSeconds = getCountdownToNextPrayer(nextPrayer, now, schedule);
  if (countdownSeconds === null) return null;

  return (
    <div className="prayer-times-countdown-footer">
      <p className="prayer-times-countdown-label">
        {formatNextPrayerCountdownLabel(nextPrayer)}
      </p>
      <p className="prayer-times-countdown-timer">
        {formatCountdown(countdownSeconds)}
      </p>
    </div>
  );
}

"use client";

import {
  formatAdhanDisplay,
  formatIqamaDisplay,
  formatJumuahNoticeLine,
  formatPrayerTime24h,
  getActiveFardPrayer,
  getActiveJumuahIndex,
  getJumuahOrdinalLabel,
  isCombinedMaghribIsha,
  type NextPrayer,
  type PrayerTimesResponse,
} from "@/lib/prayer-times-client";
import { FOLLOWS_MAGHRIB_LABEL } from "@/lib/prayer-iqama";
import { cn } from "@/lib/utils";

interface HomePrayerCardsProps {
  schedule: PrayerTimesResponse;
  now: Date | null;
  nextPrayer: NextPrayer | null;
}

function statusLabel(isActive: boolean, isNext: boolean) {
  if (isActive) return "Now";
  if (isNext) return "Next";
  return null;
}

function isNextFard(nextPrayer: NextPrayer | null, name: string) {
  return Boolean(
    nextPrayer?.type === "fard" &&
      nextPrayer.name.toLowerCase() === name.toLowerCase(),
  );
}

export function HomePrayerCards({
  schedule,
  now,
  nextPrayer,
}: HomePrayerCardsProps) {
  const activeFard = now ? getActiveFardPrayer(schedule, now) : null;
  const fridayJumuah = schedule.isFriday && schedule.jumuah.length > 0;
  const combinedMaghribIsha = isCombinedMaghribIsha(schedule);
  const afterMaghribLabel =
    schedule.prayers.isha.iqamaDisplay ??
    schedule.prayers.isha.adhanDisplay ??
    FOLLOWS_MAGHRIB_LABEL;
  const activeJumuahIndex =
    fridayJumuah && now
      ? getActiveJumuahIndex(schedule.jumuah, now, schedule.prayers.asr.adhan)
      : null;
  const jumuahIsNext = nextPrayer?.type === "jumuah";
  const weekdayJumuahNotice =
    !schedule.isFriday && schedule.configuredJumuah.length > 0
      ? formatJumuahNoticeLine(schedule.configuredJumuah)
      : null;

  const cards: Array<{
    key: string;
    name: string;
    adhan: string;
    iqama: string;
    isActive: boolean;
    isNext: boolean;
    note?: string | null;
  }> = [
    {
      key: "fajr",
      name: "Fajr",
      adhan: formatAdhanDisplay(schedule.prayers.fajr),
      iqama: formatIqamaDisplay(schedule.prayers.fajr),
      isActive: activeFard === "fajr",
      isNext: isNextFard(nextPrayer, "Fajr"),
    },
  ];

  if (fridayJumuah) {
    cards.push({
      key: "jumuah",
      name: "Jumu'ah",
      adhan: schedule.jumuah
        .map((slot) => formatPrayerTime24h(slot.adhan))
        .join(" / "),
      iqama: schedule.jumuah
        .map((slot) => formatPrayerTime24h(slot.iqama ?? slot.adhan))
        .join(" / "),
      isActive: activeJumuahIndex !== null,
      isNext: jumuahIsNext,
      note:
        schedule.jumuah.length > 1
          ? schedule.jumuah
              .map(
                (slot) =>
                  `${getJumuahOrdinalLabel(slot.index, schedule.jumuah.length)} ${formatPrayerTime24h(slot.iqama ?? slot.adhan)}`,
              )
              .join(" · ")
          : null,
    });
  } else if (schedule.prayers.dhuhr) {
    cards.push({
      key: "dhuhr",
      name: "Dhuhr",
      adhan: formatAdhanDisplay(schedule.prayers.dhuhr),
      iqama: formatIqamaDisplay(schedule.prayers.dhuhr),
      isActive: activeFard === "dhuhr",
      isNext: isNextFard(nextPrayer, "Dhuhr"),
      note: weekdayJumuahNotice,
    });
  }

  const remaining = [
    { key: "asr", name: "Asr" },
    { key: "maghrib", name: "Maghrib" },
    { key: "isha", name: "Isha" },
  ] as const;

  for (const prayer of remaining) {
    const slot = schedule.prayers[prayer.key];
    const combined = prayer.key === "isha" && combinedMaghribIsha;
    cards.push({
      key: prayer.key,
      name: prayer.name,
      adhan: combined ? afterMaghribLabel : formatAdhanDisplay(slot),
      iqama: combined ? afterMaghribLabel : formatIqamaDisplay(slot),
      isActive:
        activeFard === prayer.key ||
        (prayer.key === "isha" &&
          combinedMaghribIsha &&
          activeFard === "maghrib"),
      isNext: isNextFard(nextPrayer, prayer.name),
      note: combined ? "Combined with Maghrib" : null,
    });
  }

  return (
    <div>
      <div className="home-prayer-cards">
        {cards.map((card) => {
          const label = statusLabel(card.isActive, card.isNext);
          return (
            <article
              key={card.key}
              className={cn(
                "home-prayer-card",
                card.isNext && "home-prayer-card-next",
                card.isActive && "home-prayer-card-active",
              )}
            >
              {label ? (
                <span className="home-prayer-card-status">{label}</span>
              ) : null}
              <h3 className="home-prayer-card-name">{card.name}</h3>
              <p className="home-prayer-card-time">
                <span>Adhan</span>
                <strong>{card.adhan}</strong>
              </p>
              <p className="home-prayer-card-time home-prayer-card-iqama">
                <span>Iqama</span>
                <strong>{card.iqama}</strong>
              </p>
              {card.note ? (
                <p className="home-prayer-card-note">{card.note}</p>
              ) : null}
            </article>
          );
        })}
      </div>

      {schedule.sunrise ? (
        <p className="home-prayer-sunrise">
          Sunrise <strong>{formatPrayerTime24h(schedule.sunrise)}</strong>
        </p>
      ) : null}
    </div>
  );
}

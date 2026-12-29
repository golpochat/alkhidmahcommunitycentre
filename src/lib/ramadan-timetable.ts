import "server-only";

import { addDays, differenceInCalendarDays, format, getDay, parseISO } from "date-fns";
import { db } from "@/lib/db";
import {
  addMinutesToTime,
  type AlAdhanCalendarDay,
  normalizeTime,
  parseAlAdhanGregorianDate,
} from "@/lib/prayer-times-pure";
import { fetchAlAdhan, fetchAlAdhanHijriCalendar } from "@/lib/prayer-times-aladhan";
import { fetchIfiTimings } from "@/lib/prayer-times-ifi";
import {
  formatRamadanTime,
  normalizeRamadanRowTimes,
  resolveRamadanIshaTime,
  shouldRefreshRamadanIsha,
} from "@/lib/ramadan-format";
import {
  assertRamadanNotesWithinLimit,
  normalizeRamadanNotesValue,
} from "@/lib/ramadan-notes-html";
import type {
  RamadanSeasonInfo,
  UpcomingRamadanSeasonInfo,
} from "@/lib/ramadan-season-types";
import {
  EMPTY_RAMADAN_SETTINGS,
  normalizeRamadanQrSlotCount,
  normalizeRamadanStartDayOffset,
  normalizeRamadanSuhoorOffsetMinutes,
  type RamadanSettingsData,
} from "@/lib/ramadan-settings-types";
import { listRamadanPaymentQrs } from "@/lib/ramadan-payment-qr";
import { listActiveDonationCategories } from "@/lib/donation-categories";
import { getSettingsMap } from "@/lib/queries";
import { isHijriRamadanStorageYear } from "@/lib/ramadan-season-types";
import { getPrayerTimesForDate } from "@/lib/prayer-times";
import {
  getRamadanSeasonForHijriYear,
  getUpcomingRamadanSeason,
} from "@/lib/ramadan-seasons";
import { SETTING_KEYS } from "@/lib/settings";

export {
  RAMADAN_NOTES_MAX_LENGTH,
  RAMADAN_QR_MAX_SLOTS,
} from "@/lib/ramadan-settings-types";
export type { RamadanSettingsData } from "@/lib/ramadan-settings-types";

export interface RamadanDayRow {
  id?: string;
  date: string;
  dayName: string;
  hijriDay: number | null;
  hijriDate: string;
  suhoorEnd: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  iftar: string;
  isha: string;
  taraweeh: string;
  notes: string;
  isCommunityIftar: boolean;
  isOddNight: boolean;
  isLastTen: boolean;
  isFriday: boolean;
}

const RAMADAN_SETTING_PREFIX = "ramadan_season_";

function seasonSettingKey(kind: "start" | "end", year: number) {
  return `${RAMADAN_SETTING_PREFIX}${kind}_${year}`;
}

function suhoorSettingKey(year: number) {
  return `${RAMADAN_SETTING_PREFIX}suhoor_${year}`;
}

function formatHijriLabel(hijri: AlAdhanCalendarDay["date"]["hijri"]) {
  return `${hijri.day} ${hijri.month.en} ${hijri.year} AH`;
}

function ramadanFlags(hijriDay: number) {
  return {
    isOddNight: hijriDay % 2 === 1,
    isLastTen: hijriDay >= 21,
  };
}

function resolvePrayerAdhan(
  resolved: string | null | undefined,
  apiFallback: string | undefined
): string {
  return formatRamadanTime(resolved ?? normalizeTime(apiFallback) ?? "");
}

async function buildRamadanRowForDate(
  day: AlAdhanCalendarDay,
  referenceRow?: Pick<RamadanDayRow, "maghrib" | "isha">,
  suhoorOffsetMinutes = 10,
): Promise<Omit<RamadanDayRow, "id">> {
  const dateKey = parseAlAdhanGregorianDate(day.date.gregorian.date);
  const timings = day.timings;
  const hijriDay = Number(day.date.hijri.day);
  const flags = ramadanFlags(hijriDay);
  const resolved = await getPrayerTimesForDate(dateKey);

  const fajr = resolvePrayerAdhan(
    resolved.prayers.fajr?.adhan,
    timings.Fajr
  );
  const maghrib = resolvePrayerAdhan(
    resolved.prayers.maghrib?.adhan,
    timings.Maghrib
  );
  const isha = resolveRamadanIshaTime(
    resolved.prayers.isha,
    maghrib,
    timings.Isha,
    referenceRow,
  );

  return {
    date: dateKey,
    dayName: format(parseISO(dateKey), "EEEE"),
    hijriDay: hijriDay > 0 ? hijriDay : null,
    hijriDate: formatHijriLabel(day.date.hijri),
    suhoorEnd: fajr
      ? formatRamadanTime(addMinutesToTime(fajr, -suhoorOffsetMinutes))
      : "",
    fajr,
    sunrise: resolvePrayerAdhan(resolved.sunrise, timings.Sunrise),
    dhuhr: resolvePrayerAdhan(resolved.prayers.dhuhr?.adhan, timings.Dhuhr),
    asr: resolvePrayerAdhan(resolved.prayers.asr?.adhan, timings.Asr),
    maghrib,
    iftar: maghrib,
    isha,
    taraweeh: isha,
    notes: "",
    isCommunityIftar: false,
    isOddNight: flags.isOddNight,
    isLastTen: flags.isLastTen,
    isFriday: getDay(parseISO(dateKey)) === 5,
  };
}

async function buildRamadanRowForGregorianDate(
  dateKey: string,
  hijriDay: number,
  hijriYear: number,
  referenceRow?: Pick<RamadanDayRow, "maghrib" | "isha">,
  suhoorOffsetMinutes = 10,
): Promise<Omit<RamadanDayRow, "id">> {
  const resolved = await getPrayerTimesForDate(dateKey);
  let apiTimings: { Isha?: string; Fajr?: string; Sunrise?: string; Dhuhr?: string; Asr?: string; Maghrib?: string } = {};

  try {
    apiTimings = await fetchIfiTimings(parseISO(dateKey));
  } catch {
    try {
      const aladhan = await fetchAlAdhan(parseISO(dateKey));
      apiTimings = aladhan.data.timings;
    } catch {
      // Mosque overrides still apply when the live APIs are unavailable.
    }
  }

  const fajr = resolvePrayerAdhan(
    resolved.prayers.fajr?.adhan,
    apiTimings.Fajr,
  );
  const maghrib = resolvePrayerAdhan(
    resolved.prayers.maghrib?.adhan,
    apiTimings.Maghrib,
  );
  const isha = resolveRamadanIshaTime(
    resolved.prayers.isha,
    maghrib,
    apiTimings.Isha,
    referenceRow,
  );
  const flags = ramadanFlags(hijriDay);

  return {
    date: dateKey,
    dayName: format(parseISO(dateKey), "EEEE"),
    hijriDay,
    hijriDate: `${hijriDay} Ramadan ${hijriYear} AH`,
    suhoorEnd: fajr
      ? formatRamadanTime(addMinutesToTime(fajr, -suhoorOffsetMinutes))
      : "",
    fajr,
    sunrise: resolvePrayerAdhan(resolved.sunrise, apiTimings.Sunrise),
    dhuhr: resolvePrayerAdhan(resolved.prayers.dhuhr?.adhan, apiTimings.Dhuhr),
    asr: resolvePrayerAdhan(resolved.prayers.asr?.adhan, apiTimings.Asr),
    maghrib,
    iftar: maghrib,
    isha,
    taraweeh: isha,
    notes: "",
    isCommunityIftar: false,
    isOddNight: flags.isOddNight,
    isLastTen: flags.isLastTen,
    isFriday: getDay(parseISO(dateKey)) === 5,
  };
}

export function resolveUpcomingRamadanSeason(
  calculated: { hijriYear: number; startDate: string; endDate: string },
  settings: Pick<RamadanSettingsData, "startDayOffset" | "isThirtyDayMonth">,
): UpcomingRamadanSeasonInfo {
  const startDayOffset = normalizeRamadanStartDayOffset(settings.startDayOffset);
  const dayCount = settings.isThirtyDayMonth ? 30 : 29;
  const startDate = format(
    addDays(parseISO(calculated.startDate), startDayOffset),
    "yyyy-MM-dd",
  );
  const endDate = format(addDays(parseISO(startDate), dayCount - 1), "yyyy-MM-dd");

  return {
    hijriYear: calculated.hijriYear,
    calculatedStartDate: calculated.startDate,
    calculatedEndDate: calculated.endDate,
    startDate,
    endDate,
    startDayOffset,
    isThirtyDayMonth: settings.isThirtyDayMonth,
    dayCount,
  };
}

async function generateRamadanRows(
  season: UpcomingRamadanSeasonInfo,
  suhoorOffsetMinutes = 10,
): Promise<RamadanDayRow[]> {
  const calendar = await fetchAlAdhanHijriCalendar(season.hijriYear, 9);
  const calendarByDate = new Map(
    calendar.data.map((day) => [
      parseAlAdhanGregorianDate(day.date.gregorian.date),
      day,
    ]),
  );

  const rows: RamadanDayRow[] = [];

  for (let index = 0; index < season.dayCount; index += 1) {
    const hijriDay = index + 1;
    const dateKey = format(
      addDays(parseISO(season.startDate), index),
      "yyyy-MM-dd",
    );
    const calendarDay = calendarByDate.get(dateKey);
    const referenceRow = rows[rows.length - 1];
    const flags = ramadanFlags(hijriDay);

    const row = calendarDay
      ? await buildRamadanRowForDate(
          calendarDay,
          referenceRow,
          suhoorOffsetMinutes,
        )
      : await buildRamadanRowForGregorianDate(
          dateKey,
          hijriDay,
          season.hijriYear,
          referenceRow,
          suhoorOffsetMinutes,
        );

    rows.push(
      normalizeRamadanRowTimes({
        ...row,
        date: dateKey,
        dayName: format(parseISO(dateKey), "EEEE"),
        hijriDay,
        hijriDate: `${hijriDay} Ramadan ${season.hijriYear} AH`,
        isFriday: getDay(parseISO(dateKey)) === 5,
        isOddNight: flags.isOddNight,
        isLastTen: flags.isLastTen,
      }),
    );
  }

  if (rows.length === 0) {
    throw new Error("No Ramadan days found for the upcoming season.");
  }

  return rows;
}

async function findRamadanDatesForGregorianYear(gregorianYear: number) {
  const candidateHijriYears = [
    gregorianYear - 579,
    gregorianYear - 578,
    gregorianYear - 580,
    gregorianYear - 577,
  ];

  for (const hijriYear of candidateHijriYears) {
    try {
      const calendar = await fetchAlAdhanHijriCalendar(hijriYear, 9);
      const daysInGregorianYear = calendar.data.filter((day) => {
        const dateKey = parseAlAdhanGregorianDate(day.date.gregorian.date);
        return parseISO(dateKey).getFullYear() === gregorianYear;
      });

      if (daysInGregorianYear.length < 20) {
        continue;
      }

      const startDate = parseAlAdhanGregorianDate(
        daysInGregorianYear[0].date.gregorian.date
      );
      const endDate = parseAlAdhanGregorianDate(
        daysInGregorianYear[daysInGregorianYear.length - 1].date.gregorian.date
      );

      return { startDate, endDate, hijriYear };
    } catch {
      continue;
    }
  }

  throw new Error(
    `Could not determine Ramadan dates for ${gregorianYear}. Set start/end dates manually.`
  );
}

export async function getCalculatedRamadanSeasonDates(year: number) {
  if (isHijriRamadanStorageYear(year)) {
    const season = await getRamadanSeasonForHijriYear(year);
    return {
      startDate: season.startDate,
      endDate: season.endDate,
      hijriYear: season.hijriYear,
    };
  }

  return findRamadanDatesForGregorianYear(year);
}

export async function getRamadanSeasonInfo(year: number): Promise<RamadanSeasonInfo> {
  const calculated = await getCalculatedRamadanSeasonDates(year);
  const settings = await getSettingsMap();
  const startOverride = settings[seasonSettingKey("start", year)]?.trim();
  const endOverride = settings[seasonSettingKey("end", year)]?.trim();
  const hasOverride = Boolean(startOverride && endOverride);

  return {
    hijriYear: isHijriRamadanStorageYear(year)
      ? year
      : calculated.hijriYear ?? null,
    startDate: hasOverride ? startOverride! : calculated.startDate,
    endDate: hasOverride ? endOverride! : calculated.endDate,
    calculatedStartDate: calculated.startDate,
    calculatedEndDate: calculated.endDate,
    isMoonSightingOverride: hasOverride,
  };
}

export async function getRamadanSeasonDates(year: number) {
  const info = await getRamadanSeasonInfo(year);
  return {
    startDate: info.startDate,
    endDate: info.endDate,
    hijriYear: info.hijriYear,
  };
}

function assertValidRamadanSeasonRange(startDate: string, endDate: string) {
  if (!startDate || !endDate) {
    throw new Error("Start and end dates are required.");
  }
  if (endDate < startDate) {
    throw new Error("Ramadan end date must be on or after the start date.");
  }

  const dayCount =
    differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
  if (dayCount < 27 || dayCount > 32) {
    throw new Error(
      "Ramadan should be between 27 and 32 days. Check the moon sighting dates."
    );
  }
}

export async function saveRamadanSeasonDates(
  year: number,
  startDate: string,
  endDate: string
) {
  assertValidRamadanSeasonRange(startDate, endDate);

  await db.setting.upsert({
    where: { key: seasonSettingKey("start", year) },
    create: { key: seasonSettingKey("start", year), value: startDate },
    update: { value: startDate },
  });
  await db.setting.upsert({
    where: { key: seasonSettingKey("end", year) },
    create: { key: seasonSettingKey("end", year), value: endDate },
    update: { value: endDate },
  });
}

export async function clearRamadanSeasonDateOverrides(year: number) {
  await db.setting.deleteMany({
    where: {
      key: {
        in: [seasonSettingKey("start", year), seasonSettingKey("end", year)],
      },
    },
  });
}

export async function saveRamadanMoonSightingDates(
  year: number,
  startDate: string,
  endDate: string
): Promise<RamadanSeasonInfo> {
  assertValidRamadanSeasonRange(startDate, endDate);

  const calculated = await getCalculatedRamadanSeasonDates(year);
  if (
    startDate === calculated.startDate &&
    endDate === calculated.endDate
  ) {
    await clearRamadanSeasonDateOverrides(year);
  } else {
    await saveRamadanSeasonDates(year, startDate, endDate);
  }

  return getRamadanSeasonInfo(year);
}

export async function resetRamadanMoonSightingDates(
  year: number
): Promise<RamadanSeasonInfo> {
  await clearRamadanSeasonDateOverrides(year);
  return getRamadanSeasonInfo(year);
}

function mapDbRow(row: {
  id: string;
  date: Date;
  hijriDay: number | null;
  hijriDate: string | null;
  suhoorEnd: string | null;
  fajr: string | null;
  sunrise: string | null;
  dhuhr: string | null;
  asr: string | null;
  maghrib: string | null;
  iftar: string | null;
  isha: string | null;
  taraweeh: string | null;
  notes: string | null;
  isCommunityIftar: boolean;
  isOddNight: boolean;
  isLastTen: boolean;
}): RamadanDayRow {
  const dateKey = format(row.date, "yyyy-MM-dd");
  const normalized = normalizeRamadanRowTimes({
    suhoorEnd: row.suhoorEnd ?? "",
    fajr: row.fajr ?? "",
    sunrise: row.sunrise ?? "",
    dhuhr: row.dhuhr ?? "",
    asr: row.asr ?? "",
    maghrib: row.maghrib ?? "",
    iftar: row.iftar ?? row.maghrib ?? "",
    isha: row.isha ?? "",
    taraweeh: row.taraweeh ?? "",
  });

  return {
    id: row.id,
    date: dateKey,
    dayName: format(row.date, "EEEE"),
    hijriDay: row.hijriDay,
    hijriDate: row.hijriDate ?? "",
    suhoorEnd: normalized.suhoorEnd ?? "",
    fajr: normalized.fajr ?? "",
    sunrise: normalized.sunrise ?? "",
    dhuhr: normalized.dhuhr ?? "",
    asr: normalized.asr ?? "",
    maghrib: normalized.maghrib ?? "",
    iftar: normalized.iftar ?? "",
    isha: normalized.isha ?? "",
    taraweeh: normalized.taraweeh ?? "",
    notes: row.notes ?? "",
    isCommunityIftar: row.isCommunityIftar,
    isOddNight: row.isOddNight,
    isLastTen: row.isLastTen,
    isFriday: getDay(row.date) === 5,
  };
}

import {
  getRamadanDayCount,
  renumberRamadanRows,
} from "@/lib/ramadan-row-utils";

function rowNeedsPrayerRefresh(row: RamadanDayRow): boolean {
  return !row.fajr?.trim() || !row.maghrib?.trim() || !row.isha?.trim();
}

async function refreshRamadanRowPrayerTimes(
  row: RamadanDayRow,
  hijriYear: number,
  hijriDay: number,
  referenceRow?: Pick<RamadanDayRow, "maghrib" | "isha">,
  suhoorOffsetMinutes = 10,
): Promise<RamadanDayRow> {
  const refreshed = await buildRamadanRowForGregorianDate(
    row.date,
    hijriDay,
    hijriYear,
    referenceRow,
    suhoorOffsetMinutes,
  );

  return normalizeRamadanRowTimes({
    ...row,
    ...refreshed,
    id: row.id,
    notes: row.notes,
    isCommunityIftar: row.isCommunityIftar,
  });
}

export async function ensureRamadanRowsForSeason(
  season: UpcomingRamadanSeasonInfo,
  rows: RamadanDayRow[],
  suhoorOffsetMinutes = 10,
): Promise<RamadanDayRow[]> {
  if (rows.length !== season.dayCount) {
    return generateRamadanRows(season, suhoorOffsetMinutes);
  }

  const renumbered = renumberRamadanRows(rows, season.hijriYear);
  const refreshed: RamadanDayRow[] = [];

  for (let index = 0; index < renumbered.length; index += 1) {
    const row = renumbered[index];
    const referenceRow = refreshed[index - 1];

    if (
      row.hijriDay &&
      (rowNeedsPrayerRefresh(row) ||
        shouldRefreshRamadanIsha(row, referenceRow))
    ) {
      refreshed.push(
        await refreshRamadanRowPrayerTimes(
          row,
          season.hijriYear,
          row.hijriDay,
          referenceRow,
          suhoorOffsetMinutes,
        ),
      );
      continue;
    }

    refreshed.push(row);
  }

  return refreshed;
}

export { getRamadanDayCount, renumberRamadanRows } from "@/lib/ramadan-row-utils";

export async function listRamadanTimetable(year: number) {
  const settings = await getRamadanSettings(year);
  const rows = await db.ramadanTimetable.findMany({
    where: { year },
    orderBy: { date: "asc" },
  });
  const mapped = rows.map(mapDbRow);

  if (mapped.length === 0) {
    return mapped;
  }

  try {
    const upcoming = await getUpcomingRamadanSeason();
    if (upcoming.hijriYear === year) {
      const season = resolveUpcomingRamadanSeason(upcoming, settings);
      return ensureRamadanRowsForSeason(
        season,
        mapped,
        settings.suhoorOffsetMinutes,
      );
    }
  } catch {
    // Fall back to trimming/renumbering saved rows for non-upcoming seasons.
  }

  const dayCount = getRamadanDayCount(settings);
  return renumberRamadanRows(mapped.slice(0, dayCount), year);
}

export async function generateRamadanTimetable(year: number) {
  const upcoming = await getUpcomingRamadanSeason();
  if (upcoming.hijriYear !== year) {
    throw new Error("Only the upcoming Ramadan season can be generated.");
  }

  const settings = await getRamadanSettings(year);
  const season = resolveUpcomingRamadanSeason(upcoming, settings);
  const rows = await generateRamadanRows(season, settings.suhoorOffsetMinutes);

  return {
    year,
    hijriYear: season.hijriYear,
    startDate: season.startDate,
    endDate: season.endDate,
    season,
    rows,
  };
}

export async function generateUpcomingRamadanTimetable() {
  const upcoming = await getUpcomingRamadanSeason();
  return generateRamadanTimetable(upcoming.hijriYear);
}

export async function getDefaultRamadanSettings(): Promise<RamadanSettingsData> {
  return { ...EMPTY_RAMADAN_SETTINGS };
}

function mergeRamadanSettings(
  defaults: RamadanSettingsData,
  saved: {
    notesMessage: string | null;
    qrSlotCount?: number | null;
    startDayOffset?: number | null;
    isThirtyDayMonth?: boolean | null;
  } | null,
  suhoorOffsetMinutes?: number,
): RamadanSettingsData {
  if (!saved) {
    return {
      ...defaults,
      suhoorOffsetMinutes: normalizeRamadanSuhoorOffsetMinutes(
        suhoorOffsetMinutes ?? defaults.suhoorOffsetMinutes,
      ),
    };
  }

  return {
    notesMessage: saved.notesMessage?.trim()
      ? normalizeRamadanNotesValue(saved.notesMessage)
      : defaults.notesMessage,
    qrSlotCount: normalizeRamadanQrSlotCount(saved.qrSlotCount),
    startDayOffset: normalizeRamadanStartDayOffset(saved.startDayOffset),
    isThirtyDayMonth: saved.isThirtyDayMonth === true,
    suhoorOffsetMinutes: normalizeRamadanSuhoorOffsetMinutes(
      suhoorOffsetMinutes ?? defaults.suhoorOffsetMinutes,
    ),
  };
}

export async function getRamadanSettings(year: number): Promise<RamadanSettingsData> {
  const defaults = await getDefaultRamadanSettings();
  const [saved, settings] = await Promise.all([
    db.ramadanSettings.findUnique({ where: { year } }),
    getSettingsMap(),
  ]);
  return mergeRamadanSettings(
    defaults,
    saved,
    settings[suhoorSettingKey(year)]
      ? Number(settings[suhoorSettingKey(year)])
      : undefined,
  );
}

export async function saveRamadanSettings(year: number, settings: Partial<RamadanSettingsData>) {
  const current = await getRamadanSettings(year);

  const next: RamadanSettingsData = {
    notesMessage:
      settings.notesMessage !== undefined
        ? assertRamadanNotesWithinLimit(settings.notesMessage)
        : current.notesMessage,
    qrSlotCount: normalizeRamadanQrSlotCount(
      settings.qrSlotCount ?? current.qrSlotCount,
    ),
    startDayOffset: normalizeRamadanStartDayOffset(
      settings.startDayOffset ?? current.startDayOffset,
    ),
    isThirtyDayMonth:
      settings.isThirtyDayMonth ?? current.isThirtyDayMonth,
    suhoorOffsetMinutes: normalizeRamadanSuhoorOffsetMinutes(
      settings.suhoorOffsetMinutes ?? current.suhoorOffsetMinutes,
    ),
  };

  await db.ramadanSettings.upsert({
    where: { year },
    create: {
      year,
      notesMessage: next.notesMessage || null,
      qrSlotCount: next.qrSlotCount,
      startDayOffset: next.startDayOffset,
      isThirtyDayMonth: next.isThirtyDayMonth,
    },
    update: {
      notesMessage: next.notesMessage || null,
      qrSlotCount: next.qrSlotCount,
      startDayOffset: next.startDayOffset,
      isThirtyDayMonth: next.isThirtyDayMonth,
    },
  });

  await db.setting.upsert({
    where: { key: suhoorSettingKey(year) },
    create: {
      key: suhoorSettingKey(year),
      value: String(next.suhoorOffsetMinutes),
    },
    update: { value: String(next.suhoorOffsetMinutes) },
  });

  return next;
}

export async function getRamadanNotesMessage(year: number) {
  const settings = await getRamadanSettings(year);
  return settings.notesMessage;
}

export async function getUpcomingRamadanTimetablePayload() {
  const upcoming = await getUpcomingRamadanSeason();
  const year = upcoming.hijriYear;
  const settings = await getRamadanSettings(year);
  const season = resolveUpcomingRamadanSeason(upcoming, settings);
  const savedRows = await db.ramadanTimetable.findMany({
    where: { year },
    orderBy: { date: "asc" },
  });
  const rows =
    savedRows.length === season.dayCount
      ? await ensureRamadanRowsForSeason(
          season,
          savedRows.map(mapDbRow),
          settings.suhoorOffsetMinutes,
        )
      : await generateRamadanRows(season, settings.suhoorOffsetMinutes);
  const paymentQrs = await listRamadanPaymentQrs(year, settings.qrSlotCount);
  const categories = await listActiveDonationCategories();

  return {
    year,
    season,
    rows,
    settings,
    paymentQrs,
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      donationUrl: category.donationUrl,
    })),
  };
}

export async function updateUpcomingRamadanConfig(
  patch: Partial<
    Pick<
      RamadanSettingsData,
      "startDayOffset" | "isThirtyDayMonth" | "suhoorOffsetMinutes"
    >
  >,
) {
  const upcoming = await getUpcomingRamadanSeason();
  const year = upcoming.hijriYear;
  const settings = await saveRamadanSettings(year, patch);
  const season = resolveUpcomingRamadanSeason(upcoming, settings);
  const rows = await generateRamadanRows(season, settings.suhoorOffsetMinutes);

  return {
    year,
    season,
    settings,
    rows,
  };
}

export async function getRamadanTimetablePayload(year: number) {
  const rows = await listRamadanTimetable(year);
  let season: RamadanSeasonInfo = {
    hijriYear: isHijriRamadanStorageYear(year) ? year : null,
    startDate: "",
    endDate: "",
    calculatedStartDate: "",
    calculatedEndDate: "",
    isMoonSightingOverride: false,
  };

  try {
    season = await getRamadanSeasonInfo(year);
  } catch {
    // Season dates unavailable until AlAdhan can be reached.
  }

  const settings = await getRamadanSettings(year);
  const paymentQrs = await listRamadanPaymentQrs(year, settings.qrSlotCount);
  const categories = await listActiveDonationCategories();

  return {
    year,
    season,
    rows,
    settings,
    paymentQrs,
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      donationUrl: category.donationUrl,
    })),
  };
}

export async function saveRamadanTimetable(
  year: number,
  rows: RamadanDayRow[],
  season?: { startDate: string; endDate: string },
  settings?: Partial<RamadanSettingsData>,
  options?: { resetMoonSightingDates?: boolean }
) {
  if (options?.resetMoonSightingDates) {
    await clearRamadanSeasonDateOverrides(year);
  } else if (season) {
    await saveRamadanMoonSightingDates(
      year,
      season.startDate,
      season.endDate
    );
  }

  await db.$transaction(
    rows.map((row) => {
      const normalized = normalizeRamadanRowTimes(row);
      return db.ramadanTimetable.upsert({
        where: {
          year_date: {
            year,
            date: parseISO(row.date),
          },
        },
        create: {
          year,
          date: parseISO(row.date),
          hijriDay: row.hijriDay,
          hijriDate: row.hijriDate,
          suhoorEnd: normalized.suhoorEnd,
          fajr: normalized.fajr,
          sunrise: normalized.sunrise,
          dhuhr: normalized.dhuhr,
          asr: normalized.asr,
          maghrib: normalized.maghrib,
          iftar: normalized.iftar || normalized.maghrib,
          isha: normalized.isha,
          taraweeh: normalized.taraweeh,
          notes: row.notes,
          isCommunityIftar: row.isCommunityIftar,
          isOddNight: row.isOddNight,
          isLastTen: row.isLastTen,
        },
        update: {
          hijriDay: row.hijriDay,
          hijriDate: row.hijriDate,
          suhoorEnd: normalized.suhoorEnd,
          fajr: normalized.fajr,
          sunrise: normalized.sunrise,
          dhuhr: normalized.dhuhr,
          asr: normalized.asr,
          maghrib: normalized.maghrib,
          iftar: normalized.iftar || normalized.maghrib,
          isha: normalized.isha,
          taraweeh: normalized.taraweeh,
          notes: row.notes,
          isCommunityIftar: row.isCommunityIftar,
          isOddNight: row.isOddNight,
          isLastTen: row.isLastTen,
        },
      });
    })
  );

  let savedSettings: RamadanSettingsData | undefined;
  if (settings !== undefined) {
    savedSettings = await saveRamadanSettings(year, settings);
  }

  await db.setting.upsert({
    where: { key: SETTING_KEYS.ramadanActiveYear },
    create: { key: SETTING_KEYS.ramadanActiveYear, value: String(year) },
    update: { value: String(year) },
  });

  return {
    rows: await listRamadanTimetable(year),
    settings: savedSettings ?? (settings !== undefined ? await getRamadanSettings(year) : undefined),
  };
}

export async function getActiveRamadanYear() {
  const settings = await getSettingsMap();
  const value = settings[SETTING_KEYS.ramadanActiveYear]?.trim();
  return value ? Number(value) : null;
}

function parseHomePublishedSetting(value: string | undefined) {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

export async function getRamadanTimetableHomePublishState() {
  const settings = await getSettingsMap();
  const year = await getActiveRamadanYear();
  const rows = year ? await listRamadanTimetable(year) : [];
  const hasData = rows.length > 0;
  const explicit = parseHomePublishedSetting(
    settings[SETTING_KEYS.ramadanTimetableHomePublished],
  );
  const published =
    explicit === false
      ? false
      : explicit === true || (hasData && explicit === null);

  return {
    published: published && hasData,
    year,
    hasData,
  };
}

export async function setRamadanTimetableHomePublished(published: boolean) {
  await db.setting.upsert({
    where: { key: SETTING_KEYS.ramadanTimetableHomePublished },
    create: {
      key: SETTING_KEYS.ramadanTimetableHomePublished,
      value: String(published),
    },
    update: { value: String(published) },
  });
}

export async function isRamadanTimetableHomePublished() {
  const state = await getRamadanTimetableHomePublishState();
  return state.published;
}

import type { RamadanSettingsData } from "@/lib/ramadan-settings-types";

export interface RamadanRowLike {
  hijriDay?: number | null;
  hijriDate?: string;
  isOddNight?: boolean;
  isLastTen?: boolean;
}

export function getRamadanDayCount(
  settings: Pick<RamadanSettingsData, "isThirtyDayMonth">,
): number {
  return settings.isThirtyDayMonth ? 30 : 29;
}

function ramadanRowFlags(hijriDay: number) {
  return {
    isOddNight: hijriDay % 2 === 1,
    isLastTen: hijriDay >= 21,
  };
}

export function renumberRamadanRows<T extends RamadanRowLike>(
  rows: T[],
  hijriYear: number,
): T[] {
  return rows.map((row, index) => {
    const hijriDay = index + 1;
    const flags = ramadanRowFlags(hijriDay);

    return {
      ...row,
      hijriDay,
      hijriDate: `${hijriDay} Ramadan ${hijriYear} AH`,
      isOddNight: flags.isOddNight,
      isLastTen: flags.isLastTen,
    };
  });
}

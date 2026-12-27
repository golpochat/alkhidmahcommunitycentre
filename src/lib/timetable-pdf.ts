import "server-only";

import type { RamadanDayRow } from "@/lib/ramadan-timetable";
import type {
  RamadanPaymentQRItem,
  RamadanSettingsData,
} from "@/lib/ramadan-settings-types";
import { renderRamadanTimetablePdf } from "@/lib/ramadan-pdf";

export async function ramadanTimetableToPdfBuffer(input: {
  year: number;
  hijriYear?: number | null;
  startDate: string;
  endDate: string;
  rows: RamadanDayRow[];
  settings: RamadanSettingsData;
  paymentQrs?: RamadanPaymentQRItem[];
}) {
  return renderRamadanTimetablePdf(input);
}

export function timetablePdfFilename(_kind: "ramadan", year: number) {
  return `ramadan-timetable-${year}.pdf`;
}

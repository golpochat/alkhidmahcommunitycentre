import { NextRequest, NextResponse } from "next/server";
import { addDays, format, parseISO } from "date-fns";
import {
  getPrayerTimesForDate,
  parseDateParam,
  toDateKey,
} from "@/lib/prayer-times";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");

  try {
    const data = await getPrayerTimesForDate(date);
    const todayKey = toDateKey(parseDateParam());

    if (!date || data.date === todayKey) {
      try {
        const tomorrowKey = format(
          addDays(parseISO(data.date), 1),
          "yyyy-MM-dd",
        );
        const tomorrow = await getPrayerTimesForDate(tomorrowKey);
        data.tomorrow = {
          date: tomorrow.date,
          englishDate: tomorrow.englishDate,
          hijriDate: tomorrow.hijriDate,
          sunrise: tomorrow.sunrise,
          dhuhr: tomorrow.prayers.dhuhr,
        };
      } catch {
        // Today's times still load if tomorrow is unavailable.
      }
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch prayer times";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

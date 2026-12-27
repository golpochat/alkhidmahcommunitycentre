import { NextRequest, NextResponse } from "next/server";
import { addDays, format, parseISO } from "date-fns";
import {
  getPrayerTimesForDate,
  parseDateParam,
  toDateKey,
} from "@/lib/prayer-times";
import { buildPrayerTimesShareFilename } from "@/lib/prayer-times-share";
import { renderPrayerTimesShareImage } from "@/lib/prayer-times-share-image";
import { getSiteBranding } from "@/lib/site-branding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const date = new URL(request.url).searchParams.get("date");

  try {
    const [schedule, branding] = await Promise.all([
      getPrayerTimesForDate(date),
      getSiteBranding(),
    ]);
    const todayKey = toDateKey(parseDateParam());

    if (!date || schedule.date === todayKey) {
      try {
        const tomorrowKey = format(
          addDays(parseISO(schedule.date), 1),
          "yyyy-MM-dd",
        );
        const tomorrow = await getPrayerTimesForDate(tomorrowKey);
        schedule.tomorrow = {
          date: tomorrow.date,
          englishDate: tomorrow.englishDate,
          hijriDate: tomorrow.hijriDate,
          sunrise: tomorrow.sunrise,
          dhuhr: tomorrow.prayers.dhuhr,
        };
      } catch {
        // Today's times still render if tomorrow is unavailable.
      }
    }
    const png = await renderPrayerTimesShareImage({
      schedule,
      siteName: branding.siteName,
      siteUrl: branding.siteUrl,
    });

    return new NextResponse(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="${buildPrayerTimesShareFilename(schedule.date)}"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create prayer times image";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

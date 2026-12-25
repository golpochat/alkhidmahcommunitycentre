import { NextRequest, NextResponse } from "next/server";
import {
  expireDisplayNotices,
  refreshAyatCache,
} from "@/lib/display-api";
import { getSeasonalFlags } from "@/lib/seasonal";
import { getCachedPrayerTimesForDisplay } from "@/lib/display-api";
import { runRamadanAutomation } from "@/lib/ramadan-cron";
import { runScheduledPublish } from "@/lib/scheduled-publish";
import { isValidCronRequest } from "@/lib/cron-auth";
import { refreshPrayerTimingCache } from "@/lib/prayer-timing-cache";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "Cron secret not configured" },
      { status: 503 }
    );
  }

  if (!isValidCronRequest(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let prayerTimingCache: { saved: number; error?: string } = { saved: 0 };
    try {
      prayerTimingCache = await refreshPrayerTimingCache();
    } catch (error) {
      prayerTimingCache = {
        saved: 0,
        error: error instanceof Error ? error.message : "Prayer cache refresh failed",
      };
    }

    const schedule = await getCachedPrayerTimesForDisplay();
    const seasonal = await getSeasonalFlags(schedule);
    const expired = await expireDisplayNotices();
    const ayat = await refreshAyatCache();
    const scheduledPublish = await runScheduledPublish();
    const ramadan = await runRamadanAutomation();

    return NextResponse.json({
      ok: true,
      seasonal,
      expired,
      ayatCount: ayat.length,
      scheduledPublish,
      ramadan,
      prayerTimingCache,
      ranAt: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cron failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

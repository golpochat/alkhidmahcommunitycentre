"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrayerTimesDisplay } from "@/components/prayer-times/prayer-times-display";
import { PrayerTimesWhatsAppShare } from "@/components/prayer-times/prayer-times-whatsapp-share";
import {
  PrayerTimesClockHeader,
  PrayerTimesCountdownFooter,
} from "@/components/prayer-times/prayer-times-live-status";
import { useLiveNow } from "@/hooks/useLiveNow";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";
import { withJumuahTablePreview } from "@/lib/prayer-times-client";

const PRAYER_CACHE_KEY = "alkhidmah-prayer-cache-v1";

export function PrayerTimesWidget({ siteName }: { siteName: string }) {
  const [schedule, setSchedule] = useState<PrayerTimesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const now = useLiveNow();

  const fetchPrayerTimes = useCallback(async () => {
    try {
      const response = await fetch("/api/prayer-times", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to fetch prayer times");
      const data: PrayerTimesResponse = await response.json();
      setSchedule(data);
      setOffline(false);
      setCachedAt(new Date().toISOString());
      localStorage.setItem(
        PRAYER_CACHE_KEY,
        JSON.stringify({ data, cachedAt: new Date().toISOString() }),
      );
      setError("");
    } catch {
      const cached = localStorage.getItem(PRAYER_CACHE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as {
            data: PrayerTimesResponse;
            cachedAt: string;
          };
          setSchedule(parsed.data);
          setCachedAt(parsed.cachedAt);
          setOffline(true);
          setError("");
          return;
        } catch {
          // fall through
        }
      }

      setError(
        "Unable to load prayer times right now. Please refresh the page or visit the centre for today's schedule.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrayerTimes();
    const interval = setInterval(fetchPrayerTimes, 60_000);
    return () => clearInterval(interval);
  }, [fetchPrayerTimes]);

  const displaySchedule = useMemo(() => {
    if (!schedule) return null;
    return process.env.NEXT_PUBLIC_PREVIEW_JUMUAH === "true"
      ? withJumuahTablePreview(schedule)
      : schedule;
  }, [schedule]);

  return (
    <section id="prayer-times" className="home-prayer-timetable bg-secondary/50">
      <div className="home-prayer-timetable-inner">
        <Card className="home-prayer-timetable-card mx-auto w-full max-w-5xl gap-2 border-gold/20 py-3 shadow-gold md:gap-3 md:py-4">
          <CardHeader className="home-prayer-timetable-header px-3 pb-0 text-center md:px-5">
            <CardTitle className="font-heading text-lg leading-snug sm:text-xl md:text-2xl">
              {siteName} Prayer Timetable
            </CardTitle>
            {!loading && !error && schedule && displaySchedule ? (
              <PrayerTimesWhatsAppShare
                schedule={displaySchedule}
                siteName={siteName}
              />
            ) : null}
          </CardHeader>
          <CardContent className="home-prayer-timetable-body px-3 pt-3 md:px-5 md:pt-4">
            {loading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-gold" />
              </div>
            )}

            {error && (
              <p className="py-8 text-center text-muted-foreground">{error}</p>
            )}

            {!loading && !error && schedule && displaySchedule && (
              <>
                {offline && cachedAt ? (
                  <p className="mb-4 text-center text-sm text-muted-foreground">
                    Showing cached prayer times from{" "}
                    {new Date(cachedAt).toLocaleString()}. Connect to refresh live times.
                  </p>
                ) : null}
                {schedule.degraded && schedule.warning && (
                  <p className="mb-4 text-center text-sm text-amber-600 dark:text-amber-400">
                    {schedule.warning}
                  </p>
                )}
                <PrayerTimesClockHeader
                  englishDate={displaySchedule.englishDate}
                  hijriDate={displaySchedule.hijriDate}
                  schedule={displaySchedule}
                />
                <PrayerTimesDisplay schedule={displaySchedule} now={now} />
                <PrayerTimesCountdownFooter schedule={displaySchedule} />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveNow } from "@/hooks/useLiveNow";
import { useDisplayBrightness } from "@/hooks/useDisplayBrightness";
import { LandscapeDisplayLayout } from "@/app/display/prayer/landscape";
import { PortraitDisplayLayout } from "@/app/display/prayer/portrait";
import { BackgroundPattern } from "@/components/display/background-pattern";
import { DisplayFullscreenControls } from "@/components/display/display-fullscreen-controls";
import { DisplaySalahModeOverlay } from "@/components/display/display-salah-mode-overlay";
import { DisplayPinGate } from "@/components/display/display-pin-gate";
import type { DisplayTodayResponse } from "@/components/display/display-layout-props";
import type { CachedAyah } from "@/lib/display-cache";
import type { WeatherPayload } from "@/lib/display-types";
import {
  FALLBACK_DISPLAY_SETTINGS,
  type SerializedDisplaySettings,
} from "@/lib/display-settings-types";
import type { SerializedEvent } from "@/lib/events";
import { rotationClient, type RotationMessage } from "@/lib/rotation-client";
import { rotationMessagesKey } from "@/lib/display-bottom-slides";
import { resolveDisplayOrientation } from "@/lib/display-orientation";
import { useOrientation } from "@/hooks/useOrientation";
import { isAfterIsha } from "@/lib/seasonal-client";
import type { SeasonalFlags } from "@/lib/seasonal-types";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";
import {
  dublinDateKey,
  markDisplayPayloadSaved,
  promoteDisplayPayloadToToday,
  readCachedDisplaySettings,
  readCachedDisplayToday,
  writeCachedDisplaySettings,
  writeCachedDisplayToday,
} from "@/lib/display-today-cache";

interface DisplayRouterProps {
  initialToday: DisplayTodayResponse | null;
  initialRotationMessages: RotationMessage[];
  initialEvents: SerializedEvent[];
  initialAyat: CachedAyah[];
  initialWeather: WeatherPayload;
  initialSettings: SerializedDisplaySettings | null;
}

function rotationQueueKey(messages: RotationMessage[]) {
  return rotationMessagesKey(messages);
}

const EMPTY_SEASONAL: SeasonalFlags = {
  isRamadan: false,
  isEid: false,
  isJumuah: false,
};

export function DisplayRouter({
  initialToday,
  initialRotationMessages,
  initialEvents,
  initialAyat,
  initialWeather,
  initialSettings,
}: DisplayRouterProps) {
  const detectedOrientation = useOrientation();
  const [schedule, setSchedule] = useState<PrayerTimesResponse | null>(
    initialToday?.schedule ?? null,
  );
  const [seasonal, setSeasonal] = useState<SeasonalFlags>(
    initialToday?.seasonal ?? EMPTY_SEASONAL,
  );
  const [tomorrowSchedule, setTomorrowSchedule] =
    useState<PrayerTimesResponse | null>(initialToday?.tomorrowSchedule ?? null);
  const [rotationMessages, setRotationMessages] = useState(
    initialRotationMessages,
  );
  const [events, setEvents] = useState(initialEvents);
  const [ayat, setAyat] = useState(initialAyat);
  const [weather, setWeather] = useState(initialWeather);
  const [settings, setSettings] = useState<SerializedDisplaySettings>(
    initialSettings ?? FALLBACK_DISPLAY_SETTINGS,
  );
  const lastRolloverAttempt = useRef<string | null>(null);
  const now = useLiveNow();

  const applyTodayPayload = useCallback((payload: DisplayTodayResponse) => {
    setSchedule(payload.schedule);
    setSeasonal(payload.seasonal);
    setWeather(payload.weather);
    setTomorrowSchedule(payload.tomorrowSchedule ?? null);
  }, []);

  const persistTodayPayload = useCallback((payload: DisplayTodayResponse) => {
    writeCachedDisplayToday(payload);
    applyTodayPayload(payload);
  }, [applyTodayPayload]);

  useEffect(() => {
    if (initialToday) {
      writeCachedDisplayToday(initialToday);
    }
    if (initialSettings) {
      writeCachedDisplaySettings(initialSettings);
    }

    if (!initialToday) {
      const cached = readCachedDisplayToday();
      if (cached) {
        const todayKey = dublinDateKey();
        const promoted = promoteDisplayPayloadToToday(cached, todayKey);
        applyTodayPayload(promoted ?? markDisplayPayloadSaved(cached));
      }
    }

    if (!initialSettings) {
      const cachedSettings = readCachedDisplaySettings();
      if (cachedSettings) {
        setSettings(cachedSettings);
      }
    }
  }, [applyTodayPayload, initialSettings, initialToday]);

  const orientation = resolveDisplayOrientation(
    settings.orientationOverride,
    detectedOrientation
  );

  const refreshData = useCallback(async () => {
    try {
      const [todayRes, eventsRes, ayatRes] = await Promise.all([
        fetch("/api/display/today", { cache: "no-store" }),
        fetch("/api/display/events", { cache: "no-store" }),
        fetch("/api/display/ayat", { cache: "no-store" }),
      ]);

      if (todayRes.ok) {
        const data: DisplayTodayResponse = await todayRes.json();
        persistTodayPayload(data);
      } else {
        const cached = readCachedDisplayToday();
        if (cached) {
          const promoted = promoteDisplayPayloadToToday(
            cached,
            dublinDateKey(),
          );
          applyTodayPayload(promoted ?? markDisplayPayloadSaved(cached));
        } else {
          setSchedule((current) =>
            current
              ? {
                  ...current,
                  degraded: true,
                  warning:
                    current.warning ??
                    "Using saved times. Live IFI timetable is temporarily unavailable.",
                }
              : current,
          );
        }
      }

      if (eventsRes.ok) setEvents(await eventsRes.json());
      if (ayatRes.ok) setAyat(await ayatRes.json());
    } catch {
      const cached = readCachedDisplayToday();
      if (cached) {
        const promoted = promoteDisplayPayloadToToday(cached, dublinDateKey());
        applyTodayPayload(promoted ?? markDisplayPayloadSaved(cached));
      }
    }
  }, [applyTodayPayload, persistTodayPayload]);

  useEffect(() => {
    const fetchRotation = async () => {
      try {
        const data = await rotationClient.fetchRotationQueue();
        setRotationMessages((current) =>
          rotationQueueKey(current) === rotationQueueKey(data) ? current : data,
        );
      } catch {
        // Keep showing last good rotation queue on TV screens
      }
    };

    void fetchRotation();
    const rotationInterval = setInterval(() => {
      void fetchRotation();
    }, 2000);

    return () => clearInterval(rotationInterval);
  }, []);

  useEffect(() => {
    const refreshSettings = async () => {
      try {
        const settingsRes = await fetch("/api/display/settings", {
          cache: "no-store",
        });
        if (settingsRes.ok) {
          const nextSettings = (await settingsRes.json()) as SerializedDisplaySettings;
          setSettings(nextSettings);
          writeCachedDisplaySettings(nextSettings);
        }
      } catch {
        // Keep last good settings on TV screens
      }
    };

    void refreshSettings();
    const settingsInterval = setInterval(refreshSettings, 5000);
    return () => clearInterval(settingsInterval);
  }, []);

  useEffect(() => {
    const dataInterval = setInterval(refreshData, 60_000);
    return () => clearInterval(dataInterval);
  }, [refreshData]);

  useEffect(() => {
    if (!now || !schedule) return;
    const todayKey = dublinDateKey(now);
    if (schedule.date === todayKey) {
      lastRolloverAttempt.current = null;
      return;
    }
    if (lastRolloverAttempt.current === todayKey) return;
    lastRolloverAttempt.current = todayKey;

    const cached = readCachedDisplayToday();
    const source = cached ?? {
      schedule,
      seasonal,
      weather,
      fetchedAt: new Date().toISOString(),
      tomorrowSchedule,
    };
    const promoted = promoteDisplayPayloadToToday(source, todayKey);
    if (promoted) {
      persistTodayPayload(promoted);
    }

    void refreshData();
  }, [
    now,
    persistTodayPayload,
    refreshData,
    schedule,
    seasonal,
    tomorrowSchedule,
    weather,
  ]);

  useEffect(() => {
    function sendHeartbeat() {
      fetch("/api/analytics/display-heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orientation }),
      }).catch(() => undefined);
    }

    sendHeartbeat();
    const heartbeatInterval = setInterval(sendHeartbeat, 5 * 60_000);
    return () => clearInterval(heartbeatInterval);
  }, [orientation]);

  useDisplayBrightness(settings.brightnessSchedule);

  useEffect(() => {
    if (!settings.autoFullscreen) return;

    document.documentElement.classList.add("display-kiosk-mode");
    return () => {
      document.documentElement.classList.remove("display-kiosk-mode");
    };
  }, [settings.autoFullscreen]);

  const themeClass = useMemo(() => {
    const base = `display-theme-${settings.theme}`;
    const night =
      settings.theme === "hybrid" &&
      now &&
      schedule &&
      isAfterIsha(schedule, now)
        ? " display-theme-night"
        : "";
    return `${base}${night}`;
  }, [settings.theme, schedule, now]);

  const layoutProps = schedule
    ? {
        schedule,
        seasonal,
        rotationMessages,
        events,
        ayat,
        weather,
        settings,
        now,
      }
    : null;

  const viewportClass =
    orientation === "portrait"
      ? "display-viewport display-viewport-portrait"
      : "display-viewport display-viewport-landscape";

  const showSavedTimesNotice = Boolean(schedule?.degraded);

  return (
    <DisplayPinGate pinCode={settings.pinCode}>
      <div className={`display-prayer-screen ${themeClass}`}>
        <BackgroundPattern />
        {showSavedTimesNotice ? (
          <p className="display-saved-times-banner">Using saved times</p>
        ) : null}
        <div className={viewportClass}>
          {layoutProps ? (
            orientation === "portrait" ? (
              <PortraitDisplayLayout {...layoutProps} />
            ) : (
              <LandscapeDisplayLayout {...layoutProps} />
            )
          ) : (
            <div className="display-offline-waiting">
              Waiting for prayer times
            </div>
          )}
        </div>
        <DisplayFullscreenControls autoFullscreen={settings.autoFullscreen} />
      </div>
      <DisplaySalahModeOverlay
        schedule={schedule}
        seasonal={seasonal}
        salahMode={settings.salahMode}
        now={now}
      />
    </DisplayPinGate>
  );
}

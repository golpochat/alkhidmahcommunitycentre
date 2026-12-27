"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  parseSalahModeSettings,
  resolveActiveSalahWindow,
  type SalahModeWindow,
} from "@/lib/display-salah-mode";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";
import type { SeasonalFlags } from "@/lib/seasonal-types";

const RESTORE_HOLD_MS = 2000;
const DISMISS_KEY = "display-salah-mode-dismissed";
const PREVIOUS_SCHEDULE_KEY = "display-salah-mode-previous";

interface DisplaySalahModeOverlayProps {
  schedule: PrayerTimesResponse | null;
  seasonal: SeasonalFlags;
  salahMode: unknown;
  now: Date | null;
}

interface PreviousSchedulePayload {
  schedule: PrayerTimesResponse;
  seasonal: SeasonalFlags;
}

function readPreviousSchedule(): PreviousSchedulePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PREVIOUS_SCHEDULE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PreviousSchedulePayload;
    if (!parsed?.schedule?.date) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function DisplaySalahModeOverlay({
  schedule,
  seasonal,
  salahMode,
  now,
}: DisplaySalahModeOverlayProps) {
  const settings = useMemo(
    () => parseSalahModeSettings(salahMode),
    [salahMode],
  );
  const previousRef = useRef<PreviousSchedulePayload | null>(null);
  const lastRef = useRef<PreviousSchedulePayload | null>(null);
  const holdTimer = useRef<number | null>(null);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [activeWindow, setActiveWindow] = useState<SalahModeWindow | null>(null);

  useEffect(() => {
    previousRef.current = readPreviousSchedule();
    setDismissedKey(sessionStorage.getItem(DISMISS_KEY));
  }, []);

  useEffect(() => {
    if (!schedule) return;

    const current = { schedule, seasonal };
    if (
      lastRef.current &&
      lastRef.current.schedule.date !== schedule.date
    ) {
      previousRef.current = lastRef.current;
      sessionStorage.setItem(
        PREVIOUS_SCHEDULE_KEY,
        JSON.stringify(lastRef.current),
      );
    }
    lastRef.current = current;
  }, [schedule, seasonal]);

  useEffect(() => {
    if (!now) {
      setActiveWindow(null);
      return;
    }

    if (!previousRef.current) {
      previousRef.current = readPreviousSchedule();
    }

    const nextWindow = resolveActiveSalahWindow(
      schedule,
      seasonal,
      settings,
      now,
      previousRef.current?.schedule,
      previousRef.current?.seasonal,
    );
    setActiveWindow(nextWindow);
  }, [now, schedule, seasonal, settings]);

  const visible = Boolean(
    activeWindow && dismissedKey !== activeWindow.key && settings.enabled,
  );

  function clearHold() {
    if (holdTimer.current != null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  function startHold() {
    if (!activeWindow) return;
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      sessionStorage.setItem(DISMISS_KEY, activeWindow.key);
      setDismissedKey(activeWindow.key);
      holdTimer.current = null;
    }, RESTORE_HOLD_MS);
  }

  useEffect(() => () => clearHold(), []);

  if (!visible) return null;

  return (
    <div
      className="display-salah-mode"
      onPointerDown={startHold}
      onPointerUp={clearHold}
      onPointerCancel={clearHold}
      onPointerLeave={clearHold}
      role="presentation"
    />
  );
}

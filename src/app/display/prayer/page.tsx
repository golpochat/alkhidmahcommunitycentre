import { DisplayRouter } from "@/app/display/prayer/display-router";
import {
  getCachedWeather,
  getDisplayAyat,
  getDisplaySettingsPayload,
  getDisplayTodayPayload,
  getUpcomingDisplayEvents,
} from "@/lib/display-api";
import { getRotationQueue } from "@/lib/message-rotation";
import type { RotationMessage } from "@/lib/rotation-client";
import type { DisplayTodayResponse } from "@/components/display/display-layout-props";
import type { SerializedDisplaySettings } from "@/lib/display-settings-types";
import type { SerializedEvent } from "@/lib/events";
import type { CachedAyah } from "@/lib/display-cache";
import type { WeatherPayload } from "@/lib/display-types";

function mapInitialRotationMessages(
  messages: Awaited<ReturnType<typeof getRotationQueue>>,
): RotationMessage[] {
  return messages.map((message) => ({
    id: message.id,
    title: message.title,
    body: message.body,
    state: message.state,
    durationSeconds: message.durationSeconds,
  }));
}

export const revalidate = 60;

const EMPTY_WEATHER: WeatherPayload = {
  temperature: null,
  weatherCode: null,
  windSpeed: null,
  description: "Weather unavailable",
};

export default async function PrayerDisplayPage() {
  const [todayResult, rotationResult, eventsResult, ayatResult, weatherResult, settingsResult] =
    await Promise.allSettled([
      getDisplayTodayPayload(),
      getRotationQueue(),
      getUpcomingDisplayEvents(3),
      getDisplayAyat(),
      getCachedWeather(),
      getDisplaySettingsPayload(),
    ]);

  const today: DisplayTodayResponse | null =
    todayResult.status === "fulfilled" ? todayResult.value : null;
  const settings: SerializedDisplaySettings | null =
    settingsResult.status === "fulfilled" ? settingsResult.value : null;
  const events: SerializedEvent[] =
    eventsResult.status === "fulfilled" ? eventsResult.value : [];
  const ayat: CachedAyah[] =
    ayatResult.status === "fulfilled" ? ayatResult.value : [];
  const weather: WeatherPayload =
    weatherResult.status === "fulfilled"
      ? weatherResult.value
      : today?.weather ?? EMPTY_WEATHER;
  const rotationQueue =
    rotationResult.status === "fulfilled" ? rotationResult.value : [];

  return (
    <DisplayRouter
      initialToday={today}
      initialRotationMessages={mapInitialRotationMessages(rotationQueue)}
      initialEvents={events}
      initialAyat={ayat}
      initialWeather={weather}
      initialSettings={settings}
    />
  );
}

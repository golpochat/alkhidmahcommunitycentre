"use client";

import type { DisplayLayoutProps } from "@/components/display/display-layout-props";
import { DisplayBottomBar } from "@/components/display/display-bottom-bar";
import { DisplayFullscreenButton } from "@/components/display/display-fullscreen-button";
import { RotationContainer } from "@/components/display/rotation-container";
import { DisplayTopBar } from "@/components/display/display-top-bar";
import { PrayerTimesPanel } from "@/components/display/prayer-times-panel";
import { SeasonalModeWrapper } from "@/components/display/seasonal-mode-wrapper";
import { isAyatHadithEnabled, isWeatherEnabled } from "@/lib/display-settings-types";

export function LandscapeDisplayLayout({
  schedule,
  seasonal,
  rotationMessages,
  ayat,
  weather,
  settings,
  now,
}: DisplayLayoutProps) {
  const showWeather = isWeatherEnabled(settings.enabledPanels);

  return (
    <div className="display-landscape-root">
      <div className="display-landscape-padded">
        <DisplayTopBar
          schedule={schedule}
          now={now}
          variant="landscape"
          siteName={settings.siteName}
          logoPath={settings.logoPath}
        />

        <div className="display-landscape-main display-landscape-section">
          <SeasonalModeWrapper seasonal={seasonal} schedule={schedule} now={now}>
            <PrayerTimesPanel
              schedule={schedule}
              now={now}
              variant="landscape"
            />
          </SeasonalModeWrapper>
        </div>

        <div className="display-landscape-stage display-landscape-section">
          <RotationContainer
            messages={rotationMessages}
            ayat={ayat}
            ayatEnabled={isAyatHadithEnabled(settings.enabledPanels)}
            ayatRotationSpeed={settings.rotationSpeed}
            variant="landscape"
            fillStage
          />
        </div>
      </div>

      <DisplayBottomBar
        schedule={schedule}
        seasonal={seasonal}
        now={now}
        weather={weather}
        showWeather={showWeather}
        variant="landscape"
      />

      <DisplayFullscreenButton />
    </div>
  );
}

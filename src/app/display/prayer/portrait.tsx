"use client";

import type { DisplayLayoutProps } from "@/components/display/display-layout-props";
import { DisplayBottomBar } from "@/components/display/display-bottom-bar";
import { DisplayFullscreenButton } from "@/components/display/display-fullscreen-button";
import { DisplayTopBar } from "@/components/display/display-top-bar";
import { PrayerTimesPanel } from "@/components/display/prayer-times-panel";
import { RotationContainer } from "@/components/display/rotation-container";
import { SeasonalModeWrapper } from "@/components/display/seasonal-mode-wrapper";
import { isAyatHadithEnabled, isWeatherEnabled } from "@/lib/display-settings-types";

export function PortraitDisplayLayout({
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
    <div className="display-portrait-root">
      <div className="display-portrait-padded">
        <DisplayTopBar
          schedule={schedule}
          now={now}
          variant="portrait"
          siteName={settings.siteName}
          logoPath={settings.logoPath}
        />

        <div className="display-portrait-main display-portrait-section">
          <SeasonalModeWrapper seasonal={seasonal} schedule={schedule} now={now}>
            <PrayerTimesPanel
              schedule={schedule}
              now={now}
              variant="portrait"
            />
          </SeasonalModeWrapper>
        </div>

        <div className="display-portrait-stage display-portrait-section">
          <RotationContainer
            messages={rotationMessages}
            ayat={ayat}
            ayatEnabled={isAyatHadithEnabled(settings.enabledPanels)}
            ayatRotationSpeed={settings.rotationSpeed}
            variant="portrait"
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
        variant="portrait"
      />

      <DisplayFullscreenButton />
    </div>
  );
}

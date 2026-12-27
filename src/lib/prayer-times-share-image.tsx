import "server-only";

import satori from "satori";
import { loadFlyerFonts } from "@/lib/flyers/fonts";
import {
  buildPrayerTimesShareRows,
  type PrayerTimesShareRow,
} from "@/lib/prayer-times-share";
import type { PrayerTimesResponse } from "@/lib/prayer-times";

const SHARE_IMAGE_WIDTH = 1080;
const GOLD = "#D4AF37";
const GOLD_SOFT = "rgba(212,175,55,0.14)";
const BACKGROUND = "#090909";
const CARD = "#121212";
const MUTED = "#BDBDBD";
const WHITE = "#F7F7F7";
const ROW = "#1A1A1A";

function shareImageHeight(rowCount: number, hasNotice: boolean) {
  return 292 + rowCount * 92 + (hasNotice ? 48 : 0) + 140;
}

function ShareRow({
  row,
  index,
}: {
  row: PrayerTimesShareRow;
  index: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          marginBottom: 10,
          padding: "18px 28px",
          borderRadius: 16,
          backgroundColor: index % 2 === 0 ? GOLD_SOFT : ROW,
          color: row.muted ? MUTED : WHITE,
        }}
      >
        <div style={{ display: "flex", flex: 1.25, fontSize: 36, fontWeight: 600 }}>
          {row.name}
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            justifyContent: "flex-end",
            fontSize: 38,
            fontWeight: 700,
          }}
        >
          {row.adhan}
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            justifyContent: "flex-end",
            fontSize: 38,
            fontWeight: 700,
            color: row.muted ? MUTED : GOLD,
          }}
        >
          {row.iqama}
        </div>
      </div>
      {row.notice ? (
        <div
          style={{
            display: "flex",
            marginBottom: 10,
            padding: "0 28px",
            color: GOLD,
            fontSize: 24,
          }}
        >
          {row.notice}
        </div>
      ) : null}
    </div>
  );
}

export async function renderPrayerTimesShareImage({
  schedule,
  siteName,
  siteUrl,
}: {
  schedule: PrayerTimesResponse;
  siteName: string;
  siteUrl: string;
}) {
  const rows = buildPrayerTimesShareRows(schedule);
  const hasNotice = rows.some((row) => Boolean(row.notice));
  const height = shareImageHeight(rows.length, hasNotice);
  const fonts = await loadFlyerFonts();
  const website = siteUrl.replace(/^https?:\/\//, "");
  const dateLine = [schedule.englishDate, schedule.hijriDate]
    .filter(Boolean)
    .join("  ·  ");

  const svg = await satori(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: BACKGROUND,
        padding: 28,
        fontFamily: "Poppins",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          border: `2px solid ${GOLD}`,
          borderRadius: 28,
          backgroundColor: CARD,
          padding: "36px 32px 36px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginBottom: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              color: GOLD,
              fontSize: 30,
              fontWeight: 600,
              letterSpacing: 0.5,
              textAlign: "center",
            }}
          >
            {siteName}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 8,
              color: WHITE,
              fontSize: 52,
              fontWeight: 700,
            }}
          >
            Prayer Timetable
          </div>
          {dateLine ? (
            <div
              style={{
                display: "flex",
                marginTop: 10,
                color: MUTED,
                fontSize: 26,
              }}
            >
              {dateLine}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            marginBottom: 12,
            padding: "0 28px",
            color: GOLD,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: 1.4,
          }}
        >
          <div style={{ display: "flex", flex: 1.25 }}>PRAYER</div>
          <div style={{ display: "flex", flex: 1, justifyContent: "flex-end" }}>
            ADHAN
          </div>
          <div style={{ display: "flex", flex: 1, justifyContent: "flex-end" }}>
            IQAMA
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
          {rows.map((row, index) => (
            <ShareRow key={`${row.name}-${index}`} row={row} index={index} />
          ))}
        </div>

        <div
          style={{
            display: "flex",
            marginTop: "auto",
            justifyContent: "center",
            paddingTop: 22,
            paddingBottom: 6,
            color: GOLD,
            fontSize: 28,
            fontWeight: 600,
          }}
        >
          {website}
        </div>
      </div>
    </div>,
    {
      width: SHARE_IMAGE_WIDTH,
      height,
      fonts,
    },
  );

  const sharp = (await import("sharp")).default;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

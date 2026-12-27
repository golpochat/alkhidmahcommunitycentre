import "server-only";

import satori from "satori";
import { loadFlyerFonts, loadFlyerLogoDataUrl } from "@/lib/flyers/fonts";
import {
  buildPrayerTimesShareRows,
  type PrayerTimesShareRow,
} from "@/lib/prayer-times-share";
import type { PrayerTimesResponse } from "@/lib/prayer-times";

const SHARE_IMAGE_WIDTH = 1080;
const GOLD = "#D4AF37";
const BACKGROUND = "#0B0B0B";
const CARD = "#141414";
const MUTED = "#C8C8C8";
const WHITE = "#F5F5F5";

function shareImageHeight(rowCount: number, hasNotice: boolean) {
  return 470 + rowCount * 82 + (hasNotice ? 56 : 0) + 160;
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
          padding: "18px 28px",
          backgroundColor: index % 2 === 0 ? "rgba(212,175,55,0.08)" : "transparent",
          color: row.muted ? MUTED : WHITE,
        }}
      >
        <div style={{ display: "flex", flex: 1.3, fontSize: 30, fontWeight: 600 }}>
          {row.name}
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            justifyContent: "flex-end",
            fontSize: 30,
            fontWeight: 600,
          }}
        >
          {row.adhan}
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            justifyContent: "flex-end",
            fontSize: 30,
            fontWeight: 600,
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
            padding: "0 28px 16px",
            color: GOLD,
            fontSize: 22,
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
  const [fonts, logoDataUrl] = await Promise.all([
    loadFlyerFonts(),
    loadFlyerLogoDataUrl(),
  ]);
  const website = siteUrl.replace(/^https?:\/\//, "");

  const svg = await satori(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: BACKGROUND,
        padding: 36,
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
          padding: "40px 36px 40px",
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
          {logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoDataUrl} width={168} height={112} alt="" />
          ) : null}
          <div
            style={{
              display: "flex",
              marginTop: 16,
              color: GOLD,
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: 1,
              textAlign: "center",
            }}
          >
            {siteName}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 10,
              color: WHITE,
              fontSize: 42,
              fontWeight: 700,
            }}
          >
            Prayer Timetable
          </div>
          {schedule.englishDate ? (
            <div
              style={{
                display: "flex",
                marginTop: 10,
                color: MUTED,
                fontSize: 26,
              }}
            >
              {schedule.englishDate}
            </div>
          ) : null}
          {schedule.hijriDate ? (
            <div
              style={{
                display: "flex",
                marginTop: 4,
                color: GOLD,
                fontSize: 24,
              }}
            >
              {schedule.hijriDate}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            padding: "12px 28px 16px",
            color: GOLD,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: 1,
          }}
        >
          <div style={{ display: "flex", flex: 1.3 }}>PRAYER</div>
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
            paddingTop: 36,
            paddingBottom: 8,
            color: GOLD,
            fontSize: 26,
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

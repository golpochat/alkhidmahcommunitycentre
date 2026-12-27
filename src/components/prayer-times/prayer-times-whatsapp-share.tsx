"use client";

import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/layout/social-icons";
import {
  buildPrayerTimesShareText,
  buildWhatsAppShareUrl,
} from "@/lib/prayer-times-share";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";

interface PrayerTimesWhatsAppShareProps {
  schedule: PrayerTimesResponse;
  siteName: string;
}

const FALLBACK_PAGE_URL = "https://alkhidmah.ie/#prayer-times";

export function PrayerTimesWhatsAppShare({
  schedule,
  siteName,
}: PrayerTimesWhatsAppShareProps) {
  const [pageUrl, setPageUrl] = useState(FALLBACK_PAGE_URL);

  useEffect(() => {
    setPageUrl(`${window.location.origin}/#prayer-times`);
  }, []);

  const href = buildWhatsAppShareUrl(
    buildPrayerTimesShareText(schedule, siteName, pageUrl),
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="prayer-times-whatsapp-share"
    >
      <WhatsAppIcon className="h-5 w-5" />
      Share on WhatsApp
    </a>
  );
}

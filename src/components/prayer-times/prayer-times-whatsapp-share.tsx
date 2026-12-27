"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/layout/social-icons";
import {
  buildPrayerTimesShareCaption,
  buildPrayerTimesShareFilename,
  buildWhatsAppShareUrl,
} from "@/lib/prayer-times-share";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";

interface PrayerTimesWhatsAppShareProps {
  schedule: PrayerTimesResponse;
  siteName: string;
}

const FALLBACK_PAGE_URL = "https://alkhidmah.ie/#prayer-times";

function downloadImage(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export function PrayerTimesWhatsAppShare({
  schedule,
  siteName,
}: PrayerTimesWhatsAppShareProps) {
  const [pageUrl, setPageUrl] = useState(FALLBACK_PAGE_URL);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    setPageUrl(`${window.location.origin}/#prayer-times`);
  }, []);

  async function handleShare() {
    if (sharing) return;
    setSharing(true);

    const caption = buildPrayerTimesShareCaption(siteName, pageUrl);
    const filename = buildPrayerTimesShareFilename(schedule.date);

    try {
      const response = await fetch(
        `/api/prayer-times/share-image?date=${encodeURIComponent(schedule.date)}`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("Could not create the timetable image");
      }

      const blob = await response.blob();
      const file = new File([blob], filename, { type: "image/png" });
      const shareData: ShareData = {
        files: [file],
        title: `${siteName} prayer times`,
        text: caption,
      };

      if (navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
        return;
      }

      downloadImage(blob, filename);

      try {
        await navigator.clipboard.writeText(caption);
      } catch {
        // Clipboard access is optional after the image download.
      }

      window.open(buildWhatsAppShareUrl(caption), "_blank", "noopener,noreferrer");
      toast.success("Timetable image downloaded. Attach it in WhatsApp with the link.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      toast.error(
        error instanceof Error
          ? error.message
          : "Could not share the prayer timetable",
      );
    } finally {
      setSharing(false);
    }
  }

  return (
    <button
      type="button"
      className="prayer-times-whatsapp-share"
      onClick={handleShare}
      disabled={sharing}
    >
      {sharing ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <WhatsAppIcon className="h-5 w-5" />
      )}
      {sharing ? "Preparing image…" : "Share on WhatsApp"}
    </button>
  );
}

import "server-only";

import { DateTime } from "luxon";
import { db } from "@/lib/db";
import { maintainDisplaySections } from "@/lib/display-section-sync";
import { ensureDisplaySettings } from "@/lib/display-settings";
import {
  isNormalMessagesEnabled,
  isPriorityMessagesEnabled,
} from "@/lib/display-settings-types";
import { buildEidDisplayMessage } from "@/lib/eid-display-message";
import {
  getMosquePrayerConfig,
  getPublishedMosqueEid,
} from "@/lib/mosque-prayer-config";
import {
  isMessageRotationEligible,
  serializeMessage,
} from "@/lib/messages";
import type { SerializedMessage } from "@/lib/message-types";
import { getPrayerTimesForDisplay } from "@/lib/prayer-times";
import { DISPLAY_TIMEZONE } from "@/lib/prayer-times-pure";

const MAGHRIB_MEMO_TTL_MS = 60_000;

let maghribMemo: {
  dateKey: string;
  time: string | null;
  fetchedAt: number;
} | null = null;

async function getMaghribTimeForDate(dateKey: string) {
  const fetchedAt = Date.now();
  if (
    maghribMemo &&
    maghribMemo.dateKey === dateKey &&
    fetchedAt - maghribMemo.fetchedAt < MAGHRIB_MEMO_TTL_MS
  ) {
    return maghribMemo.time;
  }

  try {
    const schedule = await getPrayerTimesForDisplay(dateKey);
    const time =
      schedule.prayers.maghrib.adhan ?? schedule.prayers.maghrib.iqama;
    maghribMemo = { dateKey, time, fetchedAt };
    return time;
  } catch {
    return maghribMemo?.dateKey === dateKey ? maghribMemo.time : null;
  }
}

async function getActiveEidDisplayMessage(
  now: Date,
  durationSeconds: number,
): Promise<SerializedMessage | null> {
  const config = await getMosquePrayerConfig();
  const published = getPublishedMosqueEid(config);
  if (!published?.type || !published.date) return null;

  const eidDate = published.date;
  const previousDay = DateTime.fromISO(eidDate, { zone: DISPLAY_TIMEZONE })
    .minus({ days: 1 })
    .toISODate();
  const todayKey = DateTime.fromJSDate(now, { zone: DISPLAY_TIMEZONE }).toISODate();
  if (!previousDay || !todayKey) return null;
  if (todayKey !== previousDay && todayKey !== eidDate) return null;

  const maghribTime = await getMaghribTimeForDate(previousDay);

  return buildEidDisplayMessage({
    eidType: published.type,
    eidDate,
    prayers: published.prayers,
    maghribTime,
    durationSeconds,
    now,
  });
}

export async function getRotationQueue(now = new Date()): Promise<SerializedMessage[]> {
  await maintainDisplaySections(now);

  const settings = await ensureDisplaySettings();
  const prioritySectionEnabled = isPriorityMessagesEnabled(
    settings.enabledPanels,
  );
  const normalSectionEnabled = isNormalMessagesEnabled(settings.enabledPanels);

  const messages = await db.message.findMany({
    orderBy: [
      { priorityOrder: "asc" },
      { normalOrder: "asc" },
      { createdAt: "asc" },
    ],
  });

  const eidMessage = await getActiveEidDisplayMessage(
    now,
    settings.rotationSpeed,
  );

  if (prioritySectionEnabled) {
    const priorityMessages = messages
      .filter(
        (message) =>
          message.state === "PRIORITY" &&
          isMessageRotationEligible(message, now),
      )
      .map(serializeMessage);

    if (eidMessage || priorityMessages.length > 0) {
      return eidMessage ? [eidMessage, ...priorityMessages] : priorityMessages;
    }
  } else if (eidMessage) {
    return [eidMessage];
  }

  if (!normalSectionEnabled) {
    return [];
  }

  return messages
    .filter(
      (message) =>
        message.state === "NON_PRIORITY" &&
        isMessageRotationEligible(message, now),
    )
    .map(serializeMessage);
}

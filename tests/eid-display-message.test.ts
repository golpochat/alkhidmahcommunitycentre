import { describe, expect, it } from "vitest";
import {
  buildEidDisplayMessage,
  isEidDisplayMessageActive,
  parseEidDisplayMessageBody,
} from "@/lib/eid-display-message";

describe("Eid TV priority message window", () => {
  const eidDate = "2026-12-26";
  const maghribTime = "16:11";
  const lastPrayerTime = "10:00";

  it("stays hidden before Maghrib on the day before Eid", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime,
        lastPrayerTime,
        now: new Date("2026-12-25T16:10:00.000Z"),
      }),
    ).toBe(false);
  });

  it("starts at Maghrib on the day before Eid", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime,
        lastPrayerTime,
        now: new Date("2026-12-25T16:11:00.000Z"),
      }),
    ).toBe(true);
  });

  it("stays active on Eid morning before the last prayer", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime,
        lastPrayerTime,
        now: new Date("2026-12-26T09:30:00.000Z"),
      }),
    ).toBe(true);
  });

  it("stays active at the last Eid prayer time", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime,
        lastPrayerTime,
        now: new Date("2026-12-26T10:00:00.000Z"),
      }),
    ).toBe(true);
  });

  it("expires after the last Eid prayer", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime,
        lastPrayerTime,
        now: new Date("2026-12-26T10:00:01.000Z"),
      }),
    ).toBe(false);
  });

  it("stays active on Eid day even if Maghrib is unavailable", () => {
    expect(
      isEidDisplayMessageActive({
        eidDate,
        maghribTime: null,
        lastPrayerTime,
        now: new Date("2026-12-26T08:00:00.000Z"),
      }),
    ).toBe(true);
  });

  it("omits the prayer number when there is only one Eid prayer", () => {
    const message = buildEidDisplayMessage({
      eidType: "ADHA",
      eidDate,
      prayers: [{ index: 1, time: "07:00" }],
      maghribTime,
      durationSeconds: 15,
      now: new Date("2026-12-25T17:00:00.000Z"),
    });

    expect(message?.body).toContain("Eid prayer — 7:00 AM");
    expect(message?.body).not.toContain("Eid prayer 1");
  });

  it("builds a priority message with the Eid prayer times", () => {
    const message = buildEidDisplayMessage({
      eidType: "ADHA",
      eidDate,
      prayers: [
        { index: 1, time: "07:00" },
        { index: 2, time: "10:00" },
      ],
      maghribTime,
      durationSeconds: 15,
      now: new Date("2026-12-25T17:00:00.000Z"),
    });

    expect(message?.state).toBe("PRIORITY");
    expect(message?.title).toBe("Eid-ul-Adha");
    expect(message?.body).toContain("Eid prayer 1 — 7:00 AM");
    expect(message?.body).toContain("Eid prayer 2 — 10:00 AM");
  });

  it("parses the Eid message body into a date and prayer rows", () => {
    expect(
      parseEidDisplayMessageBody(
        "Saturday, 26 December 2026\nEid prayer 1 — 7:00 AM\nEid prayer 2 — 10:00 AM",
      ),
    ).toEqual({
      dateLabel: "Saturday, 26 December 2026",
      prayers: [
        { label: "Eid prayer 1", time: "7:00 AM" },
        { label: "Eid prayer 2", time: "10:00 AM" },
      ],
    });
  });
});

import { describe, expect, it } from "vitest";
import {
  formatJamaahLabel,
  formatJumuahNoticeLine,
  formatNextPrayerCountdownLabel,
  getEidPrayerLabel,
  getJumuahOrdinalLabel,
  getJumuahPrayerLabel,
} from "@/lib/prayer-times-pure";

describe("Jumu'ah and Eid prayer labels", () => {
  it("omits the number when there is only one prayer", () => {
    expect(getJumuahPrayerLabel(1, 1)).toBe("Jumu'ah");
    expect(getJumuahOrdinalLabel(1, 1)).toBe("Jumu'ah");
    expect(formatJamaahLabel(1, 1)).toBe("Jama'ah");
    expect(getEidPrayerLabel(1, 1)).toBe("Eid prayer");
    expect(
      formatJumuahNoticeLine([{ index: 1, adhan: "13:30", iqama: "13:45" }]),
    ).toBe("Jumu'ah: 13:30");
    expect(
      formatNextPrayerCountdownLabel({
        type: "jumuah",
        name: "Jumu'ah",
        timeType: "adhan",
        time: "13:30",
      }),
    ).toBe("Jumu'ah in");
  });

  it("keeps numbering when there is more than one prayer", () => {
    expect(getJumuahPrayerLabel(2, 2)).toBe("2nd Jumu'ah");
    expect(getJumuahOrdinalLabel(1, 2)).toBe("1st Jumu'ah");
    expect(
      formatNextPrayerCountdownLabel({
        type: "jumuah",
        name: "1st Jumu'ah",
        timeType: "adhan",
        time: "13:30",
      }),
    ).toBe("1st Jumu'ah in");
    expect(formatJamaahLabel(2, 2)).toBe("2nd Jama'ah");
    expect(getEidPrayerLabel(1, 2)).toBe("Eid prayer 1");
    expect(
      formatJumuahNoticeLine([
        { index: 1, adhan: "13:00", iqama: "13:15" },
        { index: 2, adhan: "14:00", iqama: "14:15" },
      ]),
    ).toBe("1st Jumu'ah: 13:00, 2nd Jumu'ah: 14:00");
  });
});

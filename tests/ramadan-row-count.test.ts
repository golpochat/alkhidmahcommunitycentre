import { describe, expect, it } from "vitest";
import {
  resolveRamadanIshaTime,
  shouldRefreshRamadanIsha,
} from "@/lib/ramadan-format";
import {
  getRamadanDayCount,
  renumberRamadanRows,
  type RamadanRowLike,
} from "@/lib/ramadan-row-utils";

type TestRow = RamadanRowLike & { date: string };

function sampleRow(overrides: Partial<TestRow> = {}): TestRow {
  return {
    date: "2027-02-08",
    hijriDay: 1,
    hijriDate: "1 Ramadan 1448 AH",
    isOddNight: true,
    isLastTen: false,
    ...overrides,
  };
}

describe("getRamadanDayCount", () => {
  it("returns 30 when the month is configured as 30 days", () => {
    expect(getRamadanDayCount({ isThirtyDayMonth: true })).toBe(30);
  });

  it("returns 29 when the month is configured as 29 days", () => {
    expect(getRamadanDayCount({ isThirtyDayMonth: false })).toBe(29);
  });
});

describe("renumberRamadanRows", () => {
  it("renumbers hijri days sequentially from 1", () => {
    const rows = renumberRamadanRows(
      [
        sampleRow({ hijriDay: 1, date: "2027-02-08" }),
        sampleRow({ hijriDay: 1, date: "2027-02-09" }),
        sampleRow({ hijriDay: 3, date: "2027-02-10" }),
      ],
      1448,
    );

    expect(rows.map((row) => row.hijriDay)).toEqual([1, 2, 3]);
    expect(rows[2]?.hijriDate).toBe("3 Ramadan 1448 AH");
  });
});

describe("resolveRamadanIshaTime", () => {
  it("uses mosque iqama before raw adhan fallback", () => {
    expect(
      resolveRamadanIshaTime(
        { adhan: "19:50", iqama: "20:18" },
        "18:18",
        "19:50",
      ),
    ).toBe("20:18");
  });

  it("carries forward the maghrib-to-isha offset for day 30", () => {
    expect(
      resolveRamadanIshaTime(
        { adhan: "19:50", iqama: null },
        "18:20",
        "19:50",
        { maghrib: "18:18", isha: "20:18" },
      ),
    ).toBe("20:20");
  });
});

describe("shouldRefreshRamadanIsha", () => {
  it("flags day 30 when isha no longer matches the previous offset", () => {
    expect(
      shouldRefreshRamadanIsha(
        { maghrib: "18:20", isha: "19:50" },
        { maghrib: "18:18", isha: "20:18" },
      ),
    ).toBe(true);
  });
});

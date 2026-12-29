import { describe, expect, it } from "vitest";
import {
  parseRamadanNotesForPdf,
  plainTextLengthFromHtml,
} from "@/lib/ramadan-notes-html";
import { normalizeRamadanSuhoorOffsetMinutes } from "@/lib/ramadan-settings-types";

describe("parseRamadanNotesForPdf", () => {
  it("decodes non-breaking spaces instead of printing the entity", () => {
    const blocks = parseRamadanNotesForPdf(
      "<div>START &amp; END OF RAMADAN&nbsp;SUBJECT TO THE MOON.</div>",
    );

    expect(blocks[0]?.runs.map((run) => run.text).join("")).toBe(
      "START & END OF RAMADAN SUBJECT TO THE MOON.",
    );
  });

  it("fully decodes double-encoded ampersands before printing", () => {
    const blocks = parseRamadanNotesForPdf(
      "<div>START &amp;amp; END OF RAMADAN</div>",
    );

    expect(blocks[0]?.runs.map((run) => run.text).join("")).toBe(
      "START & END OF RAMADAN",
    );
  });
});

describe("plainTextLengthFromHtml", () => {
  it("counts visible characters including spaces", () => {
    expect(plainTextLengthFromHtml("<div>Fitrana €9</div>")).toBe(11);
  });
});

describe("normalizeRamadanSuhoorOffsetMinutes", () => {
  it("keeps the default when the value is missing", () => {
    expect(normalizeRamadanSuhoorOffsetMinutes(undefined)).toBe(10);
  });

  it("clamps the offset to the allowed range", () => {
    expect(normalizeRamadanSuhoorOffsetMinutes(45)).toBe(30);
    expect(normalizeRamadanSuhoorOffsetMinutes(-4)).toBe(0);
  });
});

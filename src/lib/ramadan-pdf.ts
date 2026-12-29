import "server-only";

import { format, parseISO } from "date-fns";
import { PDFDocument, rgb, type PDFPage } from "pdf-lib";
import {
  getDonationStatementBranding,
  loadStatementLogoPng,
  type DonationStatementBranding,
} from "@/lib/donation-statement-branding";
import {
  activeRamadanPaymentQrs,
  listRamadanPaymentQrs,
} from "@/lib/ramadan-payment-qr";
import { BRAND_GOLD, BRAND_GREEN, PDF_PAGE } from "@/lib/donation-pdf-layout";
import {
  formatRamadanDayAndDate,
  formatRamadanDayNumber,
  formatRamadanSeasonRange,
  formatRamadanTime,
  formatRamadanTimetableTitle,
  isRamadanEvenNightHighlight,
} from "@/lib/ramadan-format";
import { isHijriRamadanStorageYear } from "@/lib/ramadan-season-types";
import { getRamadanPdfDisplayYear } from "@/lib/ramadan-seasons";
import {
  parseRamadanNotesForPdf,
  type RamadanPdfNoteBlock,
  type RamadanPdfTextRun,
} from "@/lib/ramadan-notes-html";
import {
  RAMADAN_QR_MAX_SLOTS,
  type RamadanPaymentQRItem,
  type RamadanSettingsData,
} from "@/lib/ramadan-settings-types";
import { type RamadanDayRow } from "@/lib/ramadan-timetable";
import { generateQrPngBytes } from "@/lib/qr";
import {
  embedRamadanPdfFonts,
  type RamadanPdfFonts,
} from "@/lib/ramadan-pdf-fonts";

const PAGE_FILL = rgb(0.99, 0.98, 0.95);
const HEADER_FILL = rgb(0.06, 0.16, 0.12);
const HEADER_TEXT = rgb(1, 1, 1);
const HEADER_MUTED = rgb(0.86, 0.82, 0.7);
const TABLE_HEADER_FILL = rgb(0.08, 0.28, 0.2);
const TABLE_ALT_FILL = rgb(0.97, 0.95, 0.9);
const ROW_HIGHLIGHT_FILL = rgb(0.96, 0.91, 0.74);
const NOTES_FILL = rgb(0.98, 0.97, 0.93);
const BODY_TEXT = rgb(0.12, 0.12, 0.12);
const FRAME_INSET = 18;
const CONTENT_LEFT = 32;
const CONTENT_RIGHT = PDF_PAGE.width - CONTENT_LEFT;
const CONTENT_WIDTH = CONTENT_RIGHT - CONTENT_LEFT;
const FOOTER_HEIGHT = 18;
const NOTES_PAD = 7;
const NOTES_BODY_SIZE = 7.3;
const NOTES_LINE_HEIGHT = 9;
const TABLE_HEADER_HEIGHT = 15;
const MIN_TABLE_ROW_HEIGHT = 11.1;
const QR_SIZE_SINGLE = 50;
const QR_SIZE_DOUBLE = 40;
const QR_LABEL_SIZE = 7;
const QR_TITLE_HEIGHT = 16;
const QR_LABEL_GAP = 11;
const QR_ROW_GAP = 8;
const QR_BOX_PAD = 3;
const HEADER_HEIGHT = 70;
const TITLE_HEIGHT = 34;
const SECTION_GAP = 6;

const RAMADAN_PDF_HEADERS = [
  "Ramadan",
  "Date",
  "Suhoor",
  "Fajr",
  "Sunrise",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
] as const;
const RAMADAN_COLUMN_WEIGHTS = [8, 20, 8, 8, 8, 8, 8, 8, 8];

export class RamadanNotesOverflowError extends Error {
  constructor(message = "Ramadan notes are too long for the timetable PDF.") {
    super(message);
    this.name = "RamadanNotesOverflowError";
  }
}

type StyledWord = { word: string; bold?: boolean; italic?: boolean };
type PdfNoteLine = {
  words: StyledWord[];
  justify: boolean;
  align: RamadanPdfNoteBlock["align"];
};

function pdfText(value: string) {
  return (value || "—")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...");
}

function getColumnWidths(weights: number[]) {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => (CONTENT_WIDTH * weight) / totalWeight);
}

function buildColumnPositions(colWidths: number[]) {
  const positions: number[] = [];
  let x = CONTENT_LEFT;
  for (const width of colWidths) {
    positions.push(x);
    x += width;
  }
  return positions;
}

function fontForStyledWord(
  word: { bold?: boolean; italic?: boolean },
  fonts: RamadanPdfFonts,
) {
  if (word.bold && word.italic) return fonts.fontBoldItalic;
  if (word.bold) return fonts.fontBold;
  if (word.italic) return fonts.fontItalic;
  return fonts.font;
}

function lineWordsWidth(
  words: StyledWord[],
  fonts: RamadanPdfFonts,
  size: number,
) {
  const spaceWidth = fonts.font.widthOfTextAtSize(" ", size);
  return words.reduce((sum, word, index) => {
    const font = fontForStyledWord(word, fonts);
    return sum + font.widthOfTextAtSize(word.word, size) + (index > 0 ? spaceWidth : 0);
  }, 0);
}

function runsToWords(runs: RamadanPdfTextRun[]): StyledWord[] {
  const words: StyledWord[] = [];
  for (const run of runs) {
    for (const chunk of run.text.split(/(\s+)/)) {
      if (!chunk || /^\s+$/.test(chunk)) continue;
      words.push({
        word: pdfText(chunk),
        bold: run.bold,
        italic: run.italic,
      });
    }
  }
  return words;
}

function splitRunsOnNewlines(runs: RamadanPdfTextRun[]): RamadanPdfTextRun[][] {
  const paragraphs: RamadanPdfTextRun[][] = [[]];
  for (const run of runs) {
    const parts = run.text.split("\n");
    parts.forEach((part, index) => {
      if (part) {
        paragraphs[paragraphs.length - 1].push({
          text: part,
          bold: run.bold,
          italic: run.italic,
        });
      }
      if (index < parts.length - 1) paragraphs.push([]);
    });
  }
  return paragraphs;
}

function wrapStyledWords(
  words: StyledWord[],
  fonts: RamadanPdfFonts,
  size: number,
  maxWidth: number,
) {
  const lines: StyledWord[][] = [];
  let current: StyledWord[] = [];
  let currentWidth = 0;
  const spaceWidth = fonts.font.widthOfTextAtSize(" ", size);

  for (const word of words) {
    const font = fontForStyledWord(word, fonts);
    const wordWidth = font.widthOfTextAtSize(word.word, size);
    const nextWidth =
      current.length === 0 ? wordWidth : currentWidth + spaceWidth + wordWidth;

    if (current.length > 0 && nextWidth > maxWidth) {
      lines.push(current);
      current = [word];
      currentWidth = wordWidth;
      continue;
    }

    current.push(word);
    currentWidth = nextWidth;
  }

  if (current.length > 0) lines.push(current);
  return lines;
}

function layoutPdfNoteBlocks(
  blocks: RamadanPdfNoteBlock[],
  fonts: RamadanPdfFonts,
  size: number,
  maxWidth: number,
) {
  const lines: PdfNoteLine[] = [];

  blocks.forEach((block, blockIndex) => {
    const hasVisibleText = block.runs.some(
      (run) => run.text.replace(/\n/g, "").trim().length > 0,
    );

    if (!hasVisibleText) {
      lines.push({ words: [], justify: false, align: block.align });
      return;
    }

    const paragraphs = splitRunsOnNewlines(block.runs);
    paragraphs.forEach((paragraphRuns) => {
      if (paragraphRuns.length === 0) {
        lines.push({ words: [], justify: false, align: block.align });
        return;
      }

      const wrapped = wrapStyledWords(
        runsToWords(paragraphRuns),
        fonts,
        size,
        maxWidth,
      );
      wrapped.forEach((lineWords, lineIndex) => {
        const lineWidth = lineWordsWidth(lineWords, fonts, size);
        lines.push({
          words: lineWords,
          align: block.align,
          justify:
            block.align === "justify" &&
            lineWords.length > 1 &&
            lineIndex < wrapped.length - 1 &&
            lineWidth >= maxWidth * 0.92,
        });
      });
    });

    if (blockIndex < blocks.length - 1) {
      lines.push({ words: [], justify: false, align: "left" });
    }
  });

  return lines;
}

function drawPageChrome(page: PDFPage) {
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PDF_PAGE.width,
    height: PDF_PAGE.height,
    color: PAGE_FILL,
  });
  page.drawRectangle({
    x: FRAME_INSET,
    y: FRAME_INSET,
    width: PDF_PAGE.width - FRAME_INSET * 2,
    height: PDF_PAGE.height - FRAME_INSET * 2,
    borderColor: BRAND_GOLD,
    borderWidth: 1.6,
  });
  page.drawRectangle({
    x: FRAME_INSET + 4,
    y: FRAME_INSET + 4,
    width: PDF_PAGE.width - (FRAME_INSET + 4) * 2,
    height: PDF_PAGE.height - (FRAME_INSET + 4) * 2,
    borderColor: BRAND_GREEN,
    borderWidth: 0.6,
  });
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  y: number,
  size: number,
  font: RamadanPdfFonts["font"],
  color = BRAND_GREEN,
) {
  const safe = pdfText(text);
  const width = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, {
    x: (PDF_PAGE.width - width) / 2,
    y,
    size,
    font,
    color,
  });
}

function qrSizeForCount(qrCount: number) {
  return qrCount > 3 ? QR_SIZE_DOUBLE : QR_SIZE_SINGLE;
}

function qrRowPitch(qrSize: number) {
  return qrSize + QR_BOX_PAD * 2 + QR_LABEL_GAP + QR_ROW_GAP;
}

function qrSectionHeight(qrCount: number) {
  if (qrCount <= 0) return 0;
  const rows = qrCount > 3 ? 2 : 1;
  return QR_TITLE_HEIGHT + rows * qrRowPitch(qrSizeForCount(qrCount));
}

function notesBlockHeight(lineCount: number) {
  if (lineCount <= 0) return 0;
  return lineCount * NOTES_LINE_HEIGHT + NOTES_PAD * 2 + 2;
}

function notesCapacityLines(rowCount: number) {
  const tableHeight = TABLE_HEADER_HEIGHT + rowCount * MIN_TABLE_ROW_HEIGHT;
  const used =
    FRAME_INSET +
    8 +
    HEADER_HEIGHT +
    8 +
    TITLE_HEIGHT +
    tableHeight +
    SECTION_GAP +
    qrSectionHeight(RAMADAN_QR_MAX_SLOTS) +
    SECTION_GAP +
    FOOTER_HEIGHT +
    FRAME_INSET;
  const available = PDF_PAGE.height - used - NOTES_PAD * 2;
  return Math.max(4, Math.floor(available / NOTES_LINE_HEIGHT));
}

export async function measureRamadanNotesCapacity(input: {
  notes: string;
  qrCount: number;
  rowCount: number;
}) {
  const pdfDoc = await PDFDocument.create();
  const fonts = await embedRamadanPdfFonts(pdfDoc);
  const maxLines = notesCapacityLines(input.rowCount);
  const lines = layoutPdfNoteBlocks(
    parseRamadanNotesForPdf(input.notes),
    fonts,
    NOTES_BODY_SIZE,
    CONTENT_WIDTH - NOTES_PAD * 2,
  );
  const lineCount = lines.length;
  return {
    fits: lineCount <= maxLines,
    lineCount,
    maxLines,
    remainingLines: Math.max(0, maxLines - lineCount),
  };
}

async function drawHeader(
  pdfDoc: PDFDocument,
  page: PDFPage,
  branding: DonationStatementBranding,
  fonts: RamadanPdfFonts,
  logoPng: Uint8Array | null,
) {
  const headerTop = PDF_PAGE.height - FRAME_INSET - 8;
  const headerHeight = HEADER_HEIGHT;
  const headerBottom = headerTop - headerHeight;

  page.drawRectangle({
    x: CONTENT_LEFT,
    y: headerBottom,
    width: CONTENT_WIDTH,
    height: headerHeight,
    color: HEADER_FILL,
  });

  let textLeft = CONTENT_LEFT + 12;
  if (logoPng) {
    const logo = await pdfDoc.embedPng(logoPng);
    const logoHeight = 46;
    const logoWidth = Math.min(78, (logo.width / logo.height) * logoHeight);
    page.drawImage(logo, {
      x: CONTENT_LEFT + 10,
      y: headerBottom + (headerHeight - logoHeight) / 2,
      width: logoWidth,
      height: logoHeight,
    });
    textLeft = CONTENT_LEFT + 18 + logoWidth;
  }

  page.drawText(pdfText(branding.siteName), {
    x: textLeft,
    y: headerBottom + 48,
    size: 11.5,
    font: fonts.fontBold,
    color: BRAND_GOLD,
  });
  page.drawText(pdfText(branding.address), {
    x: textLeft,
    y: headerBottom + 34,
    size: 7.6,
    font: fonts.font,
    color: HEADER_TEXT,
  });
  page.drawText(pdfText(`Tel: ${branding.phone}`), {
    x: textLeft,
    y: headerBottom + 22,
    size: 7.6,
    font: fonts.font,
    color: HEADER_MUTED,
  });
  page.drawText(pdfText(branding.email), {
    x: textLeft,
    y: headerBottom + 10,
    size: 7.6,
    font: fonts.font,
    color: HEADER_MUTED,
  });

  const website = pdfText(branding.website.replace(/^https?:\/\//, ""));
  const websiteWidth = fonts.font.widthOfTextAtSize(website, 7.6);
  page.drawText(website, {
    x: CONTENT_RIGHT - 12 - websiteWidth,
    y: headerBottom + 48,
    size: 7.6,
    font: fonts.font,
    color: HEADER_MUTED,
  });
  const charity = branding.charityNumber
    ? pdfText(branding.charityNumber)
    : "";
  if (charity) {
    const charityWidth = fonts.font.widthOfTextAtSize(charity, 7.6);
    page.drawText(charity, {
      x: CONTENT_RIGHT - 12 - charityWidth,
      y: headerBottom + 34,
      size: 7.6,
      font: fonts.font,
      color: HEADER_MUTED,
    });
  }

  return headerBottom - 12;
}

function drawTitleBlock(
  page: PDFPage,
  y: number,
  fonts: RamadanPdfFonts,
  titleYear: number,
  hijriYear: number | null,
  startDate: string,
  endDate: string,
) {
  drawCenteredText(
    page,
    formatRamadanTimetableTitle(titleYear),
    y - 14,
    16,
    fonts.fontBold,
    BRAND_GREEN,
  );

  const season = formatRamadanSeasonRange(startDate, endDate);
  const hijri = hijriYear ? `${hijriYear} AH` : "";
  const subtitle = [season, hijri].filter(Boolean).join("  ·  ");
  if (subtitle) {
    drawCenteredText(page, subtitle, y - 30, 9, fonts.font, BRAND_GOLD);
  }

  return y - 40;
}

function drawTable(
  page: PDFPage,
  rows: RamadanDayRow[],
  topY: number,
  rowHeight: number,
  fonts: RamadanPdfFonts,
) {
  const colWidths = getColumnWidths(RAMADAN_COLUMN_WEIGHTS);
  const colX = buildColumnPositions(colWidths);
  const headerBottomY = topY - TABLE_HEADER_HEIGHT;
  const tableBottomY = headerBottomY - rows.length * rowHeight;

  page.drawRectangle({
    x: CONTENT_LEFT,
    y: headerBottomY,
    width: CONTENT_WIDTH,
    height: TABLE_HEADER_HEIGHT,
    color: TABLE_HEADER_FILL,
  });

  RAMADAN_PDF_HEADERS.forEach((header, index) => {
    const label = pdfText(header);
    const width = fonts.fontBold.widthOfTextAtSize(label, 7.4);
    page.drawText(label, {
      x: colX[index] + (colWidths[index] - width) / 2,
      y: headerBottomY + 4.4,
      size: 7.4,
      font: fonts.fontBold,
      color: BRAND_GOLD,
    });
  });

  rows.forEach((row, index) => {
    const rowTop = headerBottomY - index * rowHeight;
    const rowBottom = rowTop - rowHeight;
    const highlight = isRamadanEvenNightHighlight(row.hijriDay);
    page.drawRectangle({
      x: CONTENT_LEFT,
      y: rowBottom,
      width: CONTENT_WIDTH,
      height: rowHeight,
      color: highlight
        ? ROW_HIGHLIGHT_FILL
        : index % 2 === 1
          ? TABLE_ALT_FILL
          : PAGE_FILL,
    });

    const values = [
      formatRamadanDayNumber(row.hijriDay, row.hijriDate),
      formatRamadanDayAndDate(row.dayName, row.date),
      formatRamadanTime(row.suhoorEnd),
      formatRamadanTime(row.fajr),
      formatRamadanTime(row.sunrise),
      formatRamadanTime(row.dhuhr),
      formatRamadanTime(row.asr),
      formatRamadanTime(row.maghrib),
      formatRamadanTime(row.isha),
    ];
    const font = row.isFriday ? fonts.fontBold : fonts.font;
    const size = 7.3;
    const textY = rowBottom + (rowHeight - size) / 2 + 0.6;

    values.forEach((value, columnIndex) => {
      const label = pdfText(value);
      const width = font.widthOfTextAtSize(label, size);
      page.drawText(label, {
        x: colX[columnIndex] + (colWidths[columnIndex] - width) / 2,
        y: textY,
        size,
        font,
        color: BODY_TEXT,
      });
    });
  });

  page.drawRectangle({
    x: CONTENT_LEFT,
    y: tableBottomY,
    width: CONTENT_WIDTH,
    height: topY - tableBottomY,
    borderColor: BRAND_GOLD,
    borderWidth: 0.7,
  });

  let x = CONTENT_LEFT;
  for (let index = 0; index < colWidths.length - 1; index += 1) {
    x += colWidths[index];
    page.drawLine({
      start: { x, y: tableBottomY },
      end: { x, y: topY },
      thickness: 0.4,
      color: BRAND_GOLD,
    });
  }

  page.drawLine({
    start: { x: CONTENT_LEFT, y: headerBottomY },
    end: { x: CONTENT_RIGHT, y: headerBottomY },
    thickness: 0.6,
    color: BRAND_GOLD,
  });

  return tableBottomY;
}

function drawPdfNoteLine(
  page: PDFPage,
  line: PdfNoteLine,
  y: number,
  fonts: RamadanPdfFonts,
  left: number,
  width: number,
) {
  if (line.words.length === 0) return;

  const spaceWidth = fonts.font.widthOfTextAtSize(" ", NOTES_BODY_SIZE);
  const wordsWidth = lineWordsWidth(line.words, fonts, NOTES_BODY_SIZE);

  if (line.justify) {
    const gaps = line.words.length - 1;
    const gap = gaps > 0 ? (width - wordsWidth) / gaps : 0;
    let x = left;
    line.words.forEach((word, index) => {
      const font = fontForStyledWord(word, fonts);
      page.drawText(word.word, {
        x,
        y,
        size: NOTES_BODY_SIZE,
        font,
        color: BODY_TEXT,
      });
      x +=
        font.widthOfTextAtSize(word.word, NOTES_BODY_SIZE) +
        (index < line.words.length - 1 ? Math.max(gap, spaceWidth) : 0);
    });
    return;
  }

  let x = left;
  if (line.align === "center") x = left + (width - wordsWidth) / 2;
  if (line.align === "right") x = left + width - wordsWidth;

  for (const word of line.words) {
    const font = fontForStyledWord(word, fonts);
    page.drawText(word.word, {
      x,
      y,
      size: NOTES_BODY_SIZE,
      font,
      color: BODY_TEXT,
    });
    x += font.widthOfTextAtSize(word.word, NOTES_BODY_SIZE) + spaceWidth;
  }
}

function drawNotes(
  page: PDFPage,
  topY: number,
  bottomY: number,
  notes: string,
  fonts: RamadanPdfFonts,
  maxLines: number,
) {
  if (!notes.trim()) return topY;

  const boxHeight = topY - bottomY;
  page.drawRectangle({
    x: CONTENT_LEFT,
    y: bottomY,
    width: CONTENT_WIDTH,
    height: boxHeight,
    color: NOTES_FILL,
    borderColor: BRAND_GOLD,
    borderWidth: 0.6,
  });

  const lines = layoutPdfNoteBlocks(
    parseRamadanNotesForPdf(notes),
    fonts,
    NOTES_BODY_SIZE,
    CONTENT_WIDTH - NOTES_PAD * 2,
  );
  if (lines.length > maxLines) {
    throw new RamadanNotesOverflowError();
  }

  let y = topY - NOTES_PAD - NOTES_BODY_SIZE;
  for (const line of lines) {
    drawPdfNoteLine(
      page,
      line,
      y,
      fonts,
      CONTENT_LEFT + NOTES_PAD,
      CONTENT_WIDTH - NOTES_PAD * 2,
    );
    y -= NOTES_LINE_HEIGHT;
  }

  return bottomY;
}

async function embedPaymentQrImage(
  pdfDoc: PDFDocument,
  item: RamadanPaymentQRItem,
) {
  if (item.qrImage?.startsWith("data:image/png;base64,")) {
    const base64 = item.qrImage.split(",")[1];
    return pdfDoc.embedPng(Buffer.from(base64, "base64"));
  }
  const qrBytes = await generateQrPngBytes(item.url, 320);
  return pdfDoc.embedPng(qrBytes);
}

async function drawQrSection(
  pdfDoc: PDFDocument,
  page: PDFPage,
  items: RamadanPaymentQRItem[],
  topY: number,
  fonts: RamadanPdfFonts,
) {
  if (items.length === 0) return topY;

  const qrItems = items.slice(0, RAMADAN_QR_MAX_SLOTS);
  const columns = Math.min(3, Math.max(qrItems.length, 1));
  const qrSize = qrSizeForCount(qrItems.length);
  const columnWidth = CONTENT_WIDTH / columns;

  drawCenteredText(
    page,
    "Donate by QR Code",
    topY - 12,
    9,
    fonts.fontBold,
    BRAND_GREEN,
  );

  for (let index = 0; index < qrItems.length; index += 1) {
    const item = qrItems[index];
    const column = index % columns;
    const row = Math.floor(index / columns);
    const centerX = CONTENT_LEFT + columnWidth * column + columnWidth / 2;
    const boxTop = topY - QR_TITLE_HEIGHT - row * qrRowPitch(qrSize);
    const qrImage = await embedPaymentQrImage(pdfDoc, item);

    page.drawRectangle({
      x: centerX - qrSize / 2 - QR_BOX_PAD,
      y: boxTop - qrSize - QR_BOX_PAD * 2,
      width: qrSize + QR_BOX_PAD * 2,
      height: qrSize + QR_BOX_PAD * 2,
      borderColor: BRAND_GOLD,
      borderWidth: 0.8,
      color: rgb(1, 1, 1),
    });
    page.drawImage(qrImage, {
      x: centerX - qrSize / 2,
      y: boxTop - qrSize - QR_BOX_PAD,
      width: qrSize,
      height: qrSize,
    });

    const label = pdfText(item.category);
    const labelWidth = fonts.fontBold.widthOfTextAtSize(label, QR_LABEL_SIZE);
    page.drawText(label, {
      x: centerX - labelWidth / 2,
      y: boxTop - qrSize - QR_BOX_PAD * 2 - QR_LABEL_GAP + 2,
      size: QR_LABEL_SIZE,
      font: fonts.fontBold,
      color: BRAND_GREEN,
    });
  }

  return topY - qrSectionHeight(qrItems.length);
}

export async function renderRamadanTimetablePdf(input: {
  year: number;
  hijriYear?: number | null;
  startDate: string;
  endDate: string;
  rows: RamadanDayRow[];
  settings: RamadanSettingsData;
  paymentQrs?: RamadanPaymentQRItem[];
}) {
  const branding = await getDonationStatementBranding();
  const logoPng = await loadStatementLogoPng(branding.logoPath);
  const rows = input.rows;
  const paymentItems =
    input.paymentQrs ??
    activeRamadanPaymentQrs(
      await listRamadanPaymentQrs(input.year, input.settings.qrSlotCount),
      input.settings.qrSlotCount,
    );
  const notes = input.settings.notesMessage.trim();
  const capacity = await measureRamadanNotesCapacity({
    notes,
    qrCount: paymentItems.length,
    rowCount: rows.length,
  });
  if (notes && !capacity.fits) {
    throw new RamadanNotesOverflowError(
      `Ramadan notes need ${capacity.lineCount} lines, but the PDF can show ${capacity.maxLines}. Shorten the message and try again.`,
    );
  }

  const pdfDoc = await PDFDocument.create();
  const fonts = await embedRamadanPdfFonts(pdfDoc);
  const titleGregorianYear = isHijriRamadanStorageYear(input.year)
    ? getRamadanPdfDisplayYear(input.year, {
        startDate: input.startDate,
        endDate: input.endDate,
      })
    : input.year;
  const hijriYear =
    input.hijriYear ??
    (isHijriRamadanStorageYear(input.year) ? input.year : null);

  const page = pdfDoc.addPage([PDF_PAGE.width, PDF_PAGE.height]);
  drawPageChrome(page);

  let y = await drawHeader(pdfDoc, page, branding, fonts, logoPng);
  y = drawTitleBlock(
    page,
    y,
    fonts,
    titleGregorianYear,
    hijriYear,
    input.startDate,
    input.endDate,
  );

  const qrHeight = qrSectionHeight(paymentItems.length);
  const notesHeight = notes ? notesBlockHeight(capacity.lineCount) : 0;
  const footerTop = FRAME_INSET + FOOTER_HEIGHT;
  const qrBottom = footerTop + SECTION_GAP;
  const qrTop = qrBottom + qrHeight;
  const notesBottom = qrTop + (notes || paymentItems.length ? SECTION_GAP : 0);
  const notesTop = notesBottom + notesHeight;
  const tableBottomTarget = notesTop + SECTION_GAP;
  const availableTableHeight = y - tableBottomTarget;
  const rowHeight =
    (availableTableHeight - TABLE_HEADER_HEIGHT) / Math.max(rows.length, 1);

  if (rowHeight < MIN_TABLE_ROW_HEIGHT) {
    throw new RamadanNotesOverflowError(
      "Ramadan notes leave too little room for the prayer table. Shorten the message and try again.",
    );
  }

  drawTable(page, rows, y, rowHeight, fonts);

  if (notes) {
    drawNotes(page, notesTop, notesBottom, notes, fonts, capacity.maxLines);
  }

  await drawQrSection(pdfDoc, page, paymentItems, qrTop, fonts);

  const footer = [
    branding.charityNumber,
    branding.website.replace(/^https?:\/\//, ""),
    format(parseISO(input.startDate), "yyyy"),
  ]
    .filter(Boolean)
    .join("  ·  ");
  drawCenteredText(
    page,
    footer,
    FRAME_INSET + 8,
    7,
    fonts.font,
    BRAND_GREEN,
  );

  return pdfDoc.save();
}

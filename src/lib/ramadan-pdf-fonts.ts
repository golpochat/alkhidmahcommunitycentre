import "server-only";

import { readFile } from "fs/promises";
import path from "path";
import fontkit from "@pdf-lib/fontkit";
import type { PDFDocument, PDFFont } from "pdf-lib";

const FONT_DIR = path.join(process.cwd(), "public", "fonts");

const FONT_FILES = {
  regular: "Poppins-Regular.ttf",
  bold: "Poppins-SemiBold.ttf",
  italic: "Poppins-Italic.ttf",
  boldItalic: "Poppins-SemiBoldItalic.ttf",
} as const;

const fontBytesCache = new Map<string, Uint8Array>();

async function loadFontBytes(filename: string) {
  const cached = fontBytesCache.get(filename);
  if (cached) return cached;

  const buffer = await readFile(path.join(FONT_DIR, filename));
  const bytes = new Uint8Array(buffer);
  fontBytesCache.set(filename, bytes);
  return bytes;
}

export type RamadanPdfFonts = {
  font: PDFFont;
  fontBold: PDFFont;
  fontItalic: PDFFont;
  fontBoldItalic: PDFFont;
};

export async function embedRamadanPdfFonts(
  pdfDoc: PDFDocument,
): Promise<RamadanPdfFonts> {
  pdfDoc.registerFontkit(fontkit);

  const [regularBytes, boldBytes, italicBytes, boldItalicBytes] =
    await Promise.all([
      loadFontBytes(FONT_FILES.regular),
      loadFontBytes(FONT_FILES.bold),
      loadFontBytes(FONT_FILES.italic),
      loadFontBytes(FONT_FILES.boldItalic),
    ]);

  const [font, fontBold, fontItalic, fontBoldItalic] = await Promise.all([
    pdfDoc.embedFont(regularBytes),
    pdfDoc.embedFont(boldBytes),
    pdfDoc.embedFont(italicBytes),
    pdfDoc.embedFont(boldItalicBytes),
  ]);

  return { font, fontBold, fontItalic, fontBoldItalic };
}

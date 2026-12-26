import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BACKGROUND = "#000000";
const GOLD = "#d4af37";

const defaultSource = path.join(root, "public/logo/logo.png");
const sourceArg = process.argv.find((arg) => arg.startsWith("--source="));
const sourcePath = sourceArg
  ? path.resolve(sourceArg.slice("--source=".length))
  : defaultSource;

const outputs = [
  { file: "public/logo/favicon.png", size: 512, paddingRatio: 0.08, compact: false },
  { file: "public/logo/favicon-source.png", size: 512, paddingRatio: 0.08, compact: false },
  { file: "public/favicon.png", size: 512, paddingRatio: 0.08, compact: false },
  { file: "public/favicon-32.png", size: 32, paddingRatio: 0.08, compact: true },
  { file: "src/app/icon.png", size: 32, paddingRatio: 0.08, compact: true },
  { file: "src/app/apple-icon.png", size: 180, paddingRatio: 0.08, compact: false },
];

function pngToIco(pngBuffer, dimension) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const offset = headerSize + dirEntrySize;
  const ico = Buffer.alloc(offset + pngBuffer.length);

  ico.writeUInt16LE(0, 0);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(1, 4);
  ico.writeUInt8(dimension >= 256 ? 0 : dimension, 6);
  ico.writeUInt8(dimension >= 256 ? 0 : dimension, 7);
  ico.writeUInt8(0, 8);
  ico.writeUInt8(0, 9);
  ico.writeUInt16LE(1, 10);
  ico.writeUInt16LE(32, 12);
  ico.writeUInt32LE(pngBuffer.length, 14);
  ico.writeUInt32LE(offset, 18);
  pngBuffer.copy(ico, offset);

  return ico;
}

function compactFaviconSvg(size) {
  const inset = Math.max(1, Math.round(size * 0.08));
  const fontSize = Math.round(size * 0.34);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${BACKGROUND}"/>
  <rect x="${inset}" y="${inset}" width="${size - inset * 2}" height="${size - inset * 2}" fill="none" stroke="${GOLD}" stroke-width="${Math.max(1, Math.round(size * 0.04))}"/>
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="${GOLD}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="${fontSize}">ACC</text>
</svg>`;
}

async function renderFavicon(size, paddingRatio, compact) {
  if (compact) {
    return sharp(Buffer.from(compactFaviconSvg(size))).png().toBuffer();
  }

  const padding = Math.max(1, Math.round(size * paddingRatio));
  const iconSize = size - padding * 2;

  const icon = await sharp(sourcePath)
    .resize(iconSize, iconSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 1 },
      kernel: sharp.kernel.lanczos3,
    })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BACKGROUND,
    },
  })
    .composite([{ input: icon, gravity: "center" }])
    .png()
    .toBuffer();
}

async function main() {
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Favicon source not found: ${sourcePath}`);
  }

  for (const output of outputs) {
    const dest = path.join(root, output.file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const png = await renderFavicon(
      output.size,
      output.paddingRatio,
      output.compact,
    );
    await sharp(png).png().toFile(dest);
    console.log(`Generated ${output.file} (${output.size}x${output.size})`);
  }

  const favicon32 = await renderFavicon(32, 0.08, true);
  fs.writeFileSync(path.join(root, "public/favicon.ico"), pngToIco(favicon32, 32));
  console.log("Generated public/favicon.ico");

  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Al Khidmah Community Centre">
  <rect width="512" height="512" fill="${BACKGROUND}" />
  <image href="/logo/favicon.png" width="512" height="512" preserveAspectRatio="xMidYMid meet" />
</svg>
`;
  fs.writeFileSync(path.join(root, "public/favicon.svg"), faviconSvg);
  console.log("Generated public/favicon.svg");

  console.log("Favicon assets ready.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

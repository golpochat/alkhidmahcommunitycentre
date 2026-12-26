import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const svgPath = path.join(root, "public/logo/logo.svg");
const pngPath = path.join(root, "public/logo/logo.png");

if (!fs.existsSync(svgPath)) {
  throw new Error(`Logo SVG not found: ${svgPath}`);
}

await sharp(svgPath)
  .resize(1506, 1008, { fit: "fill" })
  .png()
  .toFile(pngPath);

console.log("Generated public/logo/logo.png");

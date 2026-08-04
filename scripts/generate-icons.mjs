import sharp from "sharp";
import fs from "fs";
import path from "path";

const publicDir = path.join(process.cwd(), "public");
const svgPath = path.join(publicDir, "icon.svg");
const maskableSvgPath = path.join(publicDir, "maskable-icon.svg");

async function generateIcons() {
  const svgBuffer = fs.readFileSync(svgPath);
  const maskableSvgBuffer = fs.existsSync(maskableSvgPath)
    ? fs.readFileSync(maskableSvgPath)
    : svgBuffer;

  // 192x192 PNG
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, "icon-192.png"));

  // 512x512 PNG
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "icon-512.png"));

  // 512x512 Maskable PNG
  await sharp(maskableSvgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "maskable-icon-512.png"));

  // 180x180 Apple Touch Icon PNG
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, "apple-touch-icon.png"));

  console.log("PWA Icons generated successfully!");
}

generateIcons().catch(console.error);

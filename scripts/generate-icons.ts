import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(process.cwd(), "public", "icons");

async function renderPng(size: number, outName: string, inset = 0) {
  const svg = await readFile(path.join(ROOT, "icon.svg"));
  const pipeline = sharp(svg).resize(size, size);
  if (inset > 0) {
    const inner = Math.round(size * (1 - inset * 2));
    const pad = Math.round(size * inset);
    const glyph = await sharp(svg).resize(inner, inner).png().toBuffer();
    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 24, g: 24, b: 27, alpha: 1 },
      },
    })
      .composite([{ input: glyph, top: pad, left: pad }])
      .png()
      .toFile(path.join(ROOT, outName));
    return;
  }
  await pipeline.png().toFile(path.join(ROOT, outName));
}

async function main() {
  await mkdir(ROOT, { recursive: true });
  await renderPng(192, "icon-192.png");
  await renderPng(512, "icon-512.png");
  await renderPng(512, "icon-maskable-512.png", 0.1);
  await renderPng(180, "apple-touch-icon.png");
  // touch the svg so generation is reproducible
  const svg = await readFile(path.join(ROOT, "icon.svg"), "utf8");
  await writeFile(path.join(ROOT, "icon.svg"), svg);
  console.log("Wrote icon PNGs to public/icons/");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

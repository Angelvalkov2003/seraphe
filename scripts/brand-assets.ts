/**
 * Generates every brand asset from the two source logos in the repo root.
 *
 *   npx tsx scripts/brand-assets.ts
 *
 * Outputs
 *   public/brand/logo-wordmark.png   trimmed transparent logo (navbar, footer)
 *   public/brand/og-square.png       1200×1200 share image (Viber / WhatsApp)
 *   public/brand/icon-192.png        PWA manifest icon (monogram)
 *   public/brand/icon-512.png        PWA manifest icon, maskable (monogram)
 *   app/opengraph-image.png          1200×630
 *   app/twitter-image.png            1200×630
 *   app/icon.png                     512×512, full logo
 *   app/apple-icon.png               180×180, monogram
 *   app/favicon.ico                  16/32/48, monogram
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_SOLID = path.join(ROOT, "logo.png");
const SRC_TRANSPARENT = path.join(ROOT, "logo_nobg.png");

/** Sampled from logo.png: the plum the logo sits on. */
const PLUM = { r: 0x40, g: 0x27, b: 0x42, alpha: 1 };

/** Bounding box of the "S" in logo.png (4167 px canvas), found by sampling. */
const S_BOX = { left: 940, top: 1515, width: 345, height: 545 };

const out = (...p: string[]) => path.join(ROOT, ...p);

function plumCanvas(width: number, height: number) {
  return sharp({ create: { width, height, channels: 4, background: PLUM } });
}

/**
 * Bounding box of the whole artwork in logo.png. Explicit rather than `trim()`,
 * because the source has a faint export seam near the right edge that trim keeps.
 */
const LOGO_BOX = { left: 940, top: 1515, width: 2320, height: 790 };

/** The logo cropped to its artwork, still on its own plum. */
async function solidLogoTrimmed(): Promise<Buffer> {
  return sharp(SRC_SOLID).extract(LOGO_BOX).png().toBuffer();
}

async function centered(
  artwork: Buffer,
  canvas: { width: number; height: number },
  maxWidth: number,
  maxHeight = canvas.height,
): Promise<Buffer> {
  const resized = await sharp(artwork)
    .resize({ width: maxWidth, height: maxHeight, fit: "inside" })
    .png()
    .toBuffer();
  const { width = 0, height = 0 } = await sharp(resized).metadata();
  return plumCanvas(canvas.width, canvas.height)
    .composite([
      {
        input: resized,
        left: Math.round((canvas.width - width) / 2),
        top: Math.round((canvas.height - height) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function monogram(size: number, fill = 0.62): Promise<Buffer> {
  const s = await sharp(SRC_SOLID).extract(S_BOX).png().toBuffer();
  const target = Math.round(size * fill);
  return centered(s, { width: size, height: size }, target, target);
}

/** Minimal ICO writer: PNG-compressed entries are valid in every modern browser. */
function toIco(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries: Buffer[] = [];
  let offset = 6 + images.length * 16;
  for (const { size, png } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

async function main() {
  await mkdir(out("public", "brand"), { recursive: true });

  // Navbar / footer wordmark: trim the empty canvas, keep 2× of the largest display size.
  await sharp(SRC_TRANSPARENT)
    .trim()
    .resize({ width: 960 })
    .png({ compressionLevel: 9, palette: false })
    .toFile(out("public", "brand", "logo-wordmark.png"));

  const logo = await solidLogoTrimmed();

  const og = await centered(logo, { width: 1200, height: 630 }, 620);
  await writeFile(out("app", "opengraph-image.png"), og);
  await writeFile(out("app", "twitter-image.png"), og);
  await writeFile(
    out("public", "brand", "og-square.png"),
    await centered(logo, { width: 1200, height: 1200 }, 780),
  );

  await writeFile(out("app", "icon.png"), await centered(logo, { width: 512, height: 512 }, 400));
  await writeFile(out("app", "apple-icon.png"), await monogram(180));
  await writeFile(out("public", "brand", "icon-192.png"), await monogram(192));
  // Maskable icons need the artwork inside the central 80 % safe zone.
  await writeFile(out("public", "brand", "icon-512.png"), await monogram(512, 0.5));

  const ico = toIco(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({ size, png: await monogram(size, 0.78) })),
    ),
  );
  await writeFile(out("app", "favicon.ico"), ico);

  console.log("Brand assets written.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

/*
 * Makes the browser tab icon from the Bilva Resorts logo.
 *
 * Source: brand-source/bilva-logo-green.png, the green logo with a large middle
 * leaf and two smaller side leaves. The icon is the leaf alone, in its own
 * green, on white. The green logo is only ever shown on white.
 *
 * Run from the project root:  node scripts/make-icon.mjs
 * It writes src/app/icon.png (256 x 256).
 */
import sharp from "sharp";

const SOURCE = "brand-source/bilva-logo-green.png";
const ICON_PATH = process.argv[2] ?? "src/app/icon.png";
const SIZE = 256;
/** The leaf fills this share of the icon's height; the rest is white margin. */
const LEAF_SHARE = 0.72;

const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const inked = (x, y) => data[(y * W + x) * 4 + 3] > 24;

// The leaf is the first band of rows that holds any artwork; BILVA and RESORTS follow below it.
let top = -1;
let bottom = -1;
for (let y = 0; y < H; y++) {
  let on = false;
  for (let x = 0; x < W; x++) {
    if (inked(x, y)) {
      on = true;
      break;
    }
  }
  if (on && top < 0) top = y;
  if (!on && top >= 0) {
    bottom = y - 1;
    break;
  }
}
let left = W;
let right = 0;
for (let y = top; y <= bottom; y++) {
  for (let x = 0; x < W; x++) {
    if (!inked(x, y)) continue;
    if (x < left) left = x;
    if (x > right) right = x;
  }
}

const leaf = await sharp(SOURCE)
  .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
  .resize({ height: Math.round(SIZE * LEAF_SHARE) })
  .png()
  .toBuffer();

await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: "#ffffff" } })
  .composite([{ input: leaf, gravity: "centre" }])
  .png({ compressionLevel: 9, palette: true, quality: 95 })
  .toFile(ICON_PATH);

console.log(`Wrote ${ICON_PATH} (${SIZE} x ${SIZE}). Leaf taken from ${left},${top} to ${right},${bottom}.`);

/* Electronics Online — draws the app icons in assets/icons/ from the site logo.
 *
 *   node tools/gen-icons.js
 *
 * The logo is the SVG in logo() in js/app.js (colours from .lm-* in css/main.css). If the logo
 * changes, change GLYPH below to match and run this again. Needs Playwright (headless Chromium).
 *
 *   icon-192.png, icon-512.png   the rounded logo on a transparent background (purpose "any")
 *   icon-maskable-512.png        full-bleed background, mark inside the central safe zone
 *                                (a circle of 40% radius), so any mask shape keeps it whole
 *   apple-touch-icon.png         180 px, full-bleed (iOS rounds the corners itself)
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const BG = '#101a33';
// The mark inside the logo, in the logo's 40 × 40 viewBox (same paths as logo() in js/app.js).
const GLYPH =
  '<path d="M6 21c3-9 6-9 9 0" fill="none" stroke="#ff8a4c" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M15 21h3v-8h6v8h3v-8h7" fill="none" stroke="#7097ff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
  '<circle cx="15" cy="21" r="2.2" fill="#fff"/>';
// Bounding box of GLYPH including stroke widths: x 4.5–35.5, y 11.5–23.2. Its centre:
const GX = 20, GY = 17.35;

/** The mark centred in the 40-unit box and scaled by s, on a full-bleed square. */
const fullBleed = (s) =>
  '<rect width="40" height="40" fill="' + BG + '"/>' +
  '<g transform="translate(20 20) scale(' + s + ') translate(' + -GX + ' ' + -GY + ')">' + GLYPH + '</g>';

const ICONS = [
  // the logo exactly as in the header
  { file: 'icon-192.png', size: 192, body: '<rect x="1" y="1" width="38" height="38" rx="10" fill="' + BG + '"/>' + GLYPH },
  { file: 'icon-512.png', size: 512, body: '<rect x="1" y="1" width="38" height="38" rx="10" fill="' + BG + '"/>' + GLYPH },
  // half-diagonal of the mark is 16.6 units; 0.84 keeps it within 14 units (safe-zone radius is 16)
  { file: 'icon-maskable-512.png', size: 512, body: fullBleed(0.84) },
  { file: 'apple-touch-icon.png', size: 180, body: fullBleed(0.95) },
];

(async () => {
  const out = path.resolve(__dirname, '..', 'assets', 'icons');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const ic of ICONS) {
    await page.setViewportSize({ width: ic.size, height: ic.size });
    await page.setContent(
      '<!DOCTYPE html><html><body style="margin:0;background:transparent">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="' + ic.size + '" height="' + ic.size + '" style="display:block">' + ic.body + '</svg>' +
      '</body></html>'
    );
    await page.screenshot({ path: path.join(out, ic.file), omitBackground: true, clip: { x: 0, y: 0, width: ic.size, height: ic.size } });
    console.log('wrote assets/icons/' + ic.file + ' (' + fs.statSync(path.join(out, ic.file)).size + ' bytes)');
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

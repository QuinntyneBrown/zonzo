// Zonzo Logo / Logo Sheet, Magic Patterns
// https://www.magicpatterns.com/os/bX9WwkRFCjiHMen7WZ3pKt?file=vFP6DyAuW15h1jhRd32XJ3
import { chromium } from 'playwright';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';

const night = '#16151d', ember = '#ff5a36', paper = '#f5f2ec';
const sizes = [16, 32, 48, 128];

function mark(size, tile, route, stop) {
  const tiny = size <= 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="${tile}"/>
  <path d="M17 19 H43 L19 43 H33" fill="none" stroke="${route}" stroke-width="${tiny ? 9 : 7}" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="45" cy="43" r="${tiny ? 7 : 6}" fill="${stop}"/>
</svg>`;
}

function wordmark(height, ink, stop) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${height * 296 / 64}" height="${height}" viewBox="0 20 296 64">
  <g fill="none" stroke="${ink}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 31 H41 L7 73 H41"/>
    <circle cx="86" cy="52" r="21"/>
    <path d="M131 73 V48 A17 17 0 0 1 165 48 V73"/>
    <path d="M189 31 H223 L189 73 H223"/>
  </g>
  <circle cx="268" cy="52" r="21" fill="none" stroke="${stop}" stroke-width="14"/>
  <circle cx="268" cy="52" r="6" fill="${stop}"/>
</svg>`;
}

function logo(tile, route, stop, size = 48, gap = 16, height = 38) {
  const width = size + gap + height * 296 / 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${size}" role="img" aria-label="Zonzo">
${mark(size, tile, route, stop)}
<g transform="translate(${size + gap} ${(size - height) / 2})">
${wordmark(height, tile, stop)}
</g>
</svg>`;
}

const vectors = {
  'mark.svg': mark(64, night, paper, ember),
  'brand/logo.svg': logo(night, paper, ember, 112, 32, 92),
  'brand/logo-night.svg': logo(paper, night, ember),
  'brand/logo-ember.svg': logo(night, ember, paper),
  'brand/wordmark.svg': wordmark(44, night, ember),
};
for (const [path, svg] of Object.entries(vectors)) writeFileSync('extension/' + path, svg + '\n');

// Rasterize each intended size directly. The tiny route and destination are heavier.
const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const size of sizes) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent('<body style="margin:0">' + mark(size, night, paper, ember));
    await page.screenshot({ path: `extension/icon${size}.png`, omitBackground: true });
  }
} finally {
  await browser.close();
}

// The teaching popup and practice page are served from independent roots.
const lesson = 'docs/videos/01-zonzo-weekend';
const fonts = ['fonts.css', 'inter.woff2', 'mono.woff2', 'inter-OFL.txt', 'mono-OFL.txt'];
for (const folder of ['demo', 'example']) {
  if (!existsSync(`${lesson}/${folder}`)) continue;
  const dest = `${lesson}/${folder}/brand`;
  mkdirSync(dest, { recursive: true });
  for (const file of fonts) copyFileSync('extension/brand/' + file, dest + '/' + file);
  for (const size of folder === 'demo' ? sizes : [16, 32]) {
    copyFileSync(`extension/icon${size}.png`, `${dest}/icon${size}.png`);
  }
  if (folder === 'demo') {
    for (const file of Object.keys(vectors)) copyFileSync('extension/' + file, dest + '/' + file.split('/').pop());
  }
}

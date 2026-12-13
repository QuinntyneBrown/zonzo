// Render the 8-second title loop with actual WebGPU. Run from the repository root.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const dir = 'docs/videos/journeys/motion';
const cache = '.cache/journey-motion';
const output = cache + '/intro.mp4';
const frames = 240;
const fps = 30;
mkdirSync(cache, { recursive: true });

// Check the skyline paths and the corresponding route and stop against current artwork.
const ticket = readFileSync('extension/ticket.svg', 'utf8');
const print = readFileSync(dir + '/index.html', 'utf8').split('<template id="print">')[1].split('</template>')[0];
const paths = print.match(/<(?:path|circle) .*?\/>/g);
assert.equal(paths.length, 5);
for (const path of paths) assert(ticket.includes(path), 'Update the ticket texture to match ticket.svg');
const logo = readFileSync('extension/brand/logo-night.svg', 'utf8');
for (const token of [
  'width="64" height="64" rx="16" fill="#f5f2ec"',
  'M17 19 H43 L19 43 H33" fill="none" stroke="#16151d" stroke-width="7"',
  'cx="45" cy="43" r="6" fill="#ff5a36"'
]) assert(logo.includes(token), 'Check the 3D mark against logo-night.svg');

const browser = await chromium.launch({ channel:'chromium' });
const metadata = { chromium:browser.version() };
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(pathToFileURL(dir + '/index.html').href + '?capture=2');
  const adapter = await page.evaluate(() => window.ready);
  console.log(adapter);
  assert.equal(adapter.isFallbackAdapter, false, 'Use a hardware WebGPU adapter');
  assert.deepEqual(adapter.size, [1920, 2160]);
  metadata.adapter = adapter;
  const frame = async i => Buffer.from(await page.evaluate(t => window.render(t), i/fps), 'base64');
  const first = await frame(0);
  assert(first.equals(await frame(frames)), 'Loop endpoints differ');
  const encoder = spawn('ffmpeg', [
    '-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps),
    '-c:v', 'png', '-i', '-', '-an', '-vf',
    'scale=960:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p,' +
    'setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709',
    '-colorspace','bt709', '-color_trc','bt709', '-color_primaries','bt709',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '10', '-movflags', '+faststart', output
  ], { stdio:['pipe', 'ignore', 'inherit'], windowsHide:true });
  const exit = once(encoder, 'close');
  try {
    for (let i=0; i<frames; i++) {
      const png = i === 0 ? first : await frame(i);
      if (!encoder.stdin.write(png)) await once(encoder.stdin, 'drain');
      if (i%fps === 0) console.log('Frame', i, 'of', frames);
    }
  } finally {
    encoder.stdin.end();
  }
  const [code] = await exit;
  assert.equal(code, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

const probe = JSON.parse(execFileSync('ffprobe', [
  '-loglevel','error', '-show_entries','stream=codec_name,width,height,r_frame_rate,nb_frames,duration,color_space,color_transfer,color_primaries',
  '-of','json', output
]));
assert.deepEqual(probe.streams, [{
  codec_name:'h264', width:960, height:1080, r_frame_rate:'30/1', nb_frames:'240', duration:'8.000000',
  color_space:'bt709', color_transfer:'bt709', color_primaries:'bt709'
}]);
metadata.output = probe.streams[0];
const hashes = execFileSync('ffmpeg', ['-loglevel','error','-xerror','-i',output,'-f','framemd5','-'],
  {encoding:'utf8'}).trim().split('\n').filter(line => line.startsWith('0,')).map(line => line.split(',').at(-1));
assert.equal(new Set(hashes).size, frames, 'Missing or repeated frames');
metadata.uniqueFrames = hashes.length;
copyFileSync(output, dir + '/intro.mp4');
writeFileSync(cache + '/audit.json', JSON.stringify(metadata, null, 2));
console.log(metadata);

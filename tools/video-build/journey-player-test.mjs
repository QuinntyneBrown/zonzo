// Exercise the local files in a browser that includes H.264 and AAC support.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const url = pathToFileURL((process.argv[2] || 'docs/videos/journeys') + '/index.html').href;
const expected = readFileSync('docs/journeys.md','utf8').split(/\r?\n/).slice(2)
  .filter(line => line.startsWith('|')).map(line => line.split('|')[1].trim());
const browser = await chromium.launch({ channel:'chrome', args:['--mute-audio'] });
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:1366,height:940}});
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
  await page.goto(url);
  const films = await page.evaluate(() => window.episodes);
  assert.equal(films.length,24);
  assert.deepEqual(films.map(f => f.title), expected);
  const video = page.locator('video');
  for (const film of films) {
    await page.evaluate(n => { location.hash = n; },film.number);
    await page.waitForFunction(folder => {
      const v = document.querySelector('video');
      return v.src.endsWith('/'+folder+'.mp4') && v.readyState >= 1;
    },film.folder);
    assert.equal(await page.locator('h1').textContent(),film.title);
    assert.ok(Math.abs(await video.evaluate(v=>v.duration)-film.duration)<.04);
    assert.equal(await video.evaluate(v=>v.textTracks.length),0);
    assert.equal(await page.locator('#chapters button').count(),6);
    assert.equal(await page.locator('#stills button').count(),4);
    assert.equal(await page.locator('#download').getAttribute('href'),film.folder+'/'+film.folder+'.mp4');
    await page.locator('#play').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await video.evaluate(v => v.pause());
    for (const [i,chapter] of film.chapters.entries()) {
      await page.locator('#chapters button').nth(i).click();
      await page.waitForFunction(time => {
        const v = document.querySelector('video');
        return !v.seeking && !v.paused && v.currentTime>=time-.001 && v.currentTime<time+4;
      },chapter.time);
      await video.evaluate(v => v.pause());
    }
    for (const b of await page.locator('#stills button').all()) {
      await b.click();
      const ok = await page.locator('#shot').evaluate(async img => {
        await img.decode();
        return img.naturalWidth >= 1600 && img.src === document.getElementById('original').href;
      });
      assert.ok(ok);
      await page.keyboard.press('Escape');
    }
    console.log('Passed playback, chapter seeking and gallery',film.number);
  }
  await page.setViewportSize({width:375,height:812});
  await page.locator('#search').fill('without AI');
  assert.equal(await page.locator('#list li:visible').count(),1);
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>location.hash==='#10');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(new URL(films[0].folder+'/slides.html',url).href);
  await page.evaluate(()=>window.deckReady);
  await page.frameLocator('iframe').locator('canvas').waitFor({state:'attached'});
  const renderer = await page.frames()[1].evaluate(async () =>
    (await window.ready)?.architecture || (document.querySelector('video').currentSrc && 'video'));
  assert.ok(renderer);
  await page.keyboard.press('ArrowRight');
  await page.locator('section.active[data-part="1"]').waitFor();
  await page.mouse.move(305,407);
  await page.mouse.down();
  await page.mouse.move(40,407);
  await page.mouse.up();
  await page.locator('section.active[data-part="2"]').waitFor();
  await page.keyboard.press('End');
  await page.locator('section.active.end').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Passed offline search, narrow layout, slide gestures and opening',renderer);
} finally {
  await browser.close();
}

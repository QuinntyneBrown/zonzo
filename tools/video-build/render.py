"""Check and render the 1080p deck. Run from the repository root."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
from playwright.sync_api import sync_playwright

FPS = 25
TAIL = 3


def check(page, timing):
    scenes = page.locator('section').evaluate_all("""ss => ss.map(s => ({
        part: Number(s.dataset.part), cue: s.dataset.cue, id: s.id,
        enters: [...s.querySelectorAll('[data-enter]')].map(e => Number(e.dataset.enter))
    }))""")
    assert page.locator('body').get_attribute('data-parts').split('|') == timing['sections']
    paras = timing['paragraphs']
    assert len(scenes) == len(paras)
    for n, (s, p) in enumerate(zip(scenes, paras)):
        assert s['part'] == p['part'], s
        if n:
            assert p['text'].startswith(s['cue']), s
            assert sum(t['text'].count(s['cue']) for t in paras) == 1, s
        s['start'] = round(FPS * (p['start'] - .16)) if n else 0
        s['end'] = round(FPS * (paras[n+1]['start'] - .16 if n+1 < len(paras)
                                else timing['duration'] + TAIL))
        sentences = re.split(r'(?<=[.!?]) ', p['text'])
        s['cues'] = p.get('sentences', [p['start'] + len(' '.join(sentences[:i])) /
                            len(p['text']) * (p['end']-p['start']) for i in range(len(sentences))])
        assert len(s['cues']) == len(sentences) and all(i < len(sentences) for i in s['enters']), s
        assert 4 <= (s['end'] - s['start']) / FPS < 90
        t = int(s['start'] / FPS)
        print(f"{t//60:02}:{t%60:02}  {s['id']}  {(s['end'] - s['start'])/FPS:.1f}s")
    return scenes


def render(page, cache, scenes, stills):
    sequence = []
    for n, scene in enumerate(scenes):
        def seek(t):
            page.evaluate('args => window.seekFrame(...args)', [n, t, scene['cues']])

        seek(1e6)
        # Do not include cropped images. Check their visible containers instead.
        bad = page.locator('section.active').evaluate("""s => Array.from(
            s.querySelectorAll('p,pre,h1,h2,h3,figure,.panel,.stamp,.row,.note,.popup,.sheet,.lanes,.label,.poster')
          ).filter(el => {
            const r = el.getBoundingClientRect();
            return r.x < 0 || r.right > 1920 || r.y < 100 || r.bottom > 934 ||
              (!el.matches('.sheet') && el.scrollWidth > el.clientWidth + 3);
          }).map(el => [el.className, el.innerText.slice(0,32),el.getBoundingClientRect().bottom])""")
        if bad:
            raise ValueError((scene['id'], bad))
        poster = cache/f'slide-{n+1:02}.png'
        page.screenshot(path=poster)
        if stills:
            continue
        frames = {scene['start']}
        for step in scene['enters']:
            first = round(scene['cues'][step]*FPS)
            frames.update(range(first, first + 13))
        frames = sorted(frame for frame in frames if scene['start'] <= frame < scene['end'])
        for frame in frames:
            if frame == frames[-1]:
                path = poster
            else:
                path = cache / f'frame-{frame:05}.png'
                seek(frame/FPS)
                page.screenshot(path=path)
            sequence.append((frame, path.name))
        print('Rendered', scene['id'], flush=True)
    if sequence:
        lines = ['ffconcat version 1.0']
        for (start, filename), end in zip(sequence, [x[0] for x in sequence[1:]] + [scenes[-1]['end']]):
            lines += [f"file '{filename}'", f'duration {(end-start)/FPS:.2f}']
        lines.append(f"file '{sequence[-1][1]}'")
        (cache/'images.txt').write_text('\n'.join(lines)+'\n')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--slides-only', action='store_true')
    parser.add_argument('--music', type=Path)
    parser.add_argument('--encode-only', action='store_true')
    args = parser.parse_args()
    folder = args.folder
    cache = Path('.cache') / folder.name
    cache.mkdir(parents=True, exist_ok=True)
    timing = json.loads((folder/'timings.json').read_text(encoding='utf8'))
    script = (folder/'script.md').read_text(encoding='utf8')
    assert timing['hash'] == hashlib.sha256(script.encode()).hexdigest(), 'Rebuild the audio first'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True, chromium_sandbox=True)
        page = browser.new_page(viewport={'width':1920,'height':1080})
        page.goto((folder/'slides.html').resolve().as_uri()+'?render=1')
        page.evaluate('() => Promise.all([...document.images].map(img => img.decode()))')
        page.evaluate("""async () => {
            for (const family of ['Inter', 'JetBrains Mono']) {
                const faces = await document.fonts.load('600 32px "' + family + '"');
                if (!faces.length) throw Error('Missing slide font ' + family);
            }
            await document.fonts.ready;
        }""")
        scenes = check(page, timing)
        if not args.check and not args.encode_only:
            render(page, cache, scenes, args.slides_only)
        browser.close()
    if args.check or args.slides_only:
        return
    from encode import encode
    encode(folder, cache, scenes, timing, args.music)


if __name__ == '__main__':
    main()

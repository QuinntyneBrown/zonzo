"""Build the numbered series from docs/journeys.md. Run at the repository root."""

import argparse
import hashlib
import json
from html import escape
from pathlib import Path
import subprocess
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'video-audio'))
import generate

ROOT = Path('docs/videos/journeys')
FPS = 30
BRAND = '../../../../extension/brand/'
CREDIT = 'Music by RoyaltyFreeBeats from Pixabay, track 293286.'


def read(path):
    return path.read_text(encoding='utf8')


def save(path, data):
    if not path.exists() or read(path) != data:
        path.write_text(data, encoding='utf8')


def brand(suffix=''):
    return f'<img class="brand" src="{BRAND}logo{suffix}.svg" alt="Zonzo">'


def catalog():
    rows = [
        line.split('|')[1:3]
        for line in read(Path('docs/journeys.md')).splitlines()[2:]
        if line.startswith('|')
    ]
    sources = json.loads(read(ROOT / 'sources/index.json'))
    episodes = []
    for i, (title, description) in enumerate(rows, 1):
        n = f'{i:02}'
        (folder,) = ROOT.glob(n + '-*')
        script = read(folder / 'script.md')
        assert script.splitlines()[0] == f'# {n} · {title.strip()}'
        data = generate.parse(script)
        assert len(data['paragraphs']) == len(data['sections']) == 6
        episodes.append(
            dict(
                number=n,
                folder=folder,
                title=title.strip(),
                goal=description.strip(),
                sources=sources[n],
                flow=json.loads(read(folder / 'flow.json')),
                **data,
            )
        )
    assert len(episodes) == len(sources) == 24
    return episodes


def schedule(ep):
    folder = ep['folder']
    timing = json.loads(read(folder / 'timings.json'))
    assert hashlib.sha256(read(folder / 'script.md').encode()).hexdigest() == timing['hash']
    assert timing['sections'] == ep['sections']
    html = read(folder / 'slides.html')
    assert f'data-parts="{escape("|".join(ep["sections"]))}"' in html
    parts = timing['paragraphs']
    assert len(parts) == 6 and html.count('data-cue=') == len(parts) - 1
    starts = [0] + [round(p['start'] * FPS) for p in parts[1:]]
    # Begin the final swipe after all spoken words and use three seconds for the music.
    starts += [round((timing['duration'] + 0.24) * FPS), round((timing['duration'] + 3) * FPS)]
    for j, p in enumerate(parts):
        assert p['part'] == j and ep['paragraphs'][j]['text'] == p['text']
        if j:
            cue = escape(' '.join(p['text'].split()[:7]))
            assert f'data-part="{j}" data-cue="{cue}"' in html, (folder, cue)
        assert 4 <= (starts[j + 1] - starts[j]) / FPS <= 40
        assert p['end'] < starts[j + 1] / FPS
    return starts


def deck(ep):
    n = ep['number']
    title = escape(ep['title'])
    cover = title.replace('on-device', '<span class="together">on-device</span>')
    slides = [
        '<!doctype html>\n<html lang="en">\n<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f'<title>Zonzo · {title}</title>',
        '<link rel="icon" href="../../../../extension/mark.svg">',
        '<link rel="stylesheet" href="../deck.css">',
        f'<body data-video-number="{n}" data-video-title="{title}" data-parts="{escape("|".join(ep["sections"]))}">',
        '<main>',
        '<section class="cover dark" data-part="0">',
        '<video muted loop playsinline preload="auto" src="../motion/intro.mp4"></video>',
        brand('-night'),
        f'<article><p>Journey {n} / 24</p><h1>{cover}</h1></article>',
        '<div class="stub">Toronto &nbsp; / &nbsp; Chrome extension</div></section>',
    ]
    labels = ['', 'In Chrome', 'Detailed design', 'TypeScript', 'How it works', 'Result']
    classes = ['', 'screen dark', 'source', 'source dark', 'flow', 'screen dark']
    paths = ['', f'ui/{n}-a', f'sources/{n}-design', f'sources/{n}-code', '', f'ui/{n}-b']
    for i in range(1, 6):
        heading = escape(ep['sections'][i])
        cue = ' '.join(ep['paragraphs'][i]['text'].split()[:7])
        assert read(ep['folder'] / 'script.md').count(cue) == 1
        slides.append(f'<section data-part="{i}" data-cue="{escape(cue)}" class="{classes[i]}">')
        logo = brand('-night' if 'dark' in classes[i] else '-ember' if i == 4 else '')
        slides.append(
            '<header>'
            + logo
            + (f'<h2>{heading}</h2>' if i != 4 else '')
            + f'<div class="kind">{labels[i]}</div></header>'
        )
        if i == 4:
            slides.append(f'<h2>{heading}</h2><div class="path">')
            for j, (key, value) in enumerate(ep['flow']):
                code = brand('-night' if j == 2 else '')
                mark = '●' if j == 2 else '→'
                slides.append(
                    f'<div class="stop" style="--n:{j}"><div class="face">'
                    f'<div class="meta">{escape(key)}</div><span class="mark">{mark}</span>'
                    f'<h3>{escape(value)}</h3><div class="serial">{code} 0{j+1}</div></div></div>'
                )
            slides.append('</div>')
        else:
            slides.append(f'<img class="capture" src="../{paths[i]}.png" alt="{labels[i]} · {heading}">')
        bars = '<em class="on"></em>' * i + '<em></em>' * (5 - i)
        note = 'Fictional events · Simulated AI' if i in [1, 5] else title
        slides.append(f'<div class="footer">Journey {n}<i></i>{note}<b>{bars}</b></div></section>')
    slides += [
        f'<section class="end dark" data-part="5">{brand("-night")}</section>',
        '</main><script src="../deck.js"></script></body></html>',
    ]
    save(ep['folder'] / 'slides.html', '\n'.join(slides) + '\n')


def capture(page, ep, cache):
    cache.mkdir(exist_ok=True, parents=True)
    folder = ep['folder']
    page.goto((folder / 'slides.html').resolve().as_uri() + '?render=1')
    page.evaluate('window.deckReady')
    assert page.evaluate('document.fonts.check("600 24px Inter")')
    for j, i in enumerate([0, 1, 2, 3, 4, 4, 4, 4, 5, 6]):
        bad = page.evaluate('([i,k])=>show(i,k)', [i, j - 4])
        if bad:
            raise ValueError(f'{folder}, scene {i}: {bad}')
        page.screenshot(path=str(cache / f'scene-{j:02}.png'))
    page.evaluate('show(0)')
    page.evaluate(
        "async () => {const v=document.querySelector('video'); v.style.display='block';"
        'v.hidden=false; await new Promise(ok=>{ v.onseeked=ok; v.currentTime=1.2 });}'
    )
    page.screenshot(path=str(folder / 'poster.jpg'), type='jpeg', quality=94)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['deck', 'audio', 'check', 'slides', 'render', 'verify', 'index'])
    parser.add_argument('episodes', type=int, nargs='*')
    parser.add_argument('--encoder', choices=['libx264', 'h264_qsv'], default='libx264')
    parser.add_argument('--music', type=Path, default=Path('.cache/soca/293286.mp3'))
    args = parser.parse_args()
    all_episodes = catalog()
    selected = [e for e in all_episodes if not args.episodes or int(e['number']) in args.episodes]
    if args.mode == 'index':
        from journey_index import index

        return index(all_episodes)
    with sync_playwright() as pw:
        browser = pw.chromium.launch() if args.mode == 'slides' else None
        page = browser.new_page(viewport=dict(width=1920, height=1080)) if browser else None
        for ep in selected:
            folder = ep['folder']
            print(folder, flush=True)
            cache = Path('.cache') / folder.name
            if args.mode in ['deck', 'slides']:
                deck(ep)
                if page:
                    capture(page, ep, cache)
            elif args.mode == 'audio':
                cmd = [sys.executable, generate.__file__, str(folder), '--engine', 'local']
                subprocess.run(cmd + ['--dry-run'], check=True)
                subprocess.run(cmd, check=True)
            else:
                starts = schedule(ep)
                if args.mode == 'check':
                    print([(round(f / FPS, 2), title) for f, title in zip(starts, ep['sections'])])
                elif args.mode == 'render':
                    from journey_video import render

                    render(ep, cache, starts, args.music, args.encoder)
                else:
                    from journey_video import verify

                    verify(ep, cache, starts, args.music)
        if browser:
            browser.close()


if __name__ == '__main__':
    main()

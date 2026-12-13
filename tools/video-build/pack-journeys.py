"""Create a portable, offline player. Run after journeys.py index and verify."""

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import hashlib
import json
import re

from journeys import ROOT, catalog, read


def package():
    target = Path('.cache/Zonzo-Journeys.zip')
    temporary = target.with_suffix('.tmp')
    assets = [
        'index.html',
        'catalog.js',
        'player.js',
        'player.css',
        'deck.css',
        'deck.js',
        'motion/index.html',
        'motion/motion.js',
        'motion/stage.js',
        'motion/intro.mp4',
    ]
    with ZipFile(temporary, 'w') as bundle:
        for ep in catalog():
            folder = ep['folder']
            n = ep['number']
            filename = folder.name + '/' + folder.name + '.mp4'
            report = json.loads(read(Path('.cache') / folder.name / 'qa.json'))
            assert hashlib.sha256((ROOT / filename).read_bytes()).hexdigest() == report['sha256']
            assets.extend(
                [
                    filename,
                    folder.name + '/poster.jpg',
                    folder.name + '/script.md',
                    folder.name + '/slides.html',
                    f'ui/{n}-a.png',
                    f'ui/{n}-b.png',
                    f'sources/{n}-design.png',
                    f'sources/{n}-code.png',
                ]
            )
        for relative in assets:
            path = ROOT / relative
            if path.suffix in ['.html', '.css']:
                # Package films and their assets at the root for double-click playback.
                link = '../extension/' if '/' in relative else 'extension/'
                contents = re.sub(r'(?:\.\./)+extension/', link, read(path))
                bundle.writestr(relative, contents, compress_type=ZIP_DEFLATED)
            else:
                bundle.write(path, relative, compress_type=ZIP_STORED)
        for path in [
            Path('extension/mark.svg'),
            Path('extension/icon32.png'),
            *Path('extension/brand').glob('*'),
            Path('LICENSE'),
        ]:
            bundle.write(path, path.as_posix(), compress_type=ZIP_DEFLATED)
        bundle.writestr(
            'Start here.txt',
            """Zonzo · 24 journey films

Extract the entire archive, then open index.html in Chrome. Search the list, play a
film or jump to a chapter. Select any screenshot below the player to see it full size.
In Slides, swipe or use the arrow keys. The MP4 files also play independently.

The examples use the Zonzo extension with fictional listings and simulated Chrome AI.
Narration uses Kokoro Heart from Hugging Face. All films are caption-free.
Music by RoyaltyFreeBeats on Pixabay, track 293286. Content ID registered.
https://pixabay.com/music/upbeat-blije-soca-instrumentale-muziek-up-tempo-energieke-zomerse-beat-293286/
https://pixabay.com/service/license-summary/

The repository license applies to Zonzo code. The soundtrack and bundled fonts
have their own terms. The font licenses are in extension/brand.
""",
        )
    with ZipFile(temporary) as check:
        assert check.testzip() is None
        assert (
            len([p for p in check.namelist() if p.endswith('.mp4') and p.startswith(tuple('012'))]) == 24
        )
        assert len(set(check.namelist())) == len(check.namelist())
    temporary.replace(target)
    print(target, target.stat().st_size)


if __name__ == '__main__':
    package()

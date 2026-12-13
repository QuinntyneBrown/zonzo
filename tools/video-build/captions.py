"""Align the original transcript to the recorded words, never replace it with ASR output."""
from argparse import ArgumentParser
from difflib import SequenceMatcher
from pathlib import Path
import json
import re
import subprocess


def stamp(t):
    sec, ms = divmod(round(t*1000), 1000)
    minutes, sec = divmod(sec, 60)
    return f'00:{minutes:02}:{sec:02},{ms:03}'


def align(para, words_file, model):
    if not words_file.exists():
        cmd = ['ffmpeg', '-v', 'error', '-i', str(words_file.with_suffix('.wav')),
               '-af', f'whisper=model={model.as_posix()}:language=en:queue=28:use_gpu=false:'
                      f'max_len=1:format=srt:destination={words_file.as_posix()}',
               '-f', 'null', '-']
        subprocess.run(cmd, check=True)
    matches = re.findall(r'00:00:(\d\d,\d\d\d) --> [^\n]+\n([^\n]+)',
                         words_file.read_text(encoding='utf8'))
    assert matches, words_file
    times = [float(t.replace(',', '.')) + para['start'] for t, _ in matches]
    script = para['text'].split()
    clean = lambda w: re.sub('[^a-z0-9]', '', w.lower())
    a = list(map(clean, script))
    b = [clean(w) for t, w in matches]
    aligner = SequenceMatcher(None, a, b, autojunk=False)
    known = {0: para['start'], len(a): para['end']}
    for op, x, y, i, j in aligner.get_opcodes():
        if op == 'equal':
            for k in range(y-x):
                if x+k:
                    known[x+k] = times[i+k]
        else:
            print('   ', ' '.join(a[x:y]), 'heard as', ' '.join(b[i:j]))
    assert aligner.ratio() > .65, words_file
    keys = sorted(known)
    for x, y in zip(keys, keys[1:]):
        for k in range(x+1, y):
            known[k] = known[x] + (known[y]-known[x]) * (k-x) / (y-x)
    return [round(known[i], 3) for i in range(len(script)+1)]


def wrap(words):
    text = ' '.join(words)
    if len(text) <= 48:
        return text
    breaks = [(' '.join(words[:i]), ' '.join(words[i:])) for i in range(1,len(words))]
    viable = [(a,b) for a,b in breaks if max(len(a),len(b)) <= 48]
    if viable:
        def penalty(lines):
            a,b = lines
            weak = a.split()[-1].lower() in 'a an the of and to in or your on'.split()
            return abs(len(a)-len(b)) + 10*weak - 12*(a[-1] in ',.?!')
        return '\n'.join(min(viable, key=penalty))


def segment(words, times):
    """Find natural breaks, preferring whole sentences and 2–5 second cues."""
    best = {0:(0, [])}
    for j in range(1, len(words)+1):
        for i in range(j-1, -1, -1):
            dur = times[j] - times[i]
            if dur > 6:
                break
            if dur < 1.15 or i not in best:
                continue
            caption = wrap(words[i:j])
            if not caption:
                continue
            cost = best[i][0] + 3 + (dur-3.35)**2 + max(0, len(caption)/dur-18)**2 * .2
            if words[j-1][-1] not in '.?!':
                cost += 2 if words[j-1][-1] == ',' else 5
                if words[j-1].lower() in 'of and a an the your'.split():
                    cost += 8
            if j not in best or best[j][0] > cost:
                best[j] = (cost, best[i][1]+[(times[i], times[j], caption)])
    return best[len(words)][1]


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--model', type=Path, default=Path('.cache/zonzo/ggml-base.en.bin'))
    args = parser.parse_args()
    folder = args.folder
    cache = Path('.cache') / folder.name
    timing_file = folder/'timings.json'
    timeline = json.loads(timing_file.read_text(encoding='utf8'))
    cues = []
    for i, paragraph in enumerate(timeline['paragraphs']):
        print(i+1, paragraph['source'], flush=True)
        times = align(paragraph, (cache/paragraph['source']).with_suffix('.srt'), args.model)
        words = paragraph['text'].split()
        paragraph['sentences'] = [times[0]] + [times[j+1] for j,w in enumerate(words[:-1])
                                                if w[-1] in '.?!']
        cues.extend(segment(words, times))
    assert ' '.join(' '.join(c.split()) for _,_,c in cues) == ' '.join(
        p['text'] for p in timeline['paragraphs'])
    (folder / (folder.name+'.srt')).write_text('\n'.join(
        f'{i+1}\n{stamp(s)} --> {stamp(e)}\n{c}\n' for i,(s,e,c) in enumerate(cues)),
        encoding='utf8')
    for path in [timing_file, cache/'timings.json']:
        path.write_text(json.dumps(timeline, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    print(len(cues), 'captions')

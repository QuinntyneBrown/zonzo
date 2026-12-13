"""Synthesize public script paragraphs using Kokoro on Hugging Face Spaces."""
import argparse
import hashlib
import json
import re
import subprocess
import time
import urllib.request
from pathlib import Path

LEXICON = json.loads(Path(__file__).with_name('pronunciations.json').read_text(encoding='utf8'))
VOICE = 'af_heart'
SPEED = .98
SPACES = ('hysts-mcp-kokoro-tts',)


def local(pending):
    from huggingface_hub import hf_hub_download
    repo = Path('.cache/zonzo/hub')
    for name in ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model.onnx']:
        if not (repo / name).exists():
            hf_hub_download('onnx-community/Kokoro-82M-v1.0-ONNX', name,
                            local_dir=repo, revision='1939ad2a8e416c0acfeecc08a694d14ef25f2231')
    payload = dict(repo=repo.as_posix(), pending=pending, voice=VOICE, speed=SPEED)
    subprocess.run(['node', str(Path(__file__).with_name('heart.mjs'))],
                   input=json.dumps(payload).encode(), check=True)


def spoken(line):
    for term, reading in LEXICON.items():
        line = re.sub(r'\b' + re.escape(term) + r'\b', reading, line)
    return line


def parse(source):
    paragraphs, sections = [], []
    blocks = source.strip().split('\n\n')
    if not re.fullmatch(r'# \d\d · [^\n]+', blocks[0]):
        raise ValueError('Expected numbered title')
    for block in blocks[1:]:
        if re.fullmatch(r'## [^\n]+', block):
            sections.append(block[3:])
        elif sections and re.fullmatch(r"[\w .,!?$’'–-]+[.!?]", block):
            paragraphs.append(dict(part=len(sections)-1, text=block))
        else:
            raise ValueError('Invalid paragraph or heading ' + block)
    if not paragraphs or set(range(len(sections))) != {p['part'] for p in paragraphs}:
        raise ValueError('Expected narration for every section')
    return dict(sections=sections, paragraphs=paragraphs)


def synthesize(text, out):
    for space in SPACES:
        base = 'https://' + space + '.hf.space'
        call = base + '/gradio_api/call/generate'
        params = [text, VOICE, SPEED]
        try:
            request = urllib.request.Request(call, json.dumps({'data': params}).encode(),
                                             {'Content-Type': 'application/json'})
            with urllib.request.urlopen(request, timeout=45) as response:
                event = json.load(response)['event_id']
            key = ''
            with urllib.request.urlopen(call + '/' + event, timeout=150) as stream:
                for row in stream:
                    line = row.decode().strip()
                    if line.startswith('event: '):
                        key = line[7:]
                    if line.startswith('data: ') and key == 'error':
                        raise ValueError(line[:150])
                    if line.startswith('data: ') and key == 'complete':
                        url = json.loads(line[6:])[0]['url']
                        if not url.startswith(base + '/'):
                            raise ValueError('Unexpected audio origin')
                        with urllib.request.urlopen(url, timeout=60) as response:
                            data = response.read()
                        if data[:4] != b'RIFF' or data[8:12] != b'WAVE':
                            raise ValueError('Expected WAV')
                        out.write_bytes(data)
                        out.with_suffix('.json').write_text(json.dumps(dict(
                            space=space, event=event, voice=VOICE, speed=SPEED, text=text)))
                        return
            raise ValueError('No audio returned')
        except (OSError, KeyError, ValueError) as error:
            print(space, error, flush=True)
            time.sleep(2)
    raise RuntimeError('No speech provider available. Rerun to resume.')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path, nargs='?')
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--engine', choices=['space','local','hybrid'], default='hybrid')
    parser.add_argument('--say')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    if args.say:
        return synthesize(spoken(args.say), args.out)
    folder = args.folder
    cache = Path('.cache') / folder.name
    script = (folder / 'script.md').read_text(encoding='utf8')
    timing = parse(script)
    paragraphs = timing['paragraphs']
    count = sum(len(p['text'].split()) for p in paragraphs)
    print(f"{len(paragraphs)} paragraphs, {count} words, {count / 150:.1f} minutes at 150 wpm")
    if args.dry_run:
        return
    cache.mkdir(parents=True, exist_ok=True)
    rate = 24000
    narration = bytearray(round(1.6 * rate) * 2)
    pending = []
    for i, para in enumerate(paragraphs):
        text = spoken(para['text'])
        hosted = args.engine == 'space' or (i == 0 and args.engine == 'hybrid')
        digest = hashlib.sha256(f'{text}/{VOICE}/{SPEED}'.encode()).hexdigest()[:18]
        clip = cache / (('' if hosted else 'local-') + digest + '.wav')
        if not clip.exists():
            if hosted:
                synthesize(text, clip)
            else:
                pending.append(dict(text=text, path=clip.as_posix()))
        para['source'] = clip.name
    if pending:
        local(pending)
    for i, para in enumerate(paragraphs):
        clip = cache / para['source']
        raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(clip),
                                       '-ac','1','-ar',str(rate),'-f','s16le','-'])
        para['start'] = len(narration) / (2 * rate)
        narration.extend(raw)
        para['end'] = len(narration) / (2 * rate)
        wpm = len(para['text'].split()) * 60 / (para['end'] - para['start'])
        if not 85 < wpm < 235:
            raise ValueError(f'Check {clip}: {wpm} wpm')
        gap = .62 if i+1 < len(paragraphs) and paragraphs[i+1]['part'] != para['part'] else .34
        narration.extend(bytes(round(gap * rate) * 2))
    timing['duration'] = len(narration) / (2 * rate)
    timing['hash'] = hashlib.sha256(script.encode()).hexdigest()
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(rate),'-ac','1',
                    '-i','-','-af','highpass=f=70,loudnorm=I=-19:TP=-2.5:LRA=7',
                    '-ar','48000','-b:a','160k',str(folder/(folder.name+'.mp3'))],
                   input=narration, check=True)
    for dest in [cache/'timings.json', folder/'timings.json']:
        dest.write_text(json.dumps(timing, indent=2, ensure_ascii=False)+'\n', encoding='utf8')
    print('Narration seconds', timing['duration'])


if __name__ == '__main__':
    main()

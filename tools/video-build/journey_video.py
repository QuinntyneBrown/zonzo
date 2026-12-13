"""Composite browser plates and the WebGPU loop, mix, and check finished movies."""

from bisect import bisect_right
from functools import lru_cache
import hashlib
import json
import math
import subprocess
import sys

import numpy as np

sys.path.insert(0, '.cache/zonzo-video-deps')
sys.path.insert(0, '.cache/journey-deps')
import cv2

from encode import soundtrack
from journeys import ROOT, FPS, CREDIT, read, generate

cv2.setNumThreads(2)
FF = ['ffmpeg', '-hide_banner', '-v', 'error', '-y']
W, H = 1920, 1080
SWIPE = 22
# Pan positions in the available travel between the edges of each screenshot.
# For instance 03 moves to the upper right Summarize button, then the price row.
FOCUS = [
    ((1, 0), (0, 1)),
    ((0.36, 0), (0, 1)),
    ((1, 0), (0.52, 1)),
    ((0, 1), (0, 1)),
    ((0, 0), (0, 0.78)),
    ((0, 1), (0, 1)),
    ((1, 0), (1, 1)),
    ((1, 1), (1, 1)),
    ((0, 1), (0, 1)),
    ((0, 0), (0, 0.85)),
    ((1, 0.5), (0, 1)),
    ((0.5, 0.40), (0, 0)),
    ((1, 0), (1, 0.94)),
    ((1, 0), (0, 0)),
    ((0.5, 0), (1, 0)),
    ((1, 0), (0.5, 1)),
    ((1, 0.4), (0, 0)),
    ((1, 0), (1, 0)),
    ((1, 0), (1, 0)),
    ((1, 0), (1, 0)),
    ((1, 0.04), (0, 0.12)),
    ((0.5, 0.5), (0, 0)),
    ((0.5, 0.5), (0, 1)),
    ((0.5, 0.5), (0.5, 0.45)),
]


def decode(args, width=W):
    raw = subprocess.check_output(FF + args + ['-pix_fmt', 'yuv420p', '-f', 'rawvideo', '-'])
    return np.frombuffer(raw, np.uint8).reshape(-1, H * 3 // 2, width)


@lru_cache(maxsize=1)
def loop():
    frames = decode(['-i', str(ROOT / 'motion/intro.mp4')], W // 2)
    assert len(frames) == 240
    return frames


def planes(frame):
    w = frame.shape[1]
    return frame[:H], *frame[H:].reshape(2, H // 2, w // 2)


def ease(t):
    return t * t * t * (10 - 15 * t + 6 * t * t)


def wipe(a, b, t, direction):
    # A travelling paper edge and an Ember stripe follow the leading screen.
    out = np.empty_like(a)
    for j, (dst, left, right) in enumerate(zip(planes(out), planes(a), planes(b))):
        w = dst.shape[1]
        if direction:
            dst, left, right = dst[:, ::-1], left[:, ::-1], right[:, ::-1]
        cut = round(w * (1 - ease(t)))
        parallax = round((w - cut) * 0.13)
        offset = round(cut * 0.22)
        dst[:, :cut] = left[:, parallax : parallax + cut]
        dst[:, cut:] = right[:, cut - offset : w - offset]
        band = round(0.05 * w * math.sin(t * math.pi))
        dst[:, max(0, cut - band) : cut] = (121, 95, 202)[j]
        dst[:, max(0, cut - band) : max(0, cut - round(band * 0.86))] = (224, 125, 130)[j]
    return out


def detail(frame, pos, width, amount, wide):
    # Comparisons and controls at opposite ends of a row need the entire width.
    scale_end = (W - 72) / width if wide else 2.06
    z = 1 + (scale_end - 1) * amount
    tx = 960 - (pos[0] - 0.5) * max(0, width - W / scale_end - 32)
    ty = 576 + (pos[1] - 0.5) * max(0, 816 - H / scale_end - 32)
    out = np.empty_like(frame)
    for src, dst in zip(planes(frame), planes(out)):
        scale = dst.shape[1] / W
        m = np.array(
            [
                [z, 0, scale * (960 * (1 - z) + z * (tx - 960) * amount)],
                [0, z, scale * (540 * (1 - z) + z * (540 - ty) * amount)],
            ]
        )
        cv2.warpAffine(src, m, (dst.shape[1], dst.shape[0]), dst=dst, flags=cv2.INTER_LINEAR)
    return out


def ticket(frames, index, t):
    before, after = frames[4 + index : 6 + index]
    if t >= 1:
        return after
    out = before.copy()
    f = t - 1
    height = round(680 * (-(2.65 * f + 1.65) * f * f))
    for dst, start, end in zip(planes(out), planes(before), planes(after)):
        unit = W // dst.shape[1]
        shift = height // unit
        y0, y1 = 400 // unit, min(988 // unit, 986 // unit - shift)
        x0, x1 = (32 + index * 588) // unit, (706 + index * 588) // unit
        if y1 <= y0:
            continue
        delta = cv2.subtract(end[y0:y1, x0:x1], start[y0:y1, x0:x1], dtype=cv2.CV_16S)
        patch = dst[y0 + shift : y1 + shift, x0:x1]
        cv2.add(patch, delta, dst=patch, dtype=cv2.CV_8U)
    return out


class Film:
    def __init__(self, ep, cache, starts):
        self.n = int(ep['number'])
        self.starts = starts
        self.frames = decode(['-i', str(cache / 'scene-%02d.png'), '-vf', 'scale=out_color_matrix=bt709'])
        assert len(self.frames) == 10
        self.widths = []
        for name in ['a', 'b']:
            path = ROOT / 'ui' / f'{self.n:02}-{name}.png'
            h, w = cv2.imread(str(path)).shape[:2]
            self.widths.append(min(1660, 816 * w / h))

    def frame(self, n):
        # The right half of the cover is the actual rendered WebGPU video.
        section = bisect_right(self.starts, n) - 1
        start, stop = self.starts[section : section + 2]
        i = (0, 1, 2, 3, 4, 8, 9)[section]
        out = self.frames[i]
        if section == 0:
            out = out.copy()
            for dst, src in zip(planes(out), planes(loop()[n % 240])):
                dst[:, dst.shape[1] // 2 :] = src
        if section in (1, 5):
            slot = int(section == 5)
            progress = (n - start) / (stop - start)
            t = min(1, (progress - 0.24) * (stop - start) / 36, (0.84 - progress) * (stop - start) / 36)
            if t > 0:
                wide = self.n in ({2, 14, 15, 17, 21} if slot == 0 else {3, 11, 14, 15, 16, 21})
                out = detail(out, FOCUS[self.n - 1][slot], self.widths[slot], ease(t), wide)
        if section == 4:
            rel = n - start
            idx = min(2, rel // 34)
            out = ticket(self.frames, idx, (rel - idx * 34) / 24)
        if stop - n <= SWIPE and section < 6:
            return wipe(
                out,
                self.frames[(1, 2, 3, 4, 8, 9)[section]],
                (n - stop + SWIPE + 1) / (SWIPE + 1),
                section in [1, 4],
            )
        return out

    def timeline(self):
        # FFmpeg repeats stationary pictures at 30fps. Send moving frames only once.
        indices = set(range(self.starts[1] + 1))
        for a in self.starts[1:-1]:
            indices.update(range(a - SWIPE - 1, a + 2))
        for i in (1, 5):
            start, end = self.starts[i : i + 2]
            for position in (0.24, 0.84):
                tick = round(start + position * (end - start))
                indices.update(range(tick - 38, tick + 39))
        indices.update(range(self.starts[4], self.starts[4] + 96))
        indices.add(self.starts[-1] - 1)
        return sorted(indices)


def streams(path, starts):
    doc = json.loads(
        subprocess.check_output(
            [
                'ffprobe',
                '-v',
                'error',
                '-of',
                'json',
                '-show_chapters',
                '-show_entries',
                'format=duration:stream=codec_name,codec_type,width,height,r_frame_rate,nb_frames,color_space,channels',
                str(path),
            ]
        )
    )
    (video,) = [s for s in doc['streams'] if s['codec_type'] == 'video']
    (audio,) = [s for s in doc['streams'] if s['codec_type'] == 'audio']
    assert not any(s['codec_type'] == 'subtitle' for s in doc['streams'])
    assert (video['codec_name'], video['width'], video['height'], video['color_space']) == (
        'h264',
        W,
        H,
        'bt709',
    ), video
    assert video['r_frame_rate'] == '30/1' and int(video['nb_frames']) == starts[-1], video
    assert audio['codec_name'] == 'aac' and audio['channels'] == 2
    assert len(doc['chapters']) == 6
    assert all(abs(float(c['start_time']) - n / FPS) < 0.002 for c, n in zip(doc['chapters'], starts))
    assert abs(float(doc['format']['duration']) - starts[-1] / FPS) < 0.04
    return doc


def render(ep, cache, starts, music, encoder):
    folder = ep['folder']
    film = Film(ep, cache, starts)
    steps = film.timeline()
    duration = starts[-1] / FPS
    soundtrack(music, cache, duration)
    marks = [';FFMETADATA1', f'title=Zonzo · {ep["title"]}', 'artist=Zonzo', 'comment=' + CREDIT]
    for i, name in enumerate(ep['sections']):
        end = starts[i + 1] if i < 5 else starts[-1]
        marks += ['[CHAPTER]', 'TIMEBASE=1/30', f'START={starts[i]}', f'END={end}', f'title={name}']
    (cache / 'chapters.txt').write_text('\n'.join(marks) + '\n', encoding='utf8')
    expr = 'PTS' + ''.join(
        f'+{b-a-1}*gte(N,{j+1})' for j, (a, b) in enumerate(zip(steps, steps[1:])) if b > a + 1
    )
    vf = f"setpts='{expr}',fps={FPS},setparams=colorspace=bt709:color_trc=bt709:color_primaries=bt709"
    graph = (
        '[1:a]pan=stereo|c0=c0|c1=c0,apad=pad_dur=4[voice];'
        '[voice][2:a]amix=inputs=2:duration=shortest:normalize=0,'
        'alimiter=limit=0.86:attack=5:release=60:level=false:latency=1[mix]'
    )
    enc = ['-c:v', encoder, '-preset', 'veryfast']
    enc += (
        ['-global_quality', '17', '-pix_fmt', 'nv12']
        if encoder == 'h264_qsv'
        else ['-crf', '16', '-threads', '4']
    )
    temp = cache / 'master.mp4'
    cmd = FF + [
        '-progress',
        str(cache / 'progress.txt'),
        '-f',
        'rawvideo',
        '-s',
        '1920x1080',
        '-pix_fmt',
        'yuv420p',
        '-r',
        '30',
        '-i',
        '-',
        '-i',
        str(folder / (folder.name + '.mp3')),
        '-f',
        'f32le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        str(cache / 'music.f32'),
        '-f',
        'ffmetadata',
        '-i',
        str(cache / 'chapters.txt'),
        '-map_metadata',
        '3',
        '-map_chapters',
        '3',
        '-filter_complex',
        graph,
        '-map',
        '0:v',
        '-map',
        '[mix]',
        '-vf',
        vf,
        *enc,
        '-g',
        '120',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-t',
        f'{duration:.6f}',
        '-movflags',
        '+faststart',
        str(temp),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for index in steps:
            proc.stdin.write(film.frame(index))
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError(f'{encoder} failed for {folder}')
    streams(temp, starts)
    temp.replace(folder / (folder.name + '.mp4'))
    print(f'{duration:.2f}s · {starts[-1]} frames', flush=True)


def rms(array):
    return float(np.sqrt(np.mean(array**2)))


def audio(path, channels):
    return np.frombuffer(
        subprocess.check_output(
            FF + ['-i', str(path), '-vn', '-ac', str(channels), '-ar', '48000', '-f', 'f32le', '-']
        ),
        dtype='<f4',
    ).reshape(-1, channels)


def residual(actual, expected):
    # The AAC encoder reshapes high frequencies. Also compare 8-sample averages
    # for sensitivity to the quieter music under the dominant spoken signal.
    signal = actual - expected
    assert rms(signal) < 0.24 * rms(expected)
    return signal[: len(signal) // 8 * 8].reshape(-1, 8, 2).mean(axis=1)


def verify(ep, cache, starts, music):
    folder = ep['folder']
    movie = folder / (folder.name + '.mp4')
    report = streams(movie, starts)
    assert [c['tags']['title'] for c in report['chapters']] == ep['sections']
    voice = audio(folder / (folder.name + '.mp3'), 1)
    delivered = audio(movie, 2)
    samples = starts[-1] * 1600
    assert abs(len(delivered) - samples) < 2048
    assert abs(len(voice) / 48000 - (samples / 48000 - 3)) < 0.02
    soundtrack(music, cache, samples / 48000)
    score = np.fromfile(cache / 'music.f32', dtype='<f4').reshape(-1, 2)
    # Compare decoded stereo audio to the actual narration and the sample-accurate
    # music edit. Test both the music alone and the voice + music in every part.
    align = []
    for lo, hi in [(0, 1.5), (len(voice) / 48000 + 0.06, samples / 48000 - 0.08)]:
        a, b = round(lo * 48000), round(hi * 48000)
        err = rms(residual(delivered[a:b], score[a:b])) / rms(score[a:b])
        assert err < 0.13, err
    for para in json.loads(read(folder / 'timings.json'))['paragraphs']:
        a, b = round(para['start'] * 48000), round(para['end'] * 48000)
        v, m = voice[a:b], score[a:b]
        diff = residual(delivered[a:b], v + m)
        ratio = 20 * math.log10(rms(v) / rms(m))
        assert rms(v) > 0.02 and rms(m) > 0.001 and ratio > 9, (rms(v), rms(m), ratio)
        assert rms(diff) < rms(m) * 0.38 and rms(diff) < rms(v) * 0.065, rms(diff)
        align.append(dict(voiceOverMusicDb=round(ratio, 1), mixError=round(rms(diff), 6)))
        # When clips are present, verify the actual provider, voice and full text.
        receipt = (cache / para['source']).with_suffix('.json')
        if receipt.exists():
            meta = json.loads(read(receipt))
            assert meta == dict(
                engine='@huggingface/transformers',
                voice='af_heart',
                speed=0.98,
                text=generate.spoken(para['text']),
            ), meta
    assert np.max(np.abs(delivered)) < 1
    report['sound'] = align
    # Decode the entire file with error detection, sampling settled screens,
    # halfway through every swipe, the 3D loop, both close-ups and ticket motion.
    film = Film(ep, cache, starts)
    samples = [
        17,
        60,
        104,
        starts[1] + 25,
        starts[2] + 40,
        starts[3] + 40,
        starts[4] + 13,
        starts[4] + 47,
        starts[4] + 81,
        starts[4] + 125,
        starts[5] + 25,
        starts[6] + 20,
    ]
    samples += [(starts[i] + starts[i + 1]) // 2 for i in (1, 5)]
    samples += [i - SWIPE // 2 for i in starts[1:-1]]
    points = sorted(set(samples))
    select = '+'.join(f'eq(n,{i})' for i in points)
    decoded = decode(
        [
            '-xerror',
            '-threads',
            '3',
            '-i',
            str(movie),
            '-vf',
            f"select='{select}'",
            '-fps_mode',
            'passthrough',
        ]
    )
    assert len(decoded) == len(points)
    errors = []
    for i, frame in zip(points, decoded):
        expected = film.frame(i)
        difference = cv2.absdiff(expected, frame)
        # Check luma and both chroma planes, including the lower part of the screen.
        means = [round(cv2.mean(a)[0], 3) for a in planes(difference)]
        worst_band = cv2.mean(difference[915:1080])[0]
        assert max(means) < 2.5 and worst_band < 3, (i, means, worst_band)
        errors.append(dict(frame=i, meanAbsoluteError=means))
    report['frames'] = errors
    report['sha256'] = hashlib.sha256(movie.read_bytes()).hexdigest()
    (cache / 'qa.json').write_text(json.dumps(report, indent=2), encoding='utf8')
    print('Verified', len(errors), 'pictures, music, voice, chapters, and streams', flush=True)

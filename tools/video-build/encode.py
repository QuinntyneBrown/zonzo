"""Encode the Zonzo master with integrated subtitles, music and navigable chapters."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def seconds(timestamp):
    h, m, s = timestamp.replace(',', '.').split(':')
    return int(h)*3600 + int(m)*60 + float(s)


def ass_time(t):
    mins, sec = divmod(round(t*100), 6000)
    return f'0:{mins:02}:{sec/100:05.2f}'


def subtitles(cache, folder, timing):
    # libass cannot read the browser's variable WOFF2 directly.
    fonts = cache / 'ass-assets'
    fonts.mkdir(exist_ok=True)
    with TTFont(folder / 'demo/brand/inter.woff2') as font:
        inter = instantiateVariableFont(font, {'wght': 600})
        inter.flavor = None
        inter.save(fonts / 'Inter.ttf')
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Inter,54,&H00ECF2F5,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events, words = [], []
    end = 0
    source = (folder/(folder.name+'.srt')).read_text(encoding='utf8')
    for block in source.strip().split('\n\n'):
        _, stamps, *lines = block.splitlines()
        start, stop = map(seconds, stamps.split(' --> '))
        assert start >= end and 1 < stop-start <= 6.01 and 0 < len(lines) <= 2
        assert max(map(len, lines)) <= 48
        words.extend(lines)
        end = stop
        label = r'{\pos(960,1006)}' + r'\N'.join(lines)
        events.append(f'Dialogue: 0,{ass_time(start)},{ass_time(stop)},Default,,0,0,0,,{label}')
    assert ' '.join(words) == ' '.join(p['text'] for p in timing['paragraphs'])
    assert abs(timing['duration']-end) < .6
    (cache/'subs.ass').write_text(header + '\n'.join(events)+'\n', encoding='utf8')


def soundtrack(music, cache, duration):
    # This edit uses two matching passages of the credited score, 112 s apart.
    expected = '944f7e5fbf26e0324d88df6919920efd3675a9e7738d5a523f7e8cc772187e1e'
    if hashlib.sha256(music.read_bytes()).hexdigest() != expected:
        raise ValueError('The loop is timed for Pixabay 293286. See the video README.')
    rate = 48000
    pcm = subprocess.check_output(['ffmpeg','-v','error','-i',str(music),'-ac','2',
                                   '-ar',str(rate),'-f','f32le','-'])
    song = np.frombuffer(pcm, dtype='<f4').reshape(-1,2)
    loop = song[16*rate:128*rate].copy()
    ramp = np.linspace(0,1,rate)[:,None]
    loop[:rate] = loop[:rate]*ramp + song[128*rate:129*rate]*(1-ramp)
    with (cache/'music.f32').open('wb') as out:
        for sec in range(int(duration)+1):
            first = (sec%112)*rate
            t = sec + np.arange(rate)/rate
            # Bring up the score in the opening and the three-second outro.
            gain = np.interp(t, [0, .12, .89, 1.58, duration-3.3, duration-2.6,
                                  duration-1.72, duration-.02], [0,.31,.31,.073,.073,.31,.31,0])
            (loop[first:first+rate]*gain[:,None]).astype('<f4').tofile(out)


def encode(folder, cache, scenes, timing, music):
    if not music:
        raise ValueError('Supply the Pixabay track with --music')
    duration = scenes[-1]['end'] / 25
    subtitles(cache, folder, timing)
    soundtrack(music, cache, duration)
    marks = [';FFMETADATA1', 'title=Zonzo — A Saturday in Toronto',
             'artist=Zonzo', 'comment=Music by RoyaltyFreeBeats from Pixabay, track 293286.']
    chapters = [next(s['start']*40 for s in scenes if s['part'] == i)
                for i in range(len(timing['sections']))] + [round(1000*duration)]
    for i,name in enumerate(timing['sections']):
        marks += ['[CHAPTER]', 'TIMEBASE=1/1000', f'START={chapters[i]}',
                  f'END={chapters[i+1]}', f'title={name}']
    (cache/'chapters.txt').write_text('\n'.join(marks)+'\n', encoding='utf8')
    graph = ('[1:a]pan=stereo|c0=c0|c1=c0,apad=pad_dur=4[voice];'
             '[voice][2:a]amix=inputs=2:duration=shortest:normalize=0,'
             'alimiter=limit=0.86:attack=5:release=60:level=false:latency=1[a]')
    video = (f'fps=25,ass={cache.as_posix()}/subs.ass:fontsdir={cache.as_posix()}/ass-assets,'
             f'fade=t=out:st={duration-1:.2f}:d=1,scale=out_color_matrix=bt709,format=yuv420p')
    # Stage the new master until FFmpeg finishes and the streams, duration
    # and chapters are verified. A cancelled render keeps the existing video.
    out = cache / 'master.mp4'
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','warning','-stats_period','10',
                    '-progress',str(cache/'encode.log'),'-f','concat','-i',str(cache/'images.txt'),
                    '-i',str(folder/(folder.name+'.mp3')), '-f','f32le','-ar','48000','-ac','2',
                    '-i',str(cache/'music.f32'),'-f','ffmetadata','-i',str(cache/'chapters.txt'),
                    '-filter_complex',graph,'-map','0:v','-map','[a]','-map_chapters','3',
                    '-map_metadata','3','-vf',video,'-c:v','libx264','-crf','17',
                    '-preset','veryfast','-tune','stillimage','-g','100','-colorspace','bt709',
                    '-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k',
                    '-t',f'{duration:.2f}','-movflags','+faststart',str(out)], check=True)
    probe = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_chapters', '-show_entries',
        'format=duration:stream=codec_name,width,height', str(out)]))
    assert abs(float(probe['format']['duration']) - duration) < .05
    assert len(probe['chapters']) == len(timing['sections'])
    assert any(s['codec_name'] == 'aac' for s in probe['streams'])
    assert any(s['codec_name'] == 'h264' and s['width'] == 1920 and s['height'] == 1080
               for s in probe['streams'])
    out.replace(folder / (folder.name + '-1080p.mp4'))

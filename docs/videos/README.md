# Zonzo videos

## [02 · Zonzo in Google Chrome](02-zonzo-live/README.md)

[Watch the live recording](02-zonzo-live/Zonzo-live.mp4) · [Screen only](02-zonzo-live/Zonzo-screen-only.mp4) · [See the installed library](02-zonzo-live/installed.png)

Follow a live blogTO scan through bookmarks, filtering, exports, cleanup and Chrome's on-device summaries. Both 1080p cuts have 14 chapters and no captions.

## Main extension · 24 journeys

[Browse all films and scripts](journeys/README.md) · [Open the local player](journeys/index.html) · [Production and checks](journeys/BUILD.md)

These caption-free explainers follow [the journey list](../journeys.md). Each one shows the extension in Chromium, its implementation and a relevant design diagram. Jump to a chapter or open the four original screenshots in the player.

The older teaching demo below uses its own extension, captions and build process.

## [01 · A Saturday in Toronto](01-zonzo-weekend/README.md)

[**Watch the video**](01-zonzo-weekend/01-zonzo-weekend-1080p.mp4) · [Load the demo](01-zonzo-weekend/README.md#follow-along) · [Local testing checklist](01-zonzo-weekend/README.md#what-can-i-skip-for-a-local-build) · [Transcript](01-zonzo-weekend/script.md)

A 7:38, 1080p walkthrough of a Chrome extension that turns three fictional Toronto listings into an $18 rainy-day plan. The film includes English captions, seven chapter markers and a three-second music outro. The standalone MP3 is narration only.

## Production notes

- **Voice** — Kokoro Heart (`af_heart`, speed 0.98). The first paragraph uses the hosted [Hugging Face Space API](https://huggingface.co/spaces/hysts-mcp/Kokoro-TTS). After the service returned errors, the remaining paragraphs were synthesized with the [Hugging Face Transformers.js API](https://huggingface.co/docs/transformers.js/) using the same voice and the full-precision [Kokoro-82M model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) retrieved through the Hub API. This toolchain is independent of Zonzo’s on-device Chrome Prompt API.
- **Music** — “Blije Soca Instrumentale Muziek Up-tempo Energieke Zomerse Beat” by [RoyaltyFreeBeats on Pixabay](https://pixabay.com/music/upbeat-blije-soca-instrumentale-muziek-up-tempo-energieke-zomerse-beat-293286/), track 293286. The edit loops a matched 112-second section and lowers the music under the voice. The [Pixabay Content License](https://pixabay.com/service/license-summary/) applies to the track. Only the mixed video includes the music. The artist registered the track with Content ID, so retain the Pixabay license certificate if you plan to post the video.
- **Visuals** — Original illustrations and screenshots of the teaching extension in an isolated Chromium profile. Open [slides.html](01-zonzo-weekend/slides.html) locally and use arrow keys, Home, End or `?slide=7` for navigation. Screenshots use the fictional sample. The AI response is simulated and labeled.
- **Timing** — [timings.json](01-zonzo-weekend/timings.json) records measured paragraph boundaries, scene cues and sentence timing. A local Whisper pass aligns the transcript. The SRT and burned-in captions retain the script wording.

## Rebuild the film

Run commands from the repository root in PowerShell. For a visual rebuild, reuse the MP3, SRT, timings and credited music. Use Python 3.12, Chrome, Playwright, NumPy, FontTools and FFmpeg with libx264, libass and AAC. The deck and demo share the [Zonzo logo variants and bundled fonts](01-zonzo-weekend/demo/brand/). Slides use Inter and JetBrains Mono. The renderer creates a temporary Inter Semibold font for the burned-in captions in the ignored cache.

```powershell
python -m pip install playwright numpy "fonttools[woff]"
python -m playwright install chromium
$lesson = 'docs/videos/01-zonzo-weekend'
python tools/video-build/test_demo.py
python tools/video-build/render.py $lesson --check
python tools/video-build/render.py $lesson --slides-only
```

Review the PNGs in `.cache/01-zonzo-weekend/`. To refresh the six browser captures after editing the demo, run `python tools/video-build/test_demo.py --capture`. The test simulates the toolbar handoff and the language model. For an end-to-end check, follow the [real toolbar steps](01-zonzo-weekend/README.md#follow-along) using an isolated Chrome profile.

Download the credited track from its Pixabay page into `.cache/soca/293286.mp3`. The mixer checks the source SHA-256 because the loop points are specific to this recording. Never include the standalone music file in a release.

```powershell
python tools/video-build/render.py $lesson --music .cache/soca/293286.mp3
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height -show_chapters "$lesson/01-zonzo-weekend-1080p.mp4"
```

The render includes 28 scenes. Reuse existing scene frames with `--encode-only` only when the slides and their timings are unchanged.

## Change the narration

Install Node 24 and FFmpeg with the Whisper filter for this step. The generator reads plain paragraphs separated by blank lines. Every scene after the title has one unique paragraph-opening cue in the transcript. The numbered reveals in each scene follow the paragraph’s sentences, starting at zero.

```powershell
$lesson = 'docs/videos/01-zonzo-weekend'
npm ci --prefix tools/video-audio
python -m pip install huggingface_hub
python tools/video-audio/generate.py $lesson --dry-run
python tools/video-audio/generate.py $lesson --engine hybrid
python -c "from huggingface_hub import hf_hub_download; hf_hub_download('ggerganov/whisper.cpp','ggml-base.en.bin',local_dir='.cache/zonzo')"
python tools/video-build/captions.py $lesson
```

The hybrid mode sends only the opening paragraph to the public voice Space. Use `--engine local` to synthesize everything with Transformers.js if the Space is unavailable. Use `--engine space` for hosted speech throughout when the service has capacity. Review the reported transcription differences, then repeat the visual checks and full render. Recheck chapter times in the guide after script edits. All raw voice clips, model weights, music and intermediate frames stay under the ignored `.cache/` directory.

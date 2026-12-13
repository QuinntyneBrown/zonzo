# Build the Zonzo journeys

[Open the player](index.html) · [Browse the MP4s](README.md) · [Journey inventory](../../journeys.md)

Open `index.html` directly in desktop Chrome. The player reads local files and makes no network calls. Select a chapter to seek, or select a screenshot to open the gallery. Use the arrow keys to move between shots and Escape to close. In an individual slide deck, use the arrow keys, Home, End, swipe, or add `?slide=4` to the file URL.

## What the films show

The numbered folders follow the 24 rows in [journeys.md](../../journeys.md). The scripts describe the main extension in `dist/`. The separate teaching demo in `01-zonzo-weekend` has different behavior.

Each movie starts with a 3D mark and Toronto tickets, then shows a browser action, its detailed design, a TypeScript excerpt, a three-step explanation, and the result. The two UI scenes include a close-up of the relevant part of the screen. The MP4s use H.264 at 1920 × 1080 and 30 fps, six chapter markers, and AAC stereo. They have no burned-in captions or subtitle streams. Each script remains available as a separate text file.

- **Browser.** The [capture tool](../../../tools/video-build/journey-capture.mjs) loads the real extension in temporary Chromium profiles. It supplies fictional pages, a fixed Toronto date and simulated Prompt API responses. Some library examples start with seeded records. Toolbar and side-panel screenshots are placed beside their corresponding source pages. The restart, keyboard, CSV and storage quota cases exercise the browser behavior directly.
- **Code and design.** The [source capture tool](../../../tools/video-build/journey-sources.mjs) renders exact TypeScript excerpts with syntax highlighting and captures a selected passage of each design alongside a magnified region of its diagram. [The source index](sources/index.json) records the original paths, line numbers, highlights and image regions. Follow the links in each viewing guide for the complete diagram.
- **Motion.** The [WebGPU scene](motion/index.html) shades the extruded mark and tickets in WGSL. It uses the Night, Paper and Ember colors and the ticket artwork from the extension. The interactive decks run this scene live and can fall back to the included movie. The film renderer reuses the 240-frame loop captured at twice the output dimensions. It adds the camera moves, ticket reveals and swipes before encoding.
- **Voice.** [Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) runs locally through Hugging Face Transformers.js, using Heart (`af_heart`, speed 0.98). Each chapter starts on a measured narration cue. The standalone MP3 contains only narration. This model has no role in the Chrome extension.
- **Music.** “Blije Soca Instrumentale Muziek Up-tempo Energieke Zomerse Beat” by [RoyaltyFreeBeats on Pixabay](https://pixabay.com/music/upbeat-blije-soca-instrumentale-muziek-up-tempo-energieke-zomerse-beat-293286/), track 293286. The mix uses the project’s existing edit, with the instrumental lowered under speech and a three-second outro. The [Pixabay Content License](https://pixabay.com/service/license-summary/) applies. The track is registered with Content ID. Keep the license certificate if you intend to publish the movies.

## Rebuild from the repository root

Use Node 24, Python 3.12, FFmpeg and ffprobe. FFmpeg needs AAC and either libx264 or Intel Quick Sync. The capture tools use Playwright Chromium and the player test uses desktop Chrome.

```powershell
npm ci
npm ci --prefix tools/video-audio
npx playwright install chromium --no-shell
npm run build
python -m pip install playwright numpy fonttools opencv-python-headless huggingface_hub
python -m playwright install chromium
```

To refresh the browser and technical screenshots, run the following commands. If the TypeScript or diagrams have changed, check the ranges and crops in `journey-sources.mjs` and the camera targets in `journey_video.py` against the new captures.

```powershell
node tools/video-build/journey-capture.mjs
node tools/video-build/journey-sources.mjs
```

The WebGPU render is shared. Reuse `motion/intro.mp4` unless the opening or brand changes. To regenerate it on a machine with hardware WebGPU, run `node tools/video-build/journey-motion.mjs`. The script checks the branded geometry, loop endpoints and output and writes `.cache/journey-motion/audit.json`.

Edit each `script.md` for the spoken text and chapter headings. The six sections have one paragraph each. The three label and value pairs on the ticket slide live in `flow.json`. The other per-episode files are generated. Use the existing MP3s and timings for a visual rebuild, or run the audio command after script changes. The voice generator downloads the pinned model on first use.

```powershell
python tools/video-build/journeys.py audio
python tools/video-build/journeys.py check
python tools/video-build/journeys.py slides
```

The slides command writes the decks, posters and intermediate frames. Review the PNGs in `.cache/<episode-folder>/` before encoding. Download the credited recording to `.cache/soca/293286.mp3`. The mixer checks its SHA-256. Keep the standalone music, models, voice clips and intermediate renders under `.cache/`.

```powershell
python tools/video-build/journeys.py render
python tools/video-build/journeys.py verify
python tools/video-build/journeys.py index
node tools/video-build/journey-player-test.mjs
python tools/video-build/pack-journeys.py
```

For one episode, add its number after the mode, for example `python tools/video-build/journeys.py render 3 --encoder h264_qsv`. The supplied movies used this hardware encoder. The default is libx264. Rerun `index` after timing changes to refresh the viewing guides and the local player catalog.

Verification decodes each complete movie, checks the streams and chapter times, compares 20 sampled frames with their source compositions, and tests the stereo mix against the music and voice in every chapter. Per-film reports are saved to `.cache/<episode-folder>/qa.json`. The optional packaging command verifies the MP4 hashes and archive integrity, then writes `.cache/Zonzo-Journeys.zip`. Extract that archive and open its top-level `index.html` for a portable player.

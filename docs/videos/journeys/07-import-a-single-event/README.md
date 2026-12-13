# 07 · Import a single event

[Play the MP4](07-import-a-single-event.mp4) · [Open in the viewer](../index.html#07) · [Slides](slides.html) · [Narration](07-import-a-single-event.mp3) · [Transcript](script.md)

Already found the market you want? You can bring just that event into Zonzo.

Scan a blogTO detail page to capture an individual event. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:21 | Open Spring Market | [Starting screen](../ui/07-a.png) |
| 0:21–0:36 | Reading a detail page | [Design](../sources/07-design.png) |
| 0:36–0:50 | One source address | [Source](../sources/07-code.png) |
| 0:50–1:05 | What the parser keeps | [Steps](slides.html#5) |
| 1:05–1:20 | A single new card | [Result](../ui/07-b.png) |

## Follow the result

Page (One event) → Fields (Date and venue) → Record (Original text)

Spring Market now has its own card. You can bookmark it immediately. To add a short description and tags with Chrome’s on-device model, keep the card visible and choose Summarize.

## Trace the implementation

- [TypeScript lines 118–127](../../../../src/scraping.ts#L118-L127) in `src/scraping.ts`
- [Detailed design](../../../../docs/detailed-designs/scraping/extract-event-details/README.md#L13) and [complete diagram](../../../../docs/detailed-designs/scraping/extract-event-details/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 07
```

# 01 · Discover Toronto events

[Play the MP4](01-discover-toronto-events.mp4) · [Open in the viewer](../index.html#01) · [Slides](slides.html) · [Narration](01-discover-toronto-events.mp3) · [Transcript](script.md)

What happens between clicking Scan events and seeing your first Toronto listings in Zonzo?

Scan a blogTO page for up to 100 unique events. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:08 | Introduction | [Opening](../motion/index.html) |
| 0:08–0:21 | Start on blogTO | [Starting screen](../ui/01-a.png) |
| 0:21–0:35 | A scan inside Chrome | [Design](../sources/01-design.png) |
| 0:35–0:47 | Check the active tab | [Source](../sources/01-code.png) |
| 0:47–1:03 | From page to library | [Steps](slides.html#5) |
| 1:03–1:22 | Three events in Zonzo | [Result](../ui/01-b.png) |

## Follow the result

Page (Rendered cards) → Parser (Unique links) → Library (Up to 100)

In this fictional example, we found three events. Chrome stores the originals locally. See the pending badges? Choose Summarize if you want Chrome’s on-device model to add a sentence and a category to each visible card.

## Trace the implementation

- [TypeScript lines 21–25](../../../../src/worker.ts#L21-L25) in `src/worker.ts`
- [Detailed design](../../../../docs/detailed-designs/scraping/scrape-event-listings/README.md#L42) and [complete diagram](../../../../docs/detailed-designs/scraping/scrape-event-listings/diagrams/c4-container.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 01
```

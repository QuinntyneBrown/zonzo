# 16 · Retry missing summaries

[Play the MP4](16-retry-missing-summaries.mp4) · [Open in the viewer](../index.html#16) · [Slides](slides.html) · [Narration](16-retry-missing-summaries.mp3) · [Transcript](script.md)

You’ve got one summary and two gaps. Can Zonzo finish just the missing ones?

Run AI again for visible events that still need summaries. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:20 | Two events left | [Starting screen](../ui/16-a.png) |
| 0:20–0:34 | Retry a smaller batch | [Design](../sources/16-design.png) |
| 0:34–0:49 | Select pending records | [Source](../sources/16-code.png) |
| 0:49–1:03 | A second chance | [Steps](slides.html#5) |
| 1:03–1:21 | All three processed | [Result](../ui/16-b.png) |

## Follow the result

Library (3 events) → Already done (1 summary) → Retry (2 events)

In this simulated run, both remaining replies passed validation. All three cards now show summaries, so the button disappears. If yours still shows a number, look for an unavailable badge on the remaining cards.

## Trace the implementation

- [TypeScript lines 83–88](../../../../src/processing.ts#L83-L88) in `src/processing.ts`
- [Detailed design](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/README.md#L16) and [complete diagram](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 16
```

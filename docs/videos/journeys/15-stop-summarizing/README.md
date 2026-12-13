# 15 · Stop summarizing

[Play the MP4](15-stop-summarizing.mp4) · [Open in the viewer](../index.html#15) · [Slides](slides.html) · [Narration](15-stop-summarizing.mp3) · [Transcript](script.md)

One summary is ready, but you have to go. What happens if you stop now?

Cancel processing without losing completed summaries or original listings. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:20 | One summary finished | [Starting screen](../ui/15-a.png) |
| 0:20–0:38 | One write per event | [Design](../sources/15-design.png) |
| 0:38–0:52 | Release the session | [Source](../sources/15-code.png) |
| 0:52–1:06 | What cancellation keeps | [Steps](slides.html#5) |
| 1:06–1:24 | Resume when ready | [Result](../ui/15-b.png) |

## Follow the result

Finished (1 saved) → In progress (Cancel) → Remaining (2 pending)

Check the cancellation message and the number beside Summarize. In this example, two visible cards still need attention. Next time you select that button, Zonzo can skip the card that already has a summary.

## Trace the implementation

- [TypeScript lines 65–76](../../../../src/ai.ts#L65-L76) in `src/ai.ts`
- [Detailed design](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/README.md#L14) and [complete diagram](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/diagrams/sequence-structure-events.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 15
```

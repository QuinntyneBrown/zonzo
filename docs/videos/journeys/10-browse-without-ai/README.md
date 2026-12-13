# 10 · Browse without AI

[Play the MP4](10-browse-without-ai.mp4) · [Open in the viewer](../index.html#10) · [Slides](slides.html) · [Narration](10-browse-without-ai.mp3) · [Transcript](script.md)

Chrome can’t run the model today. Can you still find a show with Zonzo?

Read original listings when AI is unavailable or summarization fails. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | When AI is unavailable | [Starting screen](../ui/10-a.png) |
| 0:19–0:34 | Two independent jobs | [Design](../sources/10-design.png) |
| 0:34–0:49 | Choose the description | [Source](../sources/10-code.png) |
| 0:49–1:03 | The original stays useful | [Steps](slides.html#5) |
| 1:03–1:21 | Find jazz by hand | [Result](../ui/10-b.png) |

## Follow the result

Page (Original text) → Storage (Local copy) → Card (Readable now)

Here, typing jazz brings back Jazz Night without generating a single sentence. You can save the event, check the original site or export your results. If the model becomes available later, you can summarize then.

## Trace the implementation

- [TypeScript lines 61–67](../../../../src/card.ts#L61-L67) in `src/card.ts`
- [Detailed design](../../../../docs/detailed-designs/ai-processing/check-prompt-api-availability/README.md#L26) and [complete diagram](../../../../docs/detailed-designs/ai-processing/check-prompt-api-availability/diagrams/sequence-check-availability.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 10
```

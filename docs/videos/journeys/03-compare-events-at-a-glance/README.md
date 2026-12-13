# 03 · Compare events at a glance

[Play the MP4](03-compare-events-at-a-glance.mp4) · [Open in the viewer](../index.html#03) · [Slides](slides.html) · [Narration](03-compare-events-at-a-glance.mp3) · [Transcript](script.md)

Which of these three events is free, and what would you actually do there?

Use on-device AI to summarize events, categorize them, and identify free admission. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | Choose the visible events | [Starting screen](../ui/03-a.png) |
| 0:19–0:35 | One event per session | [Design](../sources/03-design.png) |
| 0:35–0:47 | A structured reply | [Source](../sources/03-code.png) |
| 0:47–1:00 | What Chrome returns | [Steps](slides.html#5) |
| 1:00–1:17 | Compare the cards | [Result](../ui/03-b.png) |

## Follow the result

Input (Listing facts) → Model (One sentence) → Checks (Five fields)

These sample replies are simulated. Compare the new category and price on Jazz Night with Paint Night. You can spot the free show quickly. Follow a title to check the actual terms before heading out.

## Trace the implementation

- [TypeScript lines 13–19](../../../../src/ai-prompt.ts#L13-L19) in `src/ai-prompt.ts`
- [Detailed design](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/README.md#L40) and [complete diagram](../../../../docs/detailed-designs/ai-processing/structure-and-summarize-events/diagrams/c4-container.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 03
```

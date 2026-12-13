# 18 · Start from an unsupported page

[Play the MP4](18-start-from-an-unsupported-page.mp4) · [Open in the viewer](../index.html#18) · [Slides](slides.html) · [Narration](18-start-from-an-unsupported-page.mp3) · [Transcript](script.md)

Why is Scan events disabled on this page, and how do you turn it on?

Follow Zonzo’s link to blogTO Events and start a scan. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:21 | An unsupported page | [Starting screen](../ui/18-a.png) |
| 0:21–0:38 | A limited scan request | [Design](../sources/18-design.png) |
| 0:38–0:52 | Check the current site | [Source](../sources/18-code.png) |
| 0:52–1:06 | Back to a supported page | [Steps](slides.html#5) |
| 1:06–1:23 | Ready to scan | [Result](../ui/18-b.png) |

## Follow the result

Page (Unsupported) → Link (blogTO Events) → Toolbar (Ready to scan)

Look for Ready to scan blogTO. Now choose Scan events. The worker checks the tab again before reading it. AI is optional and only comes into play if you ask for summaries after import.

## Trace the implementation

- [TypeScript lines 28–37](../../../../src/scan.ts#L28-L37) in `src/scan.ts`
- [Detailed design](../../../../docs/detailed-designs/scraping/scrape-event-listings/README.md#L28) and [complete diagram](../../../../docs/detailed-designs/scraping/scrape-event-listings/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 18
```

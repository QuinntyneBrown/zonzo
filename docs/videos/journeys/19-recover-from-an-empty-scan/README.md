# 19 · Recover from an empty scan

[Play the MP4](19-recover-from-an-empty-scan.mp4) · [Open in the viewer](../index.html#19) · [Slides](slides.html) · [Narration](19-recover-from-an-empty-scan.mp3) · [Transcript](script.md)

Zonzo recognizes the site but finds zero events. What should you check before trying again?

Retry after listings load or choose another date on blogTO. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:08 | Introduction | [Opening](../motion/index.html) |
| 0:08–0:21 | A scan finds nothing | [Starting screen](../ui/19-a.png) |
| 0:21–0:35 | What the browser can see | [Design](../sources/19-design.png) |
| 0:35–0:49 | Read the scan report | [Source](../sources/19-code.png) |
| 0:49–1:04 | Choose when to retry | [Steps](slides.html#5) |
| 1:04–1:21 | A successful second scan | [Result](../ui/19-b.png) |

## Follow the result

Scan (0 events) → Page (Let it load) → Retry (3 events)

Our example now shows three events. Check the count and the titles before you start summarizing. If a page still returns nothing, try opening one event directly and scanning its detail page.

## Trace the implementation

- [TypeScript lines 10–17](../../../../src/scan.ts#L10-L17) in `src/scan.ts`
- [Detailed design](../../../../docs/detailed-designs/scraping/scrape-event-listings/README.md#L18) and [complete diagram](../../../../docs/detailed-designs/scraping/scrape-event-listings/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 19
```

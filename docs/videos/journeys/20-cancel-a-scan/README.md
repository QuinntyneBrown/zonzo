# 20 · Cancel a scan

[Play the MP4](20-cancel-a-scan.mp4) · [Open in the viewer](../index.html#20) · [Slides](slides.html) · [Narration](20-cancel-a-scan.mp3) · [Transcript](script.md)

Started a scan on the wrong date? You can stop it before import.

Stop an active scan before it imports any events. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | Stop a scan in progress | [Starting screen](../ui/20-a.png) |
| 0:19–0:34 | One connection per scan | [Design](../sources/20-design.png) |
| 0:34–0:48 | Disconnect and restore | [Source](../sources/20-code.png) |
| 0:48–1:02 | Where the import stops | [Steps](slides.html#5) |
| 1:02–1:18 | Scan controls restored | [Result](../ui/20-b.png) |

## Follow the result

Running (Scan active) → Cancel (Disconnect) → Import (No new cards)

Check for Scan cancelled. The library you had before the scan is still there. If results had already arrived and import had started, use the card’s delete control for anything you want to remove.

## Trace the implementation

- [TypeScript lines 51–61](../../../../src/scan.ts#L51-L61) in `src/scan.ts`
- [Detailed design](../../../../docs/detailed-designs/scraping/scrape-event-listings/README.md#L14) and [complete diagram](../../../../docs/detailed-designs/scraping/scrape-event-listings/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 20
```

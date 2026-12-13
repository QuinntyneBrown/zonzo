# 12 · Export events

[Play the MP4](12-export-events.mp4) · [Open in the viewer](../index.html#12) · [Slides](slides.html) · [Narration](12-export-events.mp3) · [Transcript](script.md)

How do you take a list of free outings from Zonzo into a spreadsheet?

Download filtered results or all bookmarks as CSV or JSON. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:21 | Choose what to export | [Starting screen](../ui/12-a.png) |
| 0:21–0:38 | From the feed to a file | [Design](../sources/12-design.png) |
| 0:38–0:53 | Two file formats | [Source](../sources/12-code.png) |
| 0:53–1:08 | A local download | [Steps](slides.html#5) |
| 1:08–1:25 | Check the export count | [Result](../ui/12-b.png) |

## Follow the result

Scope (2 free events) → Format (CSV) → Download (zonzo.csv)

Check the confirmation against your filtered count. Two events went into the download. Look for the Zonzo file in Chrome’s downloads. You can change filters now without changing what’s already in that file.

## Trace the implementation

- [TypeScript lines 17–31](../../../../src/exporter.ts#L17-L31) in `src/exporter.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L16) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 12
```

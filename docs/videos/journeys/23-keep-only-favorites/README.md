# 23 · Keep only favorites

[Play the MP4](23-keep-only-favorites.mp4) · [Open in the viewer](../index.html#23) · [Slides](slides.html) · [Narration](23-keep-only-favorites.mp3) · [Transcript](script.md)

Your weekend is sorted. How do you keep the favorite and clear the other options?

Clear all unsaved events while preserving every bookmark. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:21 | Keep the bookmarks | [Starting screen](../ui/23-a.png) |
| 0:21–0:35 | A library-wide action | [Design](../sources/23-design.png) |
| 0:35–0:49 | Select unsaved records | [Source](../sources/23-code.png) |
| 0:49–1:03 | The scope of clearing | [Steps](slides.html#5) |
| 1:03–1:20 | Only Jazz Night remains | [Result](../ui/23-b.png) |

## Follow the result

Review (3 events) → Clear (2 unsaved) → Keep (1 bookmark)

Jazz Night is the one card left. Check your Saved count against the library total with filters reset. For this example both counts are one, and the saved event still has its details.

## Trace the implementation

- [TypeScript lines 77–87](../../../../src/storage.ts#L77-L87) in `src/storage.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L25) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 23
```

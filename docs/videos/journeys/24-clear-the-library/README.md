# 24 · Clear the library

[Play the MP4](24-clear-the-library.mp4) · [Open in the viewer](../index.html#24) · [Slides](slides.html) · [Narration](24-clear-the-library.mp3) · [Transcript](script.md)

Ready to start over? Here’s exactly what clearing Zonzo’s library removes.

Delete all locally stored events and bookmarks after confirmation. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:23 | Before you clear everything | [Starting screen](../ui/24-a.png) |
| 0:23–0:35 | Local event storage | [Design](../sources/24-design.png) |
| 0:35–0:49 | The confirmation step | [Source](../sources/24-code.png) |
| 0:49–1:06 | What disappears | [Steps](slides.html#5) |
| 1:06–1:25 | A fresh library | [Result](../ui/24-b.png) |

## Follow the result

Before (All events) → Delete (Bookmarks too) → After (Empty library)

The welcome screen returns in place of the cards. To start again, open blogTO Events and use Zonzo in Chrome’s toolbar. A new scan can collect current listings, but you’ll need to bookmark your favorites again.

## Trace the implementation

- [TypeScript lines 56–61](../../../../src/actions.ts#L56-L61) in `src/actions.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L13) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 24
```

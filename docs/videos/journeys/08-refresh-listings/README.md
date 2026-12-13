# 08 · Refresh listings

[Play the MP4](08-refresh-listings.mp4) · [Open in the viewer](../index.html#08) · [Slides](slides.html) · [Narration](08-refresh-listings.mp3) · [Transcript](script.md)

Jazz Night just moved from six to eight. What happens to your bookmark?

Rescan updated events without creating duplicates or losing bookmarks. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | A change of showtime | [Starting screen](../ui/08-a.png) |
| 0:19–0:35 | Refreshing a stored event | [Design](../sources/08-design.png) |
| 0:35–0:50 | Match by source address | [Source](../sources/08-code.png) |
| 0:50–1:06 | What survives a refresh | [Steps](slides.html#5) |
| 1:06–1:22 | A later start, still saved | [Result](../ui/08-b.png) |

## Follow the result

Before (6 PM) → Rescan (Same link) → After (8 PM)

Now Jazz Night shows eight, and the bookmark is still there. The same link gave us one updated card. Choose Summarize again if you want a new description based on the revised listing.

## Trace the implementation

- [TypeScript lines 42–50](../../../../src/storage.ts#L42-L50) in `src/storage.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L24) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/sequence-save-manage.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 08
```

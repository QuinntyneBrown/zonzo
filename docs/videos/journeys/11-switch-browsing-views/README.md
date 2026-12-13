# 11 · Switch browsing views

[Play the MP4](11-switch-browsing-views.mp4) · [Open in the viewer](../index.html#11) · [Slides](slides.html) · [Narration](11-switch-browsing-views.mp3) · [Transcript](script.md)

How do you go from a quick scan to a full screen of events?

Browse the same library in a popup, side panel, or tab. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:05 | Introduction | [Opening](../motion/index.html) |
| 0:05–0:19 | Beside the source page | [Starting screen](../ui/11-a.png) |
| 0:19–0:31 | Three views of one feed | [Design](../sources/11-design.png) |
| 0:31–0:47 | Listen for changes | [Source](../sources/11-code.png) |
| 0:47–1:02 | Where to do each job | [Steps](slides.html#5) |
| 1:02–1:17 | The same library | [Result](../ui/11-b.png) |

## Follow the result

Popup (Quick scan) → Side panel (Alongside) → Full tab (More room)

Select Open full tab for a wider layout. The same events and bookmarks are waiting. If the result counts differ, compare the filters in each view before you scan again.

## Trace the implementation

- [TypeScript lines 40–50](../../../../src/main.ts#L40-L50) in `src/main.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/README.md#L26) and [complete diagram](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/diagrams/c4-context.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 11
```

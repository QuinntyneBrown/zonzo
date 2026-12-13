# 17 · Recover from empty results

[Play the MP4](17-recover-from-empty-results.mp4) · [Open in the viewer](../index.html#17) · [Slides](slides.html) · [Narration](17-recover-from-empty-results.mp3) · [Transcript](script.md)

An empty result can still mean you have a library full of events.

Reset active filters to see the entire library again. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | A combination with no match | [Starting screen](../ui/17-a.png) |
| 0:19–0:34 | Why cards disappear | [Design](../sources/17-design.png) |
| 0:34–0:47 | Reset the whole form | [Source](../sources/17-code.png) |
| 0:47–1:00 | Find the conflict | [Steps](slides.html#5) |
| 1:00–1:16 | The full feed returns | [Result](../ui/17-b.png) |

## Follow the result

Category (Music) → Cost (Paid) → Matches (0 of 3)

With a full reset, all three events are visible again. Your search text is gone, All dates includes past and undated events, and Saved is off. The actual bookmarks stay in place.

## Trace the implementation

- [TypeScript lines 58–70](../../../../src/feed.ts#L58-L70) in `src/feed.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/README.md#L13) and [complete diagram](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 17
```

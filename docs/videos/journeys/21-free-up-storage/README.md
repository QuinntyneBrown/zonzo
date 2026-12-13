# 21 · Free up storage

[Play the MP4](21-free-up-storage.mp4) · [Open in the viewer](../index.html#21) · [Slides](slides.html) · [Narration](21-free-up-storage.mp3) · [Transcript](script.md)

Chrome says your event storage is full. Which listings can Zonzo safely remove?

Remove past unsaved events when storage fills, keeping bookmarks intact. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:21 | The storage warning | [Starting screen](../ui/21-a.png) |
| 0:21–0:34 | A smaller library | [Design](../sources/21-design.png) |
| 0:34–0:48 | The pruning rule | [Source](../sources/21-code.png) |
| 0:48–1:00 | Events that stay | [Steps](slides.html#5) |
| 1:00–1:18 | Room to try again | [Result](../ui/21-b.png) |

## Follow the result

Past, unsaved (Remove) → Past, saved (Keep) → Upcoming (Keep)

Check the number removed, then retry the action that failed. Pruning doesn’t repeat it for you. If there’s nothing eligible, review individual cards or use Manage to consider clearing unsaved events across all dates.

## Trace the implementation

- [TypeScript lines 93–99](../../../../src/storage.ts#L93-L99) in `src/storage.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L55) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 21
```

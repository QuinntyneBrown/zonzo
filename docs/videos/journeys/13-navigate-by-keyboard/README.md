# 13 · Navigate by keyboard

[Play the MP4](13-navigate-by-keyboard.mp4) · [Open in the viewer](../index.html#13) · [Slides](slides.html) · [Narration](13-navigate-by-keyboard.mp3) · [Transcript](script.md)

Can you scan a page and save a favorite without touching the mouse?

Scan, filter, open, save, and manage events using only the keyboard. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:21 | Follow the focus ring | [Starting screen](../ui/13-a.png) |
| 0:21–0:38 | How the feed responds | [Design](../sources/13-design.png) |
| 0:38–0:53 | Return to the control | [Source](../sources/13-code.png) |
| 0:53–1:08 | Keyboard controls | [Steps](slides.html#5) |
| 1:08–1:25 | A saved card in focus | [Result](../ui/13-b.png) |

## Follow the result

Move (Tab) → Activate (Space) → Go back (Shift + Tab)

Here the bookmark is filled and the focus ring stays on the control. To manage the library, tab to Manage and press Enter. You can review export choices there and press Escape to close the dialog.

## Trace the implementation

- [TypeScript lines 109–115](../../../../src/feed.ts#L109-L115) in `src/feed.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/README.md#L28) and [complete diagram](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 13
```

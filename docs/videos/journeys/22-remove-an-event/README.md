# 22 · Remove an event

[Play the MP4](22-remove-an-event.mp4) · [Open in the viewer](../index.html#22) · [Slides](slides.html) · [Narration](22-remove-an-event.mp3) · [Transcript](script.md)

How do you remove just one event without losing the rest of your plans?

Delete one listing after confirming your choice. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:20 | Read the event name | [Starting screen](../ui/22-a.png) |
| 0:20–0:34 | One card in storage | [Design](../sources/22-design.png) |
| 0:34–0:47 | Wait for confirmation | [Source](../sources/22-code.png) |
| 0:47–1:02 | What gets deleted | [Steps](slides.html#5) |
| 1:02–1:18 | Two events remain | [Result](../ui/22-b.png) |

## Follow the result

Choose (Paint Night) → Confirm (Delete) → Keep (Other events)

Two sample events remain. If all you want to do is take something off your shortlist, toggle its bookmark instead. Deleting a card has no undo, though you can scan an available listing again.

## Trace the implementation

- [TypeScript lines 80–83](../../../../src/actions.ts#L80-L83) in `src/actions.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L14) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 22
```

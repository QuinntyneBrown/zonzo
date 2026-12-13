# 09 · Revisit your library

[Play the MP4](09-revisit-your-library.mp4) · [Open in the viewer](../index.html#09) · [Slides](slides.html) · [Narration](09-revisit-your-library.mp3) · [Transcript](script.md)

You closed Chrome yesterday. Do you have to find all those Toronto events again?

Reopen Chrome and browse previously collected events stored on this device. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:21 | Leave a bookmark | [Starting screen](../ui/09-a.png) |
| 0:21–0:35 | Inside this Chrome profile | [Design](../sources/09-design.png) |
| 0:35–0:49 | Reading the library | [Source](../sources/09-code.png) |
| 0:49–1:03 | What comes back | [Steps](slides.html#5) |
| 1:03–1:19 | Your picks return | [Result](../ui/09-b.png) |

## Follow the result

Close (End the visit) → Reopen (Same profile) → Restore (Local records)

Look for the filled bookmark on Jazz Night. Your saved pick came back with the library. If it’s been a few days, follow the title to check for changes. Reopening alone won’t refresh a showtime.

## Trace the implementation

- [TypeScript lines 22–29](../../../../src/storage.ts#L22-L29) in `src/storage.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L37) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 09
```

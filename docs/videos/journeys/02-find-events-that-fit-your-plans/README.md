# 02 · Find events that fit your plans

[Play the MP4](02-find-events-that-fit-your-plans.mp4) · [Open in the viewer](../index.html#02) · [Slides](slides.html) · [Narration](02-find-events-that-fit-your-plans.mp3) · [Transcript](script.md)

You’ve got Saturday free. Can you find live music in Kensington without paying a cover charge?

Combine date, neighborhood, category, and cost filters to narrow results. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:08 | Introduction | [Opening](../motion/index.html) |
| 0:08–0:22 | Four filters for Saturday | [Starting screen](../ui/02-a.png) |
| 0:22–0:35 | Inside the event feed | [Design](../sources/02-design.png) |
| 0:35–0:48 | Every filter must pass | [Source](../sources/02-code.png) |
| 0:48–1:05 | A free show nearby | [Steps](slides.html#5) |
| 1:05–1:20 | One match in Kensington | [Result](../ui/02-b.png) |

## Follow the result

Date (This Weekend) → Place (Kensington) → Match (Free music)

Jazz Night makes the cut. Our sample market is free too, but it fails the Music test. Try removing one filter at a time to see which outings each choice brings back.

## Trace the implementation

- [TypeScript lines 83–95](../../../../src/query.ts#L83-L95) in `src/query.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/README.md#L53) and [complete diagram](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 02
```

# 05 · Search your library

[Play the MP4](05-search-your-library.mp4) · [Open in the viewer](../index.html#05) · [Slides](slides.html) · [Narration](05-search-your-library.mp3) · [Transcript](script.md)

You remember a jazz show, but the venue name escapes you. Where do you look?

Search titles, descriptions, summaries, venues, neighborhoods, and tags as you type. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:07 | Introduction | [Opening](../motion/index.html) |
| 0:07–0:19 | Search for jazz | [Starting screen](../ui/05-a.png) |
| 0:19–0:34 | An instant local search | [Design](../sources/05-design.png) |
| 0:34–0:48 | Which text counts? | [Source](../sources/05-code.png) |
| 0:48–1:03 | A match anywhere | [Steps](slides.html#5) |
| 1:03–1:19 | One result as you type | [Result](../ui/05-b.png) |

## Follow the result

Query (jazz) → Fields (Title or tags) → Result (Jazz Night)

Jazz Night is the one result in this sample. If you still see too few events, check Saved and the date window. A text match has to pass those filters too. Clear the field to widen your search.

## Trace the implementation

- [TypeScript lines 96–101](../../../../src/query.ts#L96-L101) in `src/query.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/README.md#L16) and [complete diagram](../../../../docs/detailed-designs/event-discovery/browse-and-filter-events/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 05
```

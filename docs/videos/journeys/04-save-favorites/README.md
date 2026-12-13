# 04 · Save favorites

[Play the MP4](04-save-favorites.mp4) · [Open in the viewer](../index.html#04) · [Slides](slides.html) · [Narration](04-save-favorites.mp3) · [Transcript](script.md)

Found a show you like? Here’s how to keep it handy in Zonzo.

Bookmark events, revisit saved picks, and remove bookmarks anytime. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:19 | Bookmark Jazz Night | [Starting screen](../ui/04-a.png) |
| 0:19–0:33 | One shared record | [Design](../sources/04-design.png) |
| 0:33–0:46 | A reversible change | [Source](../sources/04-code.png) |
| 0:46–1:00 | Where the bookmark lives | [Steps](slides.html#5) |
| 1:00–1:15 | Your shortlist | [Result](../ui/04-b.png) |

## Follow the result

Card (Jazz Night) → Bookmark (Saved) → View (Saved only)

Select Saved to see just your picks. In our example there’s one, Jazz Night. Remove its bookmark and it drops out of this view. Turn Saved off to find it again in the full library.

## Trace the implementation

- [TypeScript lines 62–71](../../../../src/storage.ts#L62-L71) in `src/storage.ts`
- [Detailed design](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/README.md#L15) and [complete diagram](../../../../docs/detailed-designs/event-discovery/save-and-manage-events/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 04
```

# 06 · Check original details

[Play the MP4](06-check-original-details.mp4) · [Open in the viewer](../index.html#06) · [Slides](slides.html) · [Narration](06-check-original-details.mp3) · [Transcript](script.md)

Before you leave for Jazz Night, where can you check the time and admission?

Open the original listing to verify dates, prices, and venue information. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:06 | Introduction | [Opening](../motion/index.html) |
| 0:06–0:18 | Follow the title | [Starting screen](../ui/06-a.png) |
| 0:18–0:34 | The browser boundary | [Design](../sources/06-design.png) |
| 0:34–0:50 | Check the destination | [Source](../sources/06-code.png) |
| 0:50–1:03 | A link you control | [Steps](slides.html#5) |
| 1:03–1:20 | At the original listing | [Result](../ui/06-b.png) |

## Follow the result

Card (Title link) → Chrome (New tab) → Source (Date and price)

Here’s our fictional listing for Jazz Night. Compare the date, the venue and the price with your card. If the organizer changed anything, open Zonzo on that page and scan again to refresh your copy.

## Trace the implementation

- [TypeScript lines 5–15](../../../../src/card.ts#L5-L15) in `src/card.ts`
- [Detailed design](../../../../docs/detailed-designs/platform/enforce-extension-security-and-privacy/README.md#L15) and [complete diagram](../../../../docs/detailed-designs/platform/enforce-extension-security-and-privacy/diagrams/c4-component.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 06
```

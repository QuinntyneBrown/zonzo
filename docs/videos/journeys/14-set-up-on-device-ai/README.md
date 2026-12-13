# 14 · Set up on-device AI

[Play the MP4](14-set-up-on-device-ai.mp4) · [Open in the viewer](../index.html#14) · [Slides](slides.html) · [Narration](14-set-up-on-device-ai.mp3) · [Transcript](script.md)

Zonzo has your listings. What has to happen before Chrome can summarize them on this device?

Check model availability, monitor downloads, or cancel setup while browsing. This walkthrough follows the main Chrome extension. The event pages are fictional, and the captures simulate the Chrome Prompt API.

## Run sheet

| Time | Chapter | Visual |
|---|---|---|
| 0:00–0:08 | Introduction | [Opening](../motion/index.html) |
| 0:08–0:22 | The download prompt | [Starting screen](../ui/14-a.png) |
| 0:22–0:36 | Ask Chrome about AI | [Design](../sources/14-design.png) |
| 0:36–0:53 | Four possible states | [Source](../sources/14-code.png) |
| 0:53–1:08 | From setup to summaries | [Steps](slides.html#5) |
| 1:08–1:25 | Watch the progress bar | [Result](../ui/14-b.png) |

## Follow the result

Check (Prompt API) → Set up (Download) → Run (Visible events)

Our simulated download is at forty five percent. Choose Cancel to stop this run, or wait and the processor will start on your visible pending events. The model does that work locally in Chrome.

## Trace the implementation

- [TypeScript lines 40–51](../../../../src/ai.ts#L40-L51) in `src/ai.ts`
- [Detailed design](../../../../docs/detailed-designs/ai-processing/check-prompt-api-availability/README.md#L25) and [complete diagram](../../../../docs/detailed-designs/ai-processing/check-prompt-api-availability/diagrams/class-structure.png)
- [Measured narration cues](timings.json) and [production notes](../BUILD.md)

To repeat the browser example after [building the extension](../../../../README.md#install-and-use-zonzo), run this command from the repository root.

```powershell
node tools/video-build/journey-capture.mjs 14
```

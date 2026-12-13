# Zonzo in Google Chrome

[Watch the narrated walkthrough](Zonzo-live.mp4) · [Watch the screen recording without sound](Zonzo-screen-only.mp4) · [Read the script](script.md)

This recording follows a live Toronto event scan on December 13, 2026. It uses Zonzo 0.1.0 built from `main` at `cf85b81`. No event fixtures, response substitutions, or seeded example records were used.

## What to look for

- The [blogTO calendar](https://www.blogto.com/events/) displayed 212 event cards. The toolbar imported 100 unique URLs, the per-scan limit. Saving two and scanning again kept both bookmarks. The library persisted after Chrome restarted.
- A search for “market” matched seven records. Adding “on Mars” showed the empty state. Reset restored all 100. A search for “chocolate” matched four.
- The CSV contained those four search results. The JSON contained both bookmarks, including one outside the search. Both files were checked after download.
- Scanning the [Chocolate Masterclass page](https://www.blogto.com/events/chocolate-masterclass-level-4-toronto/) updated a single listing with the longer description. The bookmark stayed in place.
- In a separate recording profile, removing one event left 99. Clearing 97 unsaved entries left the two bookmarks. Clearing the whole library returned that profile to its welcome screen.

- Google Chrome Stable generated eight summaries with no validation failures. After one of six pending summaries completed, cancellation preserved it and retry offered five. The retry completed all five.
- Six of the seven market matches were classified as Markets. The Free filter narrowed those to one Christmas market. Unspecified prices still read “Check price”. The classification is model output. Check the source before making plans.

[View the library after a clean Chrome restart](installed.png). The normal installation used Chrome’s **Load unpacked** picker. The dedicated profile reopened with 100 events, two bookmarks and 92 entries still awaiting summaries.

## Chapters

- 00:00 Install and scan
- 00:20 Save and refresh
- 00:35 Reopen Chrome
- 00:44 Search and filter
- 01:05 Export the results
- 01:22 Refresh a single listing
- 01:34 Cancel setup
- 01:42 Manage the library
- 02:05 Start on-device AI
- 02:18 Check installation
- 02:24 Read the AI summaries
- 02:39 Stop a batch
- 02:50 Resume processing
- 02:55 Filter AI results and reopen

## Recording notes

The early footage shows Google Chrome for Testing 160 running the unpacked extension. Its model setup stalled. The model component installed separately, but the runtime failed to start a session. The later footage shows Google Chrome Stable 158 using the same extension and the library copied from the live scan. The profiles were isolated from everyday browsing. The video cuts between recorded actions and skips idle time. Both versions use the same 1080p screen footage and chapters, with no subtitles.

The narrated version uses [Kokoro Heart](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) through Hugging Face Transformers.js. Music by [RoyaltyFreeBeats on Pixabay](https://pixabay.com/music/upbeat-blije-soca-instrumentale-muziek-up-tempo-energieke-zomerse-beat-293286/), track 293286. The model used for narration is separate from Chrome’s Prompt API.

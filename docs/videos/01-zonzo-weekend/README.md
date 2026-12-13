# 01 · Zonzo — A Saturday in Toronto

[**Watch the 7:38 explainer**](01-zonzo-weekend-1080p.mp4) · [Read the transcript](script.md) · [Browse the slides](slides.html) · [Listen to the narration](01-zonzo-weekend.mp3) · [Download captions](01-zonzo-weekend.srt)

Two friends want an indoor Saturday in Toronto with live music and a $20 admission budget per person. Build a plan with an unpacked Chrome extension and check what the model got right. The walkthrough uses fictional events. It includes a local practice page so the exercise still works if a listing changes.

## Follow along

You need a recent desktop Chrome and Python 3 for the practice page. Manual picks work without an AI model. For AI, check [Chrome’s device and storage requirements](https://developer.chrome.com/docs/ai/prompt-api#hardware-requirements) and use an unmetered connection for the initial model download.

1. Inspect [the four core demo files](demo/). Keep the adjacent `brand/` folder with them for the bundled icons, logo and fonts. In Chrome, open `chrome://extensions`, turn on **Developer mode** and choose **Load unpacked**. Select `docs/videos/01-zonzo-weekend/demo`, the folder containing `manifest.json`. Pin Zonzo in the Extensions menu.
2. Run this command from the repository root. It serves only the fictional listing on the loopback interface.

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1 --directory docs/videos/01-zonzo-weekend/example
   ```

3. Open [Saturday in Toronto](http://127.0.0.1:8000/) in Chrome. Open Zonzo from the toolbar and click **Scan this page**. Expect three cards. Repeat the scan and confirm that three remain.
4. Add **Print fair** and **Soul matinee** to the plan. Close and reopen the popup. Both picks should persist. **Remove from plan** keeps the card, **Delete** removes it and **Clear all** erases the demo’s stored events and picks.
5. If offered, select **Download model** and keep the popup open. With the model ready, ask for “Two indoor stops on Saturday, under $20 per person in total.” Choose **Plan with AI**. A valid, nonempty selection replaces the old picks. An empty or invalid reply preserves them.
6. Check the result against the source. The print fair costs $0 and the matinee costs $18. The $15 patio set is outdoors. A valid event ID alone cannot guarantee a budget, accessible route or opening time.
7. Try “an outdoor set before three” or “a free morning activity.” Use **Source** to verify details. To stop the practice server, press Ctrl+C in its terminal. The extension has no application backend. You can remove the test extension from `chrome://extensions` when finished.

## What you’ll learn

- Load a Manifest V3 popup locally, change it and repeat a test.
- Collect structured event data from a permitted page and keep a local shortlist.
- Use Chrome’s built-in Prompt API for selections, handle missing model support and validate the result.
- Decide what to test before an optional Chrome Web Store submission.

## Run sheet

| Time | Chapter | What to look for |
| --- | --- | --- |
| 00:00–00:39 | The weekend | Pick a rainy-day activity and a concert from three listings. |
| 00:39–01:25 | Local installation | Identify the four core files, load the folder and serve the example. |
| 01:25–02:31 | Collect events | Scan, deduplicate, check sources and handle unknown prices. |
| 02:31–04:27 | Plan with AI | Compare manual and simulated model picks. The roadmap starts at 03:53. |
| 04:27–05:53 | Inside the extension | Follow the permissions, extraction, local inference and ID checks. |
| 05:53–07:22 | Test and release | Compare local and store requirements, test missing data and prepare a release. |
| 07:22–07:38 | Saturday | Check the total and take the plan with you. |

## What can I skip for a local build?

**Load unpacked** is Chrome’s supported development path for trusted code. It changes how the extension is distributed. Keep Chrome’s security settings enabled. These are the differences relevant to this demo.

| Step or protection | Personal testing | Optional Web Store release |
| --- | --- | --- |
| Developer account, registration fee and publisher setup | No store account or payment needed | [Register](https://developer.chrome.com/docs/webstore/register) and complete the dashboard setup. |
| ZIP, store packaging and delivery | Select the source directory directly. No store-signed package is needed. | [Package the extension](https://developer.chrome.com/docs/webstore/prepare) with the manifest at the archive root. Exclude the video and fixtures. |
| Store listing, artwork, distribution and privacy forms | No submission forms. Document what the extension reads and saves. | Provide icons, screenshots, descriptions, permission explanations and distribution settings. Disclose even [local processing of website data](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) in a published privacy policy. |
| Automatic and manual store checks | No Web Store submission or pre-publication review. Inspect the files you load. | Submit the item and subsequent releases for [review](https://developer.chrome.com/docs/webstore/review-process). |
| Install warnings and updates | Loading a folder can present different UI. Save edits, reload the extension and reopen the popup. | Check the [packaged permission warnings](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings), increment the version and submit the update. |
| Runtime access | Chrome still enforces API and host permissions, protected pages, origin rules and managed-browser policies. | The same protections apply. Keep permissions limited to the feature. |
| Script execution | Manifest V3’s minimum content security policy applies. This popup uses bundled code and denies network connections with `connect-src 'none'`. | Bundle executable code locally and review dependencies before release. |
| Sites and AI | Respect access rules, authentication, rate limits and the site's terms. Model availability, download requirements and user activation still matter. | Confirm permitted use for each source and test the manual fallback. |

## Key questions and pitfalls

| Question | What to verify |
| --- | --- |
| Does it crawl the internet? | You visit a page and invoke the extension. It reads supported JSON-LD events from the selected tab. On [blogTO](https://www.blogto.com/events/) it can fall back to matching titles and links when structured data is absent. Check permission to use a site first. A live page may yield zero results. |
| Why does the price say “Check price”? | The demo looks at the first offer. Missing or unsupported data stays unknown. Verify fees, availability and schedule directly. |
| What survives a restart? | The demo stores up to 20 cards and the chosen flags in `chrome.storage.local`. The prompt field resets on reopening. The store is local profile data, so avoid sensitive entries. A source link loses its query string and may need manual verification. |
| Does the model send a request to a server? | Chrome handles the initial model download. Inference runs on the device. Opening websites or following source links still makes ordinary browser requests. No Hugging Face code or key ships in the extension. |
| Can page text change the plan? | Treat page fields and model replies as untrusted. The reader keeps bounded text and same-origin links. The model sees numbered fields and returns IDs. Check the picks yourself before acting. |
| How does this demo differ from Zonzo? | The teaching demo covers capture, storage, manual selection and AI-assisted matching. The [main extension](../../../README.md) includes search, neighbourhood and cost filters, AI summaries and tags, bookmark export and cancellation. |

## Files on screen

| File | Role |
| --- | --- |
| [manifest.json](demo/manifest.json) | Opens the popup and declares `activeTab`, `scripting` and `storage`. |
| [popup.html](demo/popup.html) and [popup.css](demo/popup.css) | Render the controls, status text and event cards. |
| [popup.js](demo/popup.js) | Reads the page, validates and stores cards, checks the model and validates selections. |
| [demo/brand/](demo/brand/) and [example/brand/](example/brand/) | Store local artwork and the Inter and JetBrains Mono fonts with their licenses. |
| [example/index.html](example/index.html) | Contains the three fictional events. Try removing the first offer’s `"price": 0,` entry, refreshing, clearing and rescanning. Restore the field afterwards. |
| [Artwork and captures](art/) | Original Toronto, print fair and record player illustrations, Chromium and popup captures. The AI screenshot uses a simulated response. |

The [smoke test](../../../tools/video-build/test_demo.py) uses browser fixtures for the selected page and blogTO links, and a simulated model. A separate toolbar test exercised the real temporary tab access on the fixture. Live blogTO compatibility and a live Gemini Nano response remain device and site dependent.

## Further reading

See Chrome’s [unpacked installation guide](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world), [temporary tab access](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [extension CSP](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy), [cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests), [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) and [publishing steps](https://developer.chrome.com/docs/webstore/publish).

The narration uses Kokoro Heart through Hugging Face. Music by [RoyaltyFreeBeats on Pixabay](https://pixabay.com/music/upbeat-blije-soca-instrumentale-muziek-up-tempo-energieke-zomerse-beat-293286/). The track is registered with Content ID. See the [production notes](../README.md) for credits, licenses and rebuild steps.

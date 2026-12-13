<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="extension/brand/logo-night.svg">
    <img src="extension/brand/logo.svg" width="240" alt="Zonzo">
  </picture>
</h1>

> A Chrome browser extension for discovering local events by scraping sites like blogTO and processing them directly in the browser with Google's Prompt API.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Overview

`zonzo` helps you find, structure, and make sense of local events without sending scraped page data to a third-party server. It runs as a Google Chrome extension that extracts event listings from local event sites (such as [blogTO](https://www.blogto.com/events/)) and uses Chrome's built-in on-device AI ([Prompt API](https://developer.chrome.com/docs/ai/prompt-api)) to summarize, categorize, and organize event details right in your browser.

## Core Capabilities

- **Chrome Extension**: Runs natively in Google Chrome with local storage and on-demand or page-aware event discovery.
- **Local Event Scraping**: Extracts event titles, dates, venues, descriptions, and links from local event websites such as blogTO.
- **In-Browser AI (Google Prompt API)**: Uses Chrome's built-in `LanguageModel` / Prompt API to clean, normalize, tag, and summarize scraped event listings locally on your device.

## Prerequisites

- **Desktop Chrome 116 or newer** for scanning, browsing, saving and exporting. AI summaries are optional and depend on your Chrome version, hardware and model availability.
- **Node.js 22.12 or newer** with npm for local builds and tests.
- Check [Chrome's Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api) for device and model availability. The walkthrough demo also supports manual picks.

## Install and use Zonzo

From the repository root, run

```sh
npm ci
npm run build
```

1. Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose this project's `dist/` folder.
2. Visit [blogTO Events](https://www.blogto.com/events/) or a blogTO event detail page. Once listings are visible, click Zonzo in the toolbar and choose **Scan events**. A scan reads up to 100 unique listings from the rendered page. It never follows links in the background.
3. Open the side panel or full tab to browse a larger view. If you switch sites, click the toolbar icon again on blogTO to grant temporary tab access. To view the original event, follow its title.
4. Select **Summarize** to process visible listings without summaries. Chrome may offer a model download first. Keep the view open during processing. Cancelling keeps finished summaries and original listings. You can search, bookmark and export without AI.
5. Use **Saved** and **Filters** to narrow results. Dates use Toronto time. **This Week** runs through Sunday, and **This Weekend** covers the remaining Saturday and Sunday dates. **All dates** includes past and undated events.
6. **Manage** exports the current results or every bookmark as JSON or CSV. Bulk clearing applies across the whole library. If storage fills, **Prune past events** removes only past events without a bookmark.

All events and bookmarks stay in Chrome's local extension storage. Scans refresh matching URLs while keeping bookmarks. The extension makes no third-party API requests. Chrome manages its model download, and links open web pages only when you choose them. Check dates, admission and venue details at the source.

## Test the extension

```sh
npx playwright install chromium --no-shell
npm test
```

The suite builds the extension, audits the manifest, runs unit tests and drives Chromium with isolated profiles. It uses fictional blogTO fixtures and simulated model responses, so it works without a local model or a live event site. After changes, run `npm run build` and reload Zonzo in `chrome://extensions`.

## Brand assets

The [Magic Patterns logo sheet](https://www.magicpatterns.com/os/bX9WwkRFCjiHMen7WZ3pKt?file=vFP6DyAuW15h1jhRd32XJ3) defines the mark, wordmark and colours. After installing Playwright Chromium, run `npm run brand` to regenerate the SVGs and Chrome icons and refresh the demo copies. Then run `npm run build`. The extension bundles [Inter](extension/brand/inter-OFL.txt) and [JetBrains Mono](extension/brand/mono-OFL.txt) locally under the SIL Open Font License.

## Journey videos

[Watch all 24 journeys](docs/videos/journeys/README.md) or open [the offline player](docs/videos/journeys/index.html) in Chrome from your checkout. Each short film follows an action in the main extension through its browser behavior, code and detailed design. The player also opens the original screenshots at full resolution. The examples use fictional listings and simulated Prompt API responses.

## Teaching demo

[Watch the Toronto weekend walkthrough](docs/videos/01-zonzo-weekend/01-zonzo-weekend-1080p.mp4) or [try its separate unpacked Chrome demo](docs/videos/01-zonzo-weekend/README.md) to scan a sample page and plan two stops. The demo uses its own extension and example page.

## Repository Structure

```text
zonzo/
├── extension/             # MV3 manifest, feed markup, styles and local icons
├── src/                   # TypeScript for the worker, scraper, AI, storage and views
├── tests/                 # Node unit tests and manifest checks
├── browser/               # Playwright integration tests and local fixtures
├── tools/                 # Build and manifest audit tools
├── docs/                  # Requirements, detailed designs and teaching demo
├── .agents/skills/        # Local agent skills for engineering, design, and mocks
├── .claude/skills/        # Mirrored skills for Claude Code
├── .github/               # Issue templates, PR template, and Copilot instructions
├── AGENTS.md              # Project brief and engineering guidance for AI agents
├── CODE_OF_CONDUCT.md     # Community standards (Contributor Covenant)
├── CONTRIBUTING.md        # How to report issues and submit pull requests
├── LICENSE                # MIT License
├── README.md              # Project overview
├── SECURITY.md            # Security and vulnerability reporting policy
└── SUPPORT.md             # How to get help and ask questions
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or submitting a pull request.

## Security

If you discover a security vulnerability, please follow the instructions in [SECURITY.md](SECURITY.md) rather than opening a public issue.

## Support

For questions, troubleshooting, or feature ideas, see [SUPPORT.md](SUPPORT.md).

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

## Project Overview

`zonzo` is a Chrome browser extension for discovering local events. It scrapes local event websites (such as blogTO) and uses in-browser AI via Google's Prompt API to process and organize event information directly in the browser.

## Core Capabilities

- **Chrome Extension**: Built to run in Google Chrome as a browser extension.
- **Event Scraping**: Extracts local event listings and details from sites like blogTO.
- **In-Browser AI**: Uses the Google Prompt API (Chrome's built-in AI) to analyze, structure, and summarize scraped event data locally in the browser.

## Main extension

- Use Node.js 22.12+ and `npm ci`. Run `npm run build` to audit the manifest, compile strict TypeScript into `build/`, and bundle the UI and worker with esbuild alongside local static files in `dist/`. Load `dist/` unpacked in Chrome. Edit `src/` and `extension/` and rebuild before reloading the extension.
- Install the test browser once with `npx playwright install chromium --no-shell`. Run `npm test` to build and run Node and Playwright checks. For focused runs after a build use `npm run test:unit` or `npm run test:browser`. CI runs the same suite.
- `extension/index.html` hosts all three views. `src/main.ts` combines the feed, scan controls, AI, storage updates and management actions. `src/events.ts` defines the shared records. Keep the popup, side panel and full tab synchronized through `chrome.storage.local`.
- `src/worker.ts` rechecks the active tab before `src/scraping.ts` injects a self-contained function into its isolated world. Keep the origin allowlist strict. Add fictional markup fixtures under `browser/fixtures/` when changing site selectors.
- Keep `LanguageModel` calls in extension pages. Preserve the separation of instructions and untrusted data, validate all outputs, and release model sessions on completion, cancellation and page close. Do not introduce remote code, services, analytics or persistent host access.
- `tools/manifest-audit.mjs` checks the MV3 permissions and CSP on each build. Browser tests run the unpacked extension in temporary profiles with local pages and simulated model responses. The toolbar test uses Chromium's extension debugging protocol only in those profiles.

## Guidance

- Keep `AGENTS.md` up to date as the project architecture, build commands, and conventions take shape.
- Before adding or changing anything, make sure it serves `zonzo`'s core purpose of scraping local events and processing them with in-browser AI via the Google Prompt API.

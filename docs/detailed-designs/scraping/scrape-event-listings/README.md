# Scrape event listings

## Overview

`zonzo` is a Google Chrome Manifest V3 browser extension for local event discovery. A **scraper adapter** — site-specific module that queries a supported event website's rendered DOM and emits raw event listing records. A **scrape run** — single user-triggered extraction pass against the active browser tab.

This feature resolves the matching scraper adapter for the active tab, blocks unsupported or restricted browser origins before any script injection occurs, extracts up to a bounded number of unique event listings from the rendered page, and returns a structured summary to the extension UI. Execution remains entirely inside the browser without calling an external scraping service.

## Description

The feature spans the extension UI, the Manifest V3 background service worker, and an on-demand content script injected into the active tab.

- **`ScrapeTriggerBar`** — extension UI component that displays the active tab's compatibility status and starts a scrape run.
- **`ScrapeCoordinator`** — background service worker orchestrator that validates the active tab URL, resolves an adapter, injects the content script via `chrome.scripting.executeScript`, and returns the `ScrapeResult`.
- **`AdapterRegistry`** — registry mapping explicit host URL patterns (starting with `https://www.blogto.com/events/*`) to `SiteScraperAdapter` implementations.
- **`SiteScraperAdapter`** — interface defining `siteId`, `matches(url)`, and `extractListings(document, maxItems)`.
- **`BlogToEventAdapter`** — concrete `SiteScraperAdapter` implementation for blogTO event listing pages.
- **`ScrapeResult`** — typed outcome object holding `siteId`, `records`, `skippedCount`, `truncated`, `warnings`, and `durationMs`.

The exact CSS selectors for `BlogToEventAdapter` against live blogTO markup remain `<TO SUPPLY>` until fixture capture.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-SCRAPE-001` | `L1-SCRAPE-001` | The system shall resolve a site-specific scraper adapter by matching the active tab URL against an explicit registry of supported host patterns (beginning with `blogto.com/events`) and shall reject unsupported origins before injecting any content script. |
| `L2-SCRAPE-002` | `L1-SCRAPE-001` | The system shall extract raw event listing records from the rendered DOM of a supported event listing page, deduplicate identical listing URLs within a single scrape run, and cap extraction per run at a configurable maximum (default 100 listings) to bound memory and latency. |
| `L2-NFR-002` | `L1-NFR-002` | The system shall complete DOM extraction of up to 100 event cards within `500 ms`, render initial stored events (up to 200 items) within `200 ms`, destroy Prompt API sessions when idle or complete to reclaim browser memory, and support user-initiated cancellation of active AI processing runs within `500 ms`. |

## Diagrams

### System context

The browser user invokes `zonzo` while viewing a supported local event website such as blogTO; `zonzo` reads the rendered page locally inside Chrome.

![C4 system context for scraping event listings](diagrams/c4-context.png)

### Containers

The user triggers extraction from the extension UI, which delegates to the background service worker; the worker injects a content script into the active tab DOM.

![C4 container view for scraping event listings](diagrams/c4-container.png)

### Components

Inside the background service worker and content script, `ScrapeCoordinator` queries `AdapterRegistry`, injects the matching `BlogToEventAdapter`, and returns a bounded `ScrapeResult`.

![C4 component view for scraping event listings](diagrams/c4-component.png)

### Class structure

`ScrapeCoordinator` depends on `AdapterRegistry` to resolve a `SiteScraperAdapter` implementation such as `BlogToEventAdapter`, producing a `ScrapeResult` containing deduplicated listing items.

![Class diagram for scraping event listings](diagrams/class-structure.png)

### Behaviour — scrape event listings

`ScrapeCoordinator` validates the active tab URL (`L2-SCRAPE-001`) before injecting the content script; `BlogToEventAdapter` extracts and deduplicates up to 100 listings (`L2-SCRAPE-002`) within the `500 ms` DOM budget (`L2-NFR-002`).

![Sequence diagram for scraping event listings](diagrams/sequence-scrape-listings.png)

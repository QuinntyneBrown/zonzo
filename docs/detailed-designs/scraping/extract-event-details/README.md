# Extract event details

## Overview

A **raw event record** — normalized plain-text representation of a single scraped event before AI processing. **URL canonicalization** — process of resolving a relative link against the page origin, rejecting unsafe schemes, and stripping tracking query parameters to produce a stable identifier.

This feature converts individual DOM event cards into typed `RawEventRecord` values. It strips HTML markup, collapses whitespace, retains records with optional missing fields such as venue or price, skips malformed items lacking both title and URL, and canonicalizes event links so repeated scrapes map to the same record key.

## Description

The feature executes inside the injected content script immediately after listing elements are located.

- **`EventCardParser`** — DOM parser that reads raw text fields from a single event card element and assembles a `RawEventRecord`.
- **`TextSanitizer`** — pure helper that strips HTML tags, decodes HTML entities, and collapses consecutive whitespace into single spaces.
- **`UrlCanonicalizer`** — pure helper that resolves relative URLs against `document.location.origin`, rejects non-HTTP(S) schemes (`javascript:`, `data:`, `vbscript:`), and removes tracking query parameters (`utm_*`, `fbclid`, `gclid`).
- **`RawEventRecord`** — immutable data object carrying `sourceUrl`, `sourceSite`, `rawTitle`, `rawDateText`, `rawVenue`, `rawNeighborhood`, `rawPriceText`, `rawDescription`, and `scrapedAt`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-SCRAPE-003` | `L1-SCRAPE-002` | The system shall parse each scraped listing into a typed `RawEventRecord` containing `sourceUrl`, `sourceSite`, `rawTitle`, `rawDateText`, `rawVenue`, `rawNeighborhood`, `rawPriceText`, `rawDescription`, and `scrapedAt` (ISO-8601 UTC timestamp), while stripping HTML tags and collapsing excess whitespace. |
| `L2-SCRAPE-004` | `L1-SCRAPE-002` | The system shall resolve relative event links against the page origin, reject non-HTTP(S) schemes (`javascript:`, `data:`, `vbscript:`), and strip tracking query parameters (`utm_*`, `fbclid`, `gclid`) to produce a canonical `sourceUrl`. |

## Diagrams

### System context

`zonzo` reads raw event card markup from the external local event website rendered in Chrome and normalizes each item locally inside the browser.

![C4 system context for extracting event details](diagrams/c4-context.png)

### Containers

The content script parses event cards from the active tab DOM and passes normalized `RawEventRecord` objects to the background service worker.

![C4 container view for extracting event details](diagrams/c4-container.png)

### Components

Inside the content script, `EventCardParser` delegates text normalization to `TextSanitizer` and link validation to `UrlCanonicalizer` to construct each `RawEventRecord`.

![C4 component view for extracting event details](diagrams/c4-component.png)

### Class structure

`EventCardParser` uses `TextSanitizer` and `UrlCanonicalizer` to emit a `ParseOutcome` holding either a `RawEventRecord` or a `SkipReason`.

![Class diagram for extracting event details](diagrams/class-structure.png)

### Behaviour — extract event details

For each DOM event card, `EventCardParser` canonicalizes the link (`L2-SCRAPE-004`), sanitizes text fields (`L2-SCRAPE-003`), retains partial optional fields as `null`, and skips malformed cards with unsafe schemes or missing identity fields.

![Sequence diagram for extracting event details](diagrams/sequence-extract-details.png)

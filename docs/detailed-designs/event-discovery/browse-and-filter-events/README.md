# Browse and filter events

## Overview

The **event feed** — primary Chrome extension view displaying stored local events in either the extension popup, side panel, or a full browser tab. **Multi-facet filtering** — real-time client-side evaluation combining free-text search, date window, category, cost, and saved-only predicates with logical AND.

This feature renders discovered local events across viewports from narrow extension popups (`< 576px`) to full-tab layouts (`>= 1200px`), enforces WCAG 2.2 AA keyboard navigation and contrast standards, announces scrape and AI status updates via ARIA live regions, and filters up to 200 persisted events within `100 ms` of user input.

## Description

The feature lives inside the Extension UI container and reads persisted records from `chrome.storage.local`.

- **`EventFeedView`** — top-level responsive view component rendering the search bar, filter bar, status live region, empty state with `Reset filters`, and event card grid.
- **`EventFilterBar`** — keyboard-accessible control group for free-text query, date window (`Today`, `This Weekend`, `This Week`, `All Upcoming`), category selector, cost filter (`All`, `Free`, `Paid`), and saved-only toggle.
- **`EventCardComponent`** — presentation card displaying title, date, venue, category badge, cost badge, AI summary (or raw description with a pending/unavailable badge when `processingStatus` is `raw` or `ai_failed`), and bookmark toggle.
- **`EventQueryEngine`** — pure client-side filter service applying case-insensitive search across title, summary, venue, neighborhood, and tags combined with facet predicates via logical AND.
- **`EventFilterState`** — immutable state object holding `searchQuery`, `dateWindow`, `category`, `costFilter`, and `savedOnly`.
- **`LiveStatusAnnouncer`** — accessibility helper writing scrape and AI completion messages into an `aria-live="polite"` region.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-DISCOVERY-001` | `L1-DISCOVERY-001` | The system shall render discovered events in a responsive extension UI that adapts across all viewport widths from extra-small extension popups and side panels (`< 576px`) through extra-large full-tab views (`>= 1200px`), displaying title, date, venue, category badge, cost badge, and AI summary. |
| `L2-DISCOVERY-002` | `L1-DISCOVERY-001` | The system shall allow users to filter stored events by free-text search query (matching title, summary, venue, neighborhood, and tags), date window (`Today`, `This Weekend`, `This Week`, `All Upcoming`), category, cost (`All`, `Free`, `Paid`), and saved-only status, combining active filters with logical AND. |
| `L2-DISCOVERY-003` | `L1-DISCOVERY-001` | The system shall meet WCAG 2.2 AA accessibility requirements across the extension UI, providing full keyboard navigation, visible focus indicators, semantic landmarks, and ARIA live announcements for scrape and AI processing status changes. |
| `L2-NFR-002` | `L1-NFR-002` | The system shall complete DOM extraction of up to 100 event cards within `500 ms`, render initial stored events (up to 200 items) within `200 ms`, destroy Prompt API sessions when idle or complete to reclaim browser memory, and support user-initiated cancellation of active AI processing runs within `500 ms`. |

## Diagrams

### System context

The browser user browses, searches, and filters locally stored events inside `zonzo` using mouse or keyboard navigation.

![C4 system context for browsing and filtering events](diagrams/c4-context.png)

### Containers

The Extension UI loads persisted events from `chrome.storage.local` and evaluates search and facet filters entirely client-side.

![C4 container view for browsing and filtering events](diagrams/c4-container.png)

### Components

`EventFeedView` composes `EventFilterBar`, `EventCardComponent`, and `LiveStatusAnnouncer`, delegating filtering to `EventQueryEngine`.

![C4 component view for browsing and filtering events](diagrams/c4-component.png)

### Class structure

`EventFeedView` maintains an `EventFilterState` typed by `DateWindow` and `CostFilter`, delegating filtering to `EventQueryEngine` over stored `ProcessedEvent` records.

![Class diagram for browsing and filtering events](diagrams/class-structure.png)

### Behaviour — browse and filter events

Opening the feed loads up to 200 stored events within `200 ms` (`L2-NFR-002`), renders responsive cards (`L2-DISCOVERY-001`), evaluates combined search and facet filters within `100 ms` (`L2-DISCOVERY-002`), and announces updates through `LiveStatusAnnouncer` (`L2-DISCOVERY-003`).

![Sequence diagram for browsing and filtering events](diagrams/sequence-browse-filter.png)

# Save and manage events

## Overview

**Deduplicated upsert** — local storage write keyed by canonical `sourceUrl` that refreshes scraped and AI-processed fields while preserving existing user bookmark flags (`isSaved`, `savedAt`). **Local export** — client-side serialization of filtered or saved events to JSON or CSV downloaded directly by the browser with zero network traffic.

This feature persists events in `chrome.storage.local`, handles quota-exceeded errors by offering a pruning action for past events, supports toggling bookmarks, deleting single items, clearing unsaved or all records, and exporting event lists safely with CSV formula-injection neutralization.

## Description

The feature spans the Extension UI management controls, the storage repository, and the local file exporter.

- **`EventActionsToolbar`** — extension UI toolbar providing `Clear unsaved events`, `Clear all events`, `Export JSON`, `Export CSV`, and a storage-full pruning banner.
- **`EventStorageRepository`** — repository wrapping `chrome.storage.local` to perform deduplicated upserts keyed by canonical `sourceUrl`, toggle bookmarks, delete individual records, clear unsaved or all items, and catch `QUOTA_BYTES` errors.
- **`StoredEvent`** — persisted entity combining `ProcessedEvent` fields with `isSaved` and `savedAt` (ISO-8601 UTC timestamp or `null`).
- **`EventExporter`** — pure serializer generating formatted JSON or RFC-4180 CSV blobs with leading formula characters (`=`, `+`, `-`, `@`) neutralized via a single-quote prefix before triggering a local browser download.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-DISCOVERY-004` | `L1-DISCOVERY-002` | The system shall persist scraped and processed events in `chrome.storage.local` keyed by canonical `sourceUrl`, merging repeated scrapes of the same event without losing existing user bookmark state (`isSaved`) or `savedAt` metadata. |
| `L2-DISCOVERY-005` | `L1-DISCOVERY-002` | The system shall allow users to bookmark or unbookmark individual events, delete individual events, clear all non-saved or all stored events, and export the currently filtered or saved event list as JSON or CSV locally without network transmission. |

## Diagrams

### System context

The browser user saves, organizes, clears, and exports local event records inside `zonzo` using Chrome's local storage and download capabilities.

![C4 system context for saving and managing events](diagrams/c4-context.png)

### Containers

The Extension UI calls the local storage repository backed by `chrome.storage.local` and invokes local browser downloads for JSON and CSV exports.

![C4 container view for saving and managing events](diagrams/c4-container.png)

### Components

`EventActionsToolbar` coordinates with `EventStorageRepository` for bookmarking, upsert, and clearing, and with `EventExporter` for local file export.

![C4 component view for saving and managing events](diagrams/c4-component.png)

### Class structure

`EventStorageRepository` manages `StoredEvent` records keyed by `sourceUrl` and reports `StorageQuotaError` when storage fills; `EventExporter` serializes `StoredEvent` arrays into `ExportFormat` (`json` or `csv`).

![Class diagram for saving and managing events](diagrams/class-structure.png)

### Behaviour — save and manage events

`EventStorageRepository` merges repeated scrapes without overwriting `isSaved` (`L2-DISCOVERY-004`), handles quota errors with past-event pruning, and `EventExporter` neutralizes CSV formula characters during local export (`L2-DISCOVERY-005`).

![Sequence diagram for saving and managing events](diagrams/sequence-save-manage.png)

# Structure and summarize events

## Overview

**Event structuring** — transformation of a `RawEventRecord` into a schema-validated `ProcessedEvent` using Chrome's on-device Prompt API (`LanguageModel`). **Prompt injection isolation** — separation of fixed system instructions from untrusted scraped page text via structural delimiters, strict input length caps, and output schema enforcement.

This feature batches scraped events through local Prompt API sessions constrained by a JSON schema (`responseConstraint`). Each event receives a concise summary (at most 240 characters), a normalized ISO-8601 start date when inferable, a standardized category from a fixed 9-value taxonomy, a free/paid indicator, and up to 5 lowercase tags. Per-event failure isolation ensures one malformed response never aborts the batch, and user cancellation aborts the active `AbortController` and destroys the session within `500 ms`.

## Description

The feature coordinates the extension UI progress control, the local AI batch processor, prompt builder, schema validator, and `chrome.storage.local` persistence.

- **`AiProcessingPanel`** — extension UI control showing incremental batch progress (`processedCount / totalCount`) and a cancel button.
- **`EventAiBatchProcessor`** — orchestrator that creates a `LanguageModel` session, processes `RawEventRecord` items sequentially with per-event error isolation, emits progress callbacks, handles cancellation via `AbortController`, and calls `session.destroy()` on completion or abort.
- **`EventPromptBuilder`** — pure builder that caps `rawTitle` at 200 characters and `rawDescription` at 1,500 characters, wraps untrusted fields in explicit data delimiters, and attaches the JSON `responseConstraint` schema.
- **`ProcessedEventValidator`** — validator that parses JSON responses, enforces summary length (`<= 240`), taxonomy membership, tag count (`<= 5`), and plain-text safety; triggers at most one corrective retry before marking `processingStatus: "ai_failed"`.
- **`ProcessedEvent`** — persisted domain record extending raw fields with `summary`, `startDateIso`, `category`, `isFree`, `tags`, and `processingStatus`.
- **`EventCategory`** — fixed enumeration: `Music`, `Food & Drink`, `Arts & Culture`, `Comedy`, `Community`, `Sports & Outdoors`, `Nightlife`, `Markets`, `Other`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-AI-003` | `L1-AI-002` | The system shall invoke the Chrome Prompt API with a JSON schema constraint (`responseConstraint`) to transform each `RawEventRecord` into a `ProcessedEvent` containing a concise summary (at most 240 characters), normalized ISO-8601 start date when inferable, standardized category from a fixed taxonomy (`Music`, `Food & Drink`, `Arts & Culture`, `Comedy`, `Community`, `Sports & Outdoors`, `Nightlife`, `Markets`, `Other`), free/paid indicator, and up to 5 lowercase tags. |
| `L2-AI-004` | `L1-AI-002` | The system shall separate system instructions from untrusted scraped page text using explicit structural delimiters, cap input field lengths before prompting (title <= 200 chars, description <= 1500 chars), and treat all scraped content strictly as data rather than instructions. |
| `L2-NFR-002` | `L1-NFR-002` | The system shall complete DOM extraction of up to 100 event cards within `500 ms`, render initial stored events (up to 200 items) within `200 ms`, destroy Prompt API sessions when idle or complete to reclaim browser memory, and support user-initiated cancellation of active AI processing runs within `500 ms`. |

## Diagrams

### System context

`zonzo` transforms scraped local event records entirely on-device using Chrome's built-in Prompt API, with zero external AI calls.

![C4 system context for structuring and summarizing events](diagrams/c4-context.png)

### Containers

The extension UI starts or cancels batch processing in the AI module, which prompts Chrome's built-in `LanguageModel` and persists validated `ProcessedEvent` records into `chrome.storage.local`.

![C4 container view for structuring and summarizing events](diagrams/c4-container.png)

### Components

`EventAiBatchProcessor` calls `EventPromptBuilder` to isolate untrusted text, executes `session.prompt()` with `responseConstraint`, validates output through `ProcessedEventValidator`, and writes each result to `EventStorageRepository`.

![C4 component view for structuring and summarizing events](diagrams/c4-component.png)

### Class structure

`EventAiBatchProcessor` coordinates `EventPromptBuilder` and `ProcessedEventValidator` to produce `ProcessedEvent` records typed by `EventCategory` and `ProcessingStatus`.

![Class diagram for structuring and summarizing events](diagrams/class-structure.png)

### Behaviour — structure and summarize events

`EventAiBatchProcessor` caps and delimits untrusted input (`L2-AI-004`), runs schema-constrained prompts with single-retry fallback (`L2-AI-003`), and honors user cancellation by aborting and calling `session.destroy()` within `500 ms` (`L2-NFR-002`).

![Sequence diagram for structuring and summarizing events](diagrams/sequence-structure-events.png)

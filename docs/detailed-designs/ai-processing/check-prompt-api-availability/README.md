# Check Prompt API availability

## Overview

The **Google Prompt API** — Chrome built-in on-device language model interface exposed through the global `LanguageModel` object. **Model availability state** — one of four runtime statuses (`available`, `downloadable`, `downloading`, `unavailable`) describing whether on-device inference can run immediately, requires downloading a local model, is currently downloading, or is unsupported.

This feature probes `LanguageModel.availability()` before any AI session starts, reports live download progress via `downloadprogress` callbacks when a local model downloads, supports user cancellation via `AbortController`, and allows the extension to fall back cleanly to raw scraped event browsing whenever on-device AI is unavailable.

## Description

The feature runs across the extension UI status banner and an AI capability service operating inside Chrome's built-in AI runtime.

- **`AiStatusBanner`** — extension UI component that displays the current `PromptApiStatus`, model download progress bar, cancel control, and fallback guidance.
- **`PromptApiAvailabilityService`** — application service that checks `typeof LanguageModel`, calls `LanguageModel.availability()`, maps results into `PromptApiCapability`, and tracks download progress.
- **`ModelDownloadController`** — controller managing the `AbortController` for an active `LanguageModel.create()` download monitor so the user can cancel cleanly.
- **`PromptApiCapability`** — typed value object containing `status`, `reasonCode`, and `downloadPercent`.
- **`PromptApiStatus`** — enumeration of `available`, `downloadable`, `downloading`, and `unavailable`.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-AI-001` | `L1-AI-001` | The system shall query `LanguageModel.availability()` before creating any AI session and map the result into one of four explicit states: `available`, `downloadable`, `downloading`, or `unavailable`. |
| `L2-AI-002` | `L1-AI-001` | The system shall monitor model download progress via the Prompt API `downloadprogress` callback when initiating a session in the `downloadable` or `downloading` state, and shall allow users to browse raw scraped events whenever on-device AI is unavailable. |

## Diagrams

### System context

The browser user opens `zonzo`, which inspects Chrome's built-in Prompt API runtime locally to determine whether on-device AI is ready.

![C4 system context for checking Prompt API availability](diagrams/c4-context.png)

### Containers

The extension UI queries the AI runtime module, which talks directly to Chrome's built-in Prompt API and reads local event storage for fallback browsing.

![C4 container view for checking Prompt API availability](diagrams/c4-container.png)

### Components

`AiStatusBanner` queries `PromptApiAvailabilityService`, which coordinates with `ModelDownloadController` and the Chrome `LanguageModel` runtime.

![C4 component view for checking Prompt API availability](diagrams/c4-component.png)

### Class structure

`PromptApiAvailabilityService` produces `PromptApiCapability` values typed by `PromptApiStatus` and uses `ModelDownloadController` to monitor or abort model downloads.

![Class diagram for checking Prompt API availability](diagrams/class-structure.png)

### Behaviour — check Prompt API availability

`PromptApiAvailabilityService` maps `LanguageModel.availability()` into explicit states (`L2-AI-001`), streams `downloadprogress` updates with `AbortController` cancellation (`L2-AI-002`), and falls back to raw event browsing when unavailable.

![Sequence diagram for checking Prompt API availability](diagrams/sequence-check-availability.png)

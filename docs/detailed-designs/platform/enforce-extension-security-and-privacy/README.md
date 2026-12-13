# Enforce extension security and privacy

## Overview

**Least-privilege Manifest V3 policy** — Chrome extension permission model restricting `zonzo` to `activeTab`, `scripting`, `storage`, and `sidePanel` with zero default wildcard host access (`<all_urls>`). **Local-only execution boundary** — architectural guarantee that scraped event data and AI-generated outputs remain exclusively inside Chrome with zero outbound network requests to third-party servers.

This feature defines the security controls that protect extension pages, storage, and users from untrusted third-party web pages and adversarial model outputs. It enforces strict Content Security Policy rules (`script-src 'self'`, no `unsafe-eval`), plain-text DOM rendering, strict HTTP(S) link validation with `rel="noopener noreferrer"`, and automated manifest auditing.

## Description

The feature spans `manifest.json`, the Extension UI rendering boundary, and build-time security verification.

- **`ExtensionManifest`** (`manifest.json`) — Chrome Manifest V3 declaration specifying `manifest_version: 3`, exact permissions (`activeTab`, `scripting`, `storage`, `sidePanel`), and a strict `content_security_policy.extension_pages` directive disallowing remote scripts and `unsafe-eval`.
- **`SafeRenderGuard`** — UI rendering utility enforcing plain-text binding (`textContent` rather than `innerHTML`) for every scraped or AI-generated string.
- **`ExternalLinkValidator`** — pure URL validator verifying external event links match `http:` or `https:` schemes and attaching `target="_blank"` with `rel="noopener noreferrer"`.
- **`ManifestSecurityAuditor`** — verification check run during CI and local builds to assert `manifest_version === 3`, absence of `<all_urls>`, absence of `unsafe-eval`, and absence of remote script origins.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines a level-1 (L1) requirement, cited by identifier.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-NFR-001` | `L1-NFR-001` | The extension manifest shall use Chrome Manifest V3, declare only the minimal required permissions (`activeTab`, `scripting`, `storage`, `sidePanel`), enforce a strict Content Security Policy forbidding `unsafe-eval` and remote script execution, and make zero outbound network requests to third-party APIs or telemetry endpoints. |

## Diagrams

### System context

`zonzo` runs entirely inside the user's Chrome browser under Manifest V3 security boundaries, reading the active tab locally and making zero network calls to third-party backends.

![C4 system context for enforcing extension security and privacy](diagrams/c4-context.png)

### Containers

Chrome enforces the Manifest V3 permissions and Content Security Policy across the Extension UI, Background Service Worker, and on-demand Content Script while isolating them from external networks.

![C4 container view for enforcing extension security and privacy](diagrams/c4-container.png)

### Components

`ManifestSecurityAuditor` validates `ExtensionManifest` before release, while `SafeRenderGuard` and `ExternalLinkValidator` enforce plain-text rendering and safe external navigation inside the Extension UI.

![C4 component view for enforcing extension security and privacy](diagrams/c4-component.png)

### Class structure

`ManifestSecurityAuditor` inspects `ExtensionManifest` and emits a `SecurityAuditReport`; `SafeRenderGuard` and `ExternalLinkValidator` protect all untrusted strings and links rendered in the UI.

![Class diagram for enforcing extension security and privacy](diagrams/class-structure.png)

### Behaviour — enforce extension security and privacy

Chrome loads `manifest.json` under Manifest V3 least-privilege and CSP rules (`L2-NFR-001`); at render time, `SafeRenderGuard` binds untrusted scraped and AI text strictly via `textContent` and `ExternalLinkValidator` blocks non-HTTP(S) schemes before opening links.

![Sequence diagram for enforcing extension security and privacy](diagrams/sequence-security-enforcement.png)

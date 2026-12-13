# zonzo

> A Chrome browser extension for discovering local events by scraping sites like blogTO and processing them directly in the browser with Google's Prompt API.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Overview

`zonzo` helps you find, structure, and make sense of local events without sending scraped page data to a third-party server. It runs as a Google Chrome extension that extracts event listings from local event sites (such as [blogTO](https://www.blogto.com/events/)) and uses Chrome's built-in on-device AI ([Prompt API](https://developer.chrome.com/docs/ai/prompt-api)) to summarize, categorize, and organize event details right in your browser.

## Core Capabilities

- **Chrome Extension**: Runs natively in Google Chrome with local storage and on-demand or page-aware event discovery.
- **Local Event Scraping**: Extracts event titles, dates, venues, descriptions, and links from local event websites such as blogTO.
- **In-Browser AI (Google Prompt API)**: Uses Chrome's built-in `LanguageModel` / Prompt API to clean, normalize, tag, and summarize scraped event listings locally on your device.

## Prerequisites

- **Google Chrome** with Built-in AI / Prompt API support enabled.
- Familiarity with Chrome's [Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api) for local model availability and origin trial / flag requirements.

## Project Status

`zonzo` is in early initial setup. Architecture, extension manifest, scraping adapters, and Prompt API integration will be added incrementally as requirements and designs are defined.

## Repository Structure

```text
zonzo/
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

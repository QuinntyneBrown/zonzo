# Contributing to zonzo

Thank you for your interest in contributing to `zonzo`! Every contribution — whether it is a bug report, documentation improvement, scraper adapter, or Prompt API enhancement — is appreciated.

## Code of Conduct

This project adheres to the [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold these standards.

## Before You Start

- Read [AGENTS.md](AGENTS.md) and [README.md](README.md) to make sure your change aligns with `zonzo`'s core purpose: scraping local event sites (such as blogTO) and processing them in-browser via Google's Prompt API.
- Search existing [issues](https://github.com/QuinntyneBrown/zonzo/issues) and [pull requests](https://github.com/QuinntyneBrown/zonzo/pulls) to avoid duplicate work.
- For larger features or architectural changes, open an issue first to discuss the proposal before writing code.

## How to Contribute

### Reporting Bugs

Use the [Bug Report](.github/ISSUE_TEMPLATE/bug_report.yml) template and include:

- Clear reproduction steps.
- Expected vs. actual behavior.
- Chrome version and operating system.
- Whether Chrome's Built-in AI / Prompt API model is downloaded and enabled.
- The target site URL (e.g., blogTO) if the issue involves scraping.

### Suggesting Enhancements

Use the [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) template to describe the problem you want to solve, the proposed behavior, and how it fits `zonzo`'s scope.

### Submitting Pull Requests

1. Fork the repository and create a branch from `main` (e.g., `feat/blogto-scraper` or `fix/prompt-api-timeout`).
2. Keep pull requests focused on a single concern and delivered in small, verifiable slices.
3. Add or update tests and documentation for any behavior you change.
4. Ensure all checks, linters, and tests pass locally before pushing.
5. Open a pull request against `main` using the [Pull Request Template](.github/PULL_REQUEST_TEMPLATE.md).

## Commit Messages

Write clear, concise commit messages in the imperative mood (for example, `Add blogTO event list parser` or `Handle unavailable Prompt API gracefully`).

## License

By contributing to `zonzo`, you agree that your contributions will be licensed under the [MIT License](LICENSE).

# Security Policy

## Supported Versions

`zonzo` is currently under active initial development. Security fixes are applied to the `main` branch.

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, please report them privately using one of the following methods:

1. **GitHub Private Vulnerability Reporting**: Open a private security advisory under the repository's **Security** tab (`https://github.com/QuinntyneBrown/zonzo/security/advisories/new`).
2. **Email**: Send details to `quinntynebrown@gmail.com` with the subject line `[SECURITY] zonzo: <short summary>`.

Please include as much of the following information as possible:

- Type of vulnerability (e.g., XSS, unsafe DOM injection, overly broad extension permissions, prompt injection via scraped page content).
- Steps to reproduce or a proof-of-concept.
- Affected files, Chrome version, and extension configuration.
- Potential impact and any suggested remediation.

## What to Expect

- We aim to acknowledge receipt of your report within **3 business days**.
- We will investigate and provide a status update as soon as the issue is reproduced and assessed.
- Once a fix is ready, we will coordinate disclosure and credit you if desired.

## Security Considerations for Browser Extensions

Because `zonzo` scrapes untrusted third-party web pages and passes content to an in-browser LLM (Google's Prompt API):

- Treat all scraped HTML/text and model outputs as untrusted input.
- Request only the minimum Chrome extension host and API permissions required.
- Never execute or inject unsanitized HTML from scraped pages or AI responses into extension pages.

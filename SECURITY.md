# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability (such as XSS, unsafe URL handling, payload validation bypass, or storage issues), please do **not** open a public issue with exploit details.

Instead, report it privately via GitHub Security Advisories (the **Security → Report a vulnerability** tab on the repository).

## Security Design Notes

- machaa! stores all user data locally in IndexedDB and sends no network requests with user data (aside from optional user-triggered Google Drive photo uploads).
- URL-fragment payloads are compressed with `lz-string`, **not encrypted**.
- All decoded payloads and backup imports are validated with `zod` schemas with explicit size limits.
- Only `http:`, `https:`, `mailto:`, and `tel:` URL schemes are permitted for rendered links.
- Scanned QR codes never trigger automatic navigation to arbitrary external URLs.

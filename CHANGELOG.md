# Changelog

All notable changes to **PingMe** are documented in this file.

## [1.0.0] - 2026-12-31

### Added
- Onboarding welcome experience and local profile setup.
- Personal profile editor with avatar resizing, reorderable social links, and per-field sharing toggles.
- Home dashboard with prominent QR snapshot, quick stats, active event banner, recent connections, and one-tap QR modal.
- Backendless QR sharing using compact v1 JSON payloads compressed via `lz-string` in hash fragments (`#/p/...`).
- Standalone public digital profile page with `.vcf` export, link copy, and two-way contact exchange modal.
- In-app QR scanner using `html5-qrcode` (rear camera, gallery upload, manual paste import, strict validation, duplicate detection).
- Connections directory with search, event/tag/favourite filters, sorting, manual add/edit/delete, `.vcf` import/export, and private "How we met" notes.
- Events manager with active event auto-association and per-event connection views.
- Backup & restore (JSON export/import with merge or replace, CSV export, bundled `.vcf` export, local data wipe, last backup date).
- Installable offline PWA with bundled Inter font, service worker caching, icons, and offline indicator.
- Light, dark, and system themes with lime-green accent palette.
- Vitest test suite covering QR codec, vCard, duplicates, database services, and backup/restore.
- GitHub Pages deployment workflow and open-source community documentation.

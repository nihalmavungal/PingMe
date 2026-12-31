# machaa!

**Ini marakkanda!** · ഇനി മറക്കണ്ട!  
*Meet people. Remember connections.*

**machaa!** is a free, open-source, privacy-first personal networking app built with a playful Kerala-inspired neo-brutalist personality. Share your digital identity via QR code, exchange details two ways, and remember everyone you meet — with **no backend server, no central database, no mandatory accounts, and no analytics**.

## Features

- **Digital Profile & QR Sharing** — Build a personal profile with name, bio, role, organisation, contact info, photo, and social links. Choose exactly which fields appear in your compact `lz-string` URL-fragment QR code (`#/p/...`).
- **Two-Way Contact Exchange** — Anyone scanning your QR views your standalone public profile, can save directly to **machaa!**, download a `.vcf`, copy the link, or tap **Share Back** to show their own return QR without signing up.
- **In-App QR Scanner** — Rear camera (`html5-qrcode`), gallery image upload, manual paste import, read-only preview of shared details, and duplicate detection (*Nerathe kandittundallo!*).
- **Connections & Private Notes** — Search (*Aareya nokkunne?*), filter by event/tag/favourites, import/export `.vcf`, and record private **"How we met"** remarks stored locally.
- **Events Management** — Create events (including inline `+ New event` with dates while saving a connection) and set one active to auto-tag everyone you meet.
- **Optional Google Drive Photo Support** — Paste any Google Drive share link (auto-converted to a direct image URL), link your GitHub avatar automatically, embed a tiny `48×48` QR thumbnail, or use optional one-tap Google Drive upload (`drive.file` scope).
- **Backup & Restore** — JSON export/import (merge or replace; backward compatible with legacy `PingMe` / `MetYou` backups), CSV export, bundled `.vcf` export, and instant local wipe.
- **Installable Offline PWA** — Bundled Fredoka & Plus Jakarta Sans fonts, service worker caching, Light/Dark themes, and mobile-first bottom sheets.

## Getting Started

```bash
npm install
npm run dev
```

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and build production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run Vitest unit & database tests |

## Privacy & Compatibility

- **Local-only storage:** All profiles, connections, events, and notes stay in IndexedDB (`PingMeDB` retained for seamless upgrade without data loss).
- **QR compatibility:** Previously generated `#/p/...` QR links and shared profile URLs continue to work identically.
- **Encoding is not encryption:** Shared QR payloads use URL-safe `lz-string` compression inside `#`. Anyone holding a QR or link can read fields you marked as shareable.
- **Google Drive (`drive.file`):** Completely optional and triggered only when uploading/picking a photo in your own Drive. Access tokens remain in memory only. Read the full [Privacy Policy](https://nihalmavungal.github.io/PingMe/#/privacy).

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE).

**machaa! — Ini marakkanda!**

# PingMe

**Meet people. Remember connections.**

PingMe is a free, open-source, privacy-first personal networking web application that combines a digital business card with a local contact manager. It runs entirely in the browser with **no backend server, no database in the cloud, no user accounts, and no analytics**.

## Features

- **Digital Business Card** — Create a clean profile with name, bio, role, organisation, contact info, avatar, and reorderable social links.
- **Backendless QR Sharing** — Selected fields are serialized into a compact versioned JSON payload, compressed with `lz-string`, and embedded into the URL fragment (`#/p/...`).
- **Standalone Public Profile Page** — Anyone scanning your QR can view your card, download a `.vcf` vCard, copy the link, or send their own details back without installing the app or registering.
- **Two-Way Contact Exchange** — Recipients tap **Share Your Details** to generate a return QR code (or reuse their existing local PingMe profile).
- **In-App QR Scanner** — Camera scanning (`html5-qrcode`), gallery image upload, manual paste import, strict payload validation, and duplicate detection. Never auto-navigates to arbitrary URLs.
- **Connections Directory** — Search, filter by event/tag/favourites, sort by recent or name, import/export `.vcf`, and record private **"How we met"** notes.
- **Events Management** — Create events and set one as active so every newly saved contact is automatically associated with that event.
- **Backup & Restore** — Export/import full JSON backups (merge or replace), export CSV, export bundled vCards, view last backup timestamp, or wipe local data.
- **Installable Offline PWA** — Bundled Inter font, manifest, service worker, offline indicator, and responsive mobile-first UI (bottom navigation + collapsible desktop sidebar).

## Tech Stack

- React 19, TypeScript, Vite
- Tailwind CSS v4 + shadcn-style Radix UI primitives + Lucide React
- Dexie.js (IndexedDB)
- `qrcode.react` & `html5-qrcode`
- `lz-string` & `zod`
- `vite-plugin-pwa`
- React Router (HashRouter for static hosting)
- Vitest + `fake-indexeddb`

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and build production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run Vitest unit & database tests |

## Architecture

```
src/
  types/        Domain types & compact QR payload definition
  schemas/      Zod validation schemas for profile, QR payloads, and backups
  db/           Dexie database with versioning/migrations & CRUD services
  services/     qrCodec (lz-string), vCard generator/parser, duplicate detection
  lib/          Platform registry, URL sanitizers, avatar resizing, helpers
  hooks/        Reactive Dexie hooks, theme, online status, PWA install
  components/   UI primitives, navigation shell, forms, QR & scanner modules
  pages/        Onboarding, Home, Profile, PublicProfile, Scan, Connections, ContactDetail, Events, Settings
  test/         Vitest test suites
```

## Privacy & Security Limitations

- **Local-only storage:** All profiles, connections, events, and notes live in your browser's IndexedDB. Clearing browser storage or uninstalling the app can erase your data — export JSON backups regularly.
- **Encoding is not encryption:** Shared QR codes use `lz-string` compression inside the URL fragment (`#`). Anyone holding a QR code or link can read every field marked as shareable.
- **Snapshot QR codes:** Changing your profile requires re-sharing or re-printing your QR code.
- **Offline vs. first scan:** Once cached, PingMe works completely offline on your device. Someone opening your shared URL for the very first time on their phone may need an internet connection to load the web app.
- **Safe URL handling:** Social links and website URLs are restricted to `http:`, `https:`, `mailto:`, and `tel:` schemes.

## Optional: One-Tap Google Drive Photo Upload

PingMe already supports **pasting any Google Drive share link** (it automatically converts `drive.google.com/file/d/.../view` links into direct image URLs with zero setup).

To also enable **direct one-tap Upload & Pick from Google Drive** (stores photos in each user's own Drive `PingMe/` folder using the minimal `drive.file` scope — no backend required):

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a free project.
2. Enable the **Google Drive API**.
3. Configure the **OAuth consent screen** (External, add the non-sensitive `drive.file` scope, homepage `https://<user>.github.io/PingMe/`, and privacy policy `https://<user>.github.io/PingMe/#/privacy`).
4. Create an **OAuth Client ID** of type **Web application** and add your origin (e.g. `https://<user>.github.io` and `http://127.0.0.1:5173`) under **Authorized JavaScript origins**.
5. Add that Client ID as a GitHub Actions Repository Variable named `VITE_GOOGLE_CLIENT_ID` (in **Settings → Secrets and variables → Actions → Variables**), or paste it directly inside **Settings → Google Drive** in the app.

## GitHub Pages Deployment

1. Push this repository to GitHub.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds the app with `VITE_BASE_PATH` set to your repository subpath and deploys `dist/` automatically on pushes to `main`.

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE).

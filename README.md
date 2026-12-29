# Fiskur

[![CI](https://github.com/zeldwaif/fiskur/actions/workflows/ci.yml/badge.svg)](https://github.com/zeldwaif/fiskur/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![PWA](https://img.shields.io/badge/PWA-offline--capable-2dd4bf)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**Fishing maps, verified catch logs and live conditions for Toronto and Lake Ontario.**
Built at a hackathon by Jacob Shi and Daniel Zhang, then developed further. It's an installable
progressive web app that keeps working with no signal, because that's where fishing happens.

**Live demo:** [fiskur-app-jacob.netlify.app](https://fiskur-app-jacob.netlify.app). No sign-up needed; on a phone, add it to
your home screen to install it.

![Fiskur landing screen](docs/screenshots/landing.jpg)

## Features

- **Log a catch where it happened.** Shift-click (or long-press) the map to pin a catch to the exact
  coordinate, with species, size, notes and a photo.
- **Catch verification from the photo itself.** A hand-written EXIF parser reads the photo's own GPS
  and capture time and cross-checks them against what you logged: *Verified*, *Partly verified*,
  *Unverified* or *Doesn't match*, each with a plain-language reason.
- **A leaderboard that can't be gamed with fake catches.** Only verified catches count, and anglers
  are ranked on species diversity, release rate and consistency, not only the biggest fish.
- **What to target right now.** Live weather and real sunrise/sunset feed a transparent rule set,
  and every recommendation shows the rules that fired.
- **Works offline.** Catches, photos and spots save locally; Conditions shows the last weather it
  fetched, labelled with the time; viewed map tiles are cached.
- **Your data stays yours.** Download a full backup (photos included), restore it on another device,
  export the log as CSV, or erase everything.
- **Settings:** Dark Marine or Classic theme, metric or imperial units.

| Catch log | Conditions, offline |
| --- | --- |
| ![Catch log](docs/screenshots/catch-log.jpg) | ![Conditions while offline](docs/screenshots/conditions-offline.jpg) |

![Mobile views](docs/screenshots/mobile.jpg)

## Engineering decisions

| Problem | Decision |
| --- | --- |
| Verification has to read metadata before the image is downscaled (the canvas strips EXIF) | A ~120-line, dependency-free JPEG/TIFF parser (`src/features/catches/exif.ts`) that walks the APP1 segment, handles both byte orders, and degrades to "no data" on any malformed file instead of throwing |
| Missing EXIF is normal (many phones strip GPS) | Only a *contradiction* lowers trust; a missing signal never counts against the angler |
| localStorage holds ~5 MB, so photos stored as base64 ran out after ~25 catches and later saves vanished on refresh | Photos are stored as Blobs in **IndexedDB**, catches keep only a `photoId`, and older inline photos migrate automatically on startup |
| Stale weather that looks live is worse than none | The offline fallback lives in app code, not the service worker, so cached data is always labelled with its time |
| Lake Ontario is effectively non-tidal | The tide panel from the original saltwater design was removed and replaced with daylight feeding windows |
| A numeric "score 5" implies precision the heuristic doesn't have | Recommendations show *Strong / Good / Fair match* plus the reasons, and scores can go down as well as up |
| Map vendors change and free tiers end | One `MapProvider` interface with OpenLayers (free, keyless), Google Maps and demo implementations, chosen in a single factory |

## Stack

React 18 · TypeScript (strict) · Vite · OpenLayers (OpenStreetMap + Esri imagery) · Open-Meteo
weather and daylight · IndexedDB · vite-plugin-pwa (Workbox) · Vitest · GitHub Actions

## Run it

```bash
npm install
npm run dev        # dev server
npm test           # unit tests
npm run typecheck  # TypeScript
npm run build      # production build
npm run preview    # serve the build (needed to try offline mode)
```

No API keys are needed. Optionally, add `VITE_GOOGLE_MAPS_API_KEY` to `.env.local` to use Google imagery.

## Tests

Vitest covers the parts where a bug would quietly mislead the user: the EXIF parser (against a JPEG
built byte by byte, in both byte orders), catch verification and distance, leaderboard
qualification and ranking, unit conversion, and the offline cache fallback. CI runs typecheck,
tests and a production build on every push and pull request.

## Project structure

See [`docs/DEVELOPERS.md`](docs/DEVELOPERS.md) for the module layout and how to add features, and
[`docs/FEATURE_CHECKLIST.md`](docs/FEATURE_CHECKLIST.md) for what's built and what's next
(accounts and sync, regulations by zone, safety alerts).

## License

MIT

# Fiskur

Fishing intelligence, maps, and logs for Toronto and Lake Ontario.
*by jacob shi and daniel zhang* · built at a hackathon, then kept going.

Fiskur maps your spots, logs your catches pinned to the exact point on the map, checks a
catch photo's own GPS and timestamp to verify it, and ranks what's worth targeting right
now from live weather and daylight. It's an installable PWA that works with no signal.

## What's new

- **Dark Marine design.** A new default theme built on the existing design tokens: deep lake
  navy, teal accents, Inter type, icons in the navigation. The original black-and-white
  template is still available as "Classic" in Settings.
- **Photos can't silently disappear any more.** Catch photos now live in IndexedDB instead of
  localStorage, which held only about 5 MB (roughly 20–30 photos). Existing inline photos are
  migrated automatically on first launch.
- **Backup, restore and export.** Download a complete JSON backup (photos included), restore
  it on another device, export the catch log as CSV, or erase everything.
- **Offline.** Logging catches, photos and spots works with no signal. Conditions falls back to
  the last weather and daylight it fetched, clearly labelled with the time, and the header
  shows when you're offline. Map tiles you've viewed are cached by the service worker.
- **Settings.** Theme, metric or imperial units (display only; catches are stored in cm/kg),
  and the landing screen now shows on your first visit only, unless you turn it back on.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add VITE_GOOGLE_MAPS_API_KEY for Google imagery
npm run dev
```

Without a key the map uses free OpenStreetMap and Esri imagery; every control still works.

## Scripts
- `npm run dev` — start the dev server
- `npm run build` — typecheck + production build
- `npm run preview` — serve the production build (needed to try the offline service worker)

## Where things live
See `docs/DEVELOPERS.md` for structure and how to add features, routes, nav items, map layers,
and themes, and `docs/FEATURE_CHECKLIST.md` for what's built and what's next.

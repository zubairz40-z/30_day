# My 30-Day Reset

A private, offline-first daily emotional growth tracker (React + Vite + TypeScript, Tailwind, Dexie/IndexedDB, PWA).

## Run

```bash
npm install
npm run dev        # development server (http://localhost:5173)
npm run build      # production build into dist/
npm run preview    # serve the production build (http://localhost:4173) — use this to test offline/PWA
```

## Tests

```bash
npm test           # unit tests: Dhaka date maths, 29-task completion
npm run e2e        # Playwright: iPhone 15 (WebKit) + Pixel 7 (Chromium)
```

## Data

All data lives in IndexedDB on the device (database `my-30-day-reset`):
- `meta` — start date, settings, last backup time
- `days` — one record per Dhaka calendar date: checkbox tasks, six reflections, free writing
- `weekly` — weekly self-assessment scores and reflections, per programme cycle

Back up and restore from Settings (JSON). The journal can be exported as Markdown.

## Hosting

Service workers (offline support) require HTTPS (or localhost). To use it on an iPhone, deploy `dist/` to any static
HTTPS host. No server-side code is needed and no data is ever sent to the host.

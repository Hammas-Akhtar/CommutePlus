# CommutePlus

CommutePlus is a React and TypeScript application for local journey planning, route playback and intercity booking.

## Run locally

Use Node.js 24 and npm.

```sh
npm install
npm run dev
```

Open the URL printed by Vite, usually [http://127.0.0.1:5173/](http://127.0.0.1:5173/).

```sh
npm run typecheck
npm test
npm run data:validate
npm run build
npm run preview
```

## Accounts and saved data

Signup and login run in the browser. Account records and session state are stored in local storage. Passwords are stored as salted PBKDF2 hashes using the Web Crypto API. A session expires after 30 days. No external identity provider or server is used, so this is a client-side project account flow rather than server-enforced authentication.

Bookings are stored in the same browser and filtered by the signed-in account. Confirmed bookings share seat availability so two local accounts cannot reserve the same seat. Logout clears only the current session; account and booking records remain on the device.

## Device location

The journey planner starts with Current Location and requests a one-time browser position. If permission is denied, unavailable or times out, the planner offers a retry and manual location entry. The planner does not display an inferred neighbourhood or substitute coordinates.

The route search matches the device fix to the nearest supported service area to estimate route geometry. Fixes more than 8 km from the nearest area are outside the available network. An optional reverse geocoding endpoint can be configured with `VITE_REVERSE_GEOCODE_URL`; it is called only when the user explicitly requests a place-name lookup. The browser position remains in memory and is not stored in local storage.

## Journey and booking data

The local network and intercity schedules are project data. Journey playback uses the route records in `src/data/demo/network.json`. Intercity bookings, fares, seat inventory and ticket records are saved locally; no payment is processed and no operator reservation is submitted. Passenger fields use the project’s example email and phone formats.

The ticket preview and downloadable A4 PDF use the same booking-derived ticket data and vector layout. The QR code encodes the booking reference and journey details.

## Deployment

Static hosting must serve the SPA entry for application routes such as `/login`, `/signup`, and `/bookings`. Configure any optional reverse-geocoding endpoint before starting or building Vite, and follow that provider’s terms and privacy requirements.

### Vercel settings

- Framework preset: **Vite**
- Root directory: repository root (`.`)
- Install command: `npm ci`
- Build command: `npm run build`
- Output directory: `dist`
- Required environment variables: none
- Optional environment variable: `VITE_REVERSE_GEOCODE_URL` (a public endpoint URL, never a secret)

`vercel.json` sends application paths to the built SPA entry point. Vercel’s HTTPS deployment satisfies the browser secure-context requirement for Geolocation; visitors still need to allow location access. Local storage is isolated by browser origin, so accounts and bookings created on localhost do not transfer to the Vercel domain.

### GitHub Pages settings

The `main` branch workflow at `.github/workflows/deploy.yml` installs dependencies with `npm ci`, runs `npm test`, builds with `npm run build`, then deploys `dist/` with the official GitHub Pages Actions. Vite uses `/CommutePlus/` when running in GitHub Actions, while local development and Vercel builds remain rooted at `/`. `public/404.html` restores deep links before React Router starts, so existing routes can be opened or refreshed on GitHub Pages.

To enable Pages for the repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. Then check the Actions tab for the `Deploy CommutePlus to GitHub Pages` workflow. Do not treat the site as live until its deploy job succeeds.

Expected GitHub Pages URL: `https://hammas-akhtar.github.io/CommutePlus/`. GitHub Pages is HTTPS, which permits the browser Geolocation API when a visitor grants permission. Local storage is origin-specific: accounts and bookings from localhost or Vercel must be created again on the GitHub Pages origin.

## Data and code

- `src/data/demo/network.json` contains the local journey network and intercity schedules.
- `src/data/auth.ts` stores local account and session records.
- `src/data/bookings.ts` handles booking validation, persistence, cancellation and seat availability.
- `src/data/location.ts` and `src/lib/geography.ts` handle device positions and approximate route matching.
- `src/lib/planner.ts` handles journey matching, stage generation and playback state.
- `src/lib/ticket.ts`, `src/lib/ticket-layout.ts` and `src/lib/ticket-pdf.ts` generate the ticket model, preview and PDF.
- `npm run data:generate` regenerates the JSON from the authored seeds.

See [verification results](docs/TEST_RESULTS.md) and [data notes](docs/DATA_NOTES.md).

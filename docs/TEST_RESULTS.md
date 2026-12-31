# Verification

## Automated checks

- `npm run typecheck` passed.
- `npm test` passed all 10 tests.
- `npm run data:validate` passed for 7 locations, 9 local routes and 112 intercity trips.
- `npm ls --depth=0` completed without missing or invalid direct dependencies.
- `npm run build` passed, including the production TypeScript check and Vite bundle.

The tests cover salted local account storage, duplicate signup rejection, credential checks, logout and session restoration; device-location permission errors and retries; route search and journey playback; booking validation, seat persistence, cross-account seat conflicts and cancellation; and PDF ticket data, PDF structure and QR decoding with `jsqr`.

## Manual browser checks

Manual browser flows, console inspection and viewport checks were not completed in this environment because the computer-use browser connector reported that local browser access is unavailable. Successful physical GPS acquisition and an optional external reverse-geocoding request were also not available. Device location callbacks, denial, timeout and retry behaviour were covered with automated tests.

## Tooling

No ESLint script or ESLint configuration is present in this project. TypeScript strict checks, the unit suite, data validation and the production build are the available automated quality checks.

## Application boundaries

Accounts, sessions, bookings and preferences are stored in browser local storage. Authentication is client-side and is not a server security boundary. The transport network and schedule data are project data; no operator reservations, payments or live tracking are connected.

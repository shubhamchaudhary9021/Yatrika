# Testing report

## Honest status
The test suites below are **written but have NOT been executed yet**. The environment that generated this code had no internet access, so dependencies could not be installed and nothing could be run. Only static checks were done: every backend file passes `node --check`, every frontend file compiles with esbuild, and the frontend bundles with all imports resolving. **No test pass/fail result is claimed.**

Run the tests, fix any failures, then fill in the "Results" table with your real output.

## Backend: Jest + Supertest + in-memory MongoDB (`backend/tests`)
```
cd backend && npm install && npm test
```
`mongodb-memory-server` downloads a MongoDB binary on the first run (needs internet, ~100 MB). Tests use a throw-away database, never Atlas.

| File | Covers (≈ test cases) |
|---|---|
| `auth.test.js` (18) | registration, bcrypt hashing, weak password, duplicate email, no self-registered admin, pending organizers, login, same 401 message, suspended users, missing/invalid/expired JWT, logout revocation, profile, change password, health, JSON 404 |
| `catalog.test.js` (16) | destination list/search/filters/featured, get by id (404/400), admin-only CRUD, validation, delete-in-use; package visibility until approved, approval flow, role/ownership checks, validation, edit→re-approval, filters, availability, delete with bookings, `/packages/mine` |
| `bookings.test.js` (18) | server-side total (ignores client), unique ref, roles, date validation, capacity, per-date capacity, **5 simultaneous requests cannot oversell**, history privacy, cancellation frees seats, 7-day rule, organizer confirm/complete/reject, invalid transitions, other organizer blocked, admin override, re-activation on full departure refused, organizer stats |
| `personal.test.js` (17) | trips CRUD + itinerary persistence, privacy between users, validation; expenses CRUD, summary/over-budget, validation, privacy, cascade delete; reviews (completed-trip rule, moderation, duplicates, bounds, permissions); saved items (idempotent, remove, per-user) |
| `admin.test.js` (11 + parametrised) | admin-only routes for traveller/organizer/admin/anonymous, stats and revenue rules, no password hashes in user list, organizer approval, suspension, self-protection, delete rules, contact form, public directory has no emails |

## Frontend: Vitest + Testing Library (`tests/smoke.test.jsx`)
```
npm install && npm test
```
The API client is mocked with fixture data. Checks that all public/traveller/organizer/admin routes render, role protection works, no application data is written to localStorage, and a server-down error screen appears. It does **not** test the real server or real user flows end to end.

## Manual acceptance checklist (do this after the automated tests)
- [ ] Register traveller → log in → refresh page (session persists) → log out
- [ ] Register organizer → see "pending"; admin approves; organizer creates package; admin approves it; it appears in Packages
- [ ] Traveller books (2 travellers) → total = price×2 + 5% → organizer sees it and accepts → traveller sees "confirmed"
- [ ] Book until sold out → 409 message; cancel → seats return
- [ ] Trip planner saves to My Trips; edit itinerary; refresh keeps it
- [ ] Expenses add/edit/delete; budget bar updates
- [ ] After a completed booking, submit review → admin approves → shows on package
- [ ] Save/unsave destination and package
- [ ] Delete `yatrika.token` in DevTools / wait for expiry → UI shows "session expired" and redirects to login
- [ ] Mobile width layout still fine

## Results (fill in)
| Suite | Command | Date | Passed / Total | Notes |
|---|---|---|---|---|
| Backend | `cd backend && npm test` | | | |
| Frontend | `npm test` | | | |
| Production build | `npm run build` | | | |

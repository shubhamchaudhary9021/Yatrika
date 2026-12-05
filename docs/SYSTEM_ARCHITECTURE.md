# System Architecture

## Current (frontend only)
```
Browser (React SPA)
 ├─ Pages / Components
 ├─ AppContext  ── reads/writes ──> localStorage ("yatrika.demo.v1")
 └─ services/api.js (placeholder, unused until backend exists)
```

## Target (full MERN)
```
React SPA (Vercel)  ──HTTPS/JSON──>  Express API (Render)  ──Mongoose──>  MongoDB Atlas
   │  Authorization: Bearer <JWT>        │ middleware: auth → role → ownership → validation
   └─ Context + api.js                   └─ controllers → models; central error handler
```

## Layers
1. **Presentation:** React pages and components (`src/pages`, `src/components`).
2. **State:** `AppContext` today (demo store). Replace its actions with API calls later.
3. **API client:** `src/services/api.js` attaches the JWT and calls `VITE_API_URL`.
4. **Backend (to build):** `server/` with `config`, `models`, `controllers`, `routes`, `middleware`, `utils`.
5. **Database:** MongoDB Atlas collections described in DATABASE_DESIGN.md.

## Request flow (booking example)
Traveller submits booking → `POST /api/bookings` with JWT → `auth` verifies token → `authorize('traveller')` → validation → availability check → create Booking → 201 JSON → UI shows confirmation.

## Role protection (important)
Frontend `RequireRole` only hides screens. **Your backend must enforce roles and ownership on every protected route.**

## Migration plan from demo to real API
1. Build backend and test with Postman.
2. Replace `login/register/logout` in AppContext with `/api/auth/*` and store the JWT.
3. Replace each `set('collection', ...)` call with the matching REST call, then refresh state from the response.
4. Remove the seed/reset logic (keep a separate seed script on the server).

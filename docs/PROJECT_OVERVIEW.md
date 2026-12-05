# Project overview

**Yatrika** is a travel platform where travellers discover destinations and book packages, organizers publish packages, and admins moderate the marketplace.

## Architecture
```
React (Vite, Tailwind, React Router)  ──HTTPS/JSON + JWT──▶  Express API  ──Mongoose──▶  MongoDB Atlas
  src/services/api.js (fetch client)                         backend/ (routes → middleware → controllers → models)
  src/context/AppContext.jsx (API-backed state)
```
- **Frontend state:** `AppContext` loads the collections each role is allowed to see from the API, exposes `act.*` actions (each calls the API, shows the server's error message on failure, then reloads data), handles the JWT and expired sessions, and shows loading / error-retry screens.
- **Backend layers:** `routes/` map URLs to `middleware/` (JWT `protect`, role `authorize`, zod `validate`) and `controllers/`; `models/` define schemas and indexes; `utils/seats.js` does atomic seat reservation.

## Feature → where it lives
| Feature | Backend | Frontend |
|---|---|---|
| Auth, roles, profile | `controllers/auth.js`, `middleware/auth.js` | `pages/Auth.jsx`, `AppContext` |
| Destinations / packages | `controllers/destinations.js`, `packages.js` | Destinations, Packages, Admin, Organizer pages |
| Booking (simulated payment) | `controllers/bookings.js`, `utils/seats.js` | `pages/Booking.jsx`, Traveller / Organizer / Admin tables |
| Trip planner, itinerary | `controllers/trips.js` | `Planner.jsx`, `Traveller.jsx` |
| Expenses & budget | `controllers/expenses.js` | `Budget.jsx` |
| Reviews, saved | `controllers/reviews.js`, `saved.js` | Packages detail, Cards, Saved |
| Dashboards | `admin.js`, `organizer.js` | `Admin.jsx`, `Organizer.jsx` |

## Security
bcrypt hashing; JWT with server-side revocation (`tokenVersion`); role + ownership checks on every route; zod validation; Helmet; CORS allow-list; rate limiting (global and stricter on login/register); safe error handler (no stack traces to clients); secrets only in environment variables; admin accounts cannot be self-registered; seed never creates a default admin.

## Known limitations (be upfront about these)
- Payments are simulated; no payment gateway.
- No email: password reset by email and booking emails are not implemented (Forgot-password page explains this; users can change password from Profile).
- The itinerary generator and Assistant are rule-based demos, not real AI.
- Package images are stored as small data-URLs in MongoDB (≤ ~1 MB); a real product would use object storage.
- Lists are not paginated (capped at 500–1000 records).
- Tests have not been run by the author of this code; see `TESTING_REPORT.md`.

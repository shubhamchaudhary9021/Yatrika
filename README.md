# Yatrika: Smart Travel Management & Booking Platform

MERN capstone project: React + Vite + Tailwind frontend, Node/Express REST API, MongoDB Atlas (Mongoose), JWT auth with three roles (Traveller, Organizer, Admin).

> **Status:** frontend and backend are fully implemented and wired together. The frontend no longer uses localStorage for application data (only the JWT is stored in the browser). Payments are **simulated**: no card data is collected and no money moves.
> **Test status:** backend and frontend test suites are written, but they were **not executed** where this code was generated (no network for `npm install`). Run them yourself and record results in `docs/TESTING_REPORT.md`.
> **Authorship:** the backend code and its integration were AI-generated at the project owner's request after confirming the institution allows it. Disclose this in your report/viva as your institution requires.

## Quick start

```bash
# 1. Backend
cd backend
cp .env.example .env        # fill MONGODB_URI and JWT_SECRET (see docs/BACKEND_SETUP.md)
npm install
npm run seed                # destinations + packages (+ admin if SEED_ADMIN_* set)
npm run dev                 # http://localhost:5000/api/health

# 2. Frontend (new terminal, project root)
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

## Scripts

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run dev` / `npm start` | run API (nodemon / node) |
| backend | `npm run seed` | safe seed (never deletes data) |
| backend | `npm test` | Jest + Supertest against an in-memory MongoDB |
| root | `npm run dev` / `npm run build` | Vite dev server / production build |
| root | `npm test` | Vitest frontend smoke tests (API mocked) |

## Roles

- **Traveller**: browse, book, cancel, plan trips, track expenses, review, save.
- **Organizer**: registers as *pending*; after admin approval creates packages (which need admin approval), manages bookings.
- **Admin**: users, organizers, packages, destinations, bookings, review moderation, reports.

There is no default admin. Create the first one with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `backend/.env` before `npm run seed`.

## Docs

`docs/`: BACKEND_SETUP, API_DOCUMENTATION, DATABASE_DESIGN, TESTING_REPORT, DEPLOYMENT_GUIDE, PROJECT_OVERVIEW, VIVA_QUESTIONS (plus the original REQUIREMENTS / SYSTEM_ARCHITECTURE / TESTING_CHECKLIST).

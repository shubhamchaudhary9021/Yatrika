# Viva questions (with short answers)

## Architecture
1. **What is the MERN stack here?** MongoDB Atlas (data), Express (REST API), React (UI), Node (runtime). Frontend and backend are separate deployments talking JSON over HTTPS.
2. **Why a separate `AppContext` and `api.js`?** One place for server calls, token handling and expiry; pages stay simple.
3. **Why controllers, routes and middleware?** Separation of concerns: routes declare URL + guards, controllers hold business logic, middleware is reusable (auth, validation).
4. **Why `app.js` separate from `server.js`?** Tests import the app without opening a port or DB connection.

## Authentication & security
5. **How is a password stored?** Hashed with bcrypt (salted, slow); the hash is never returned (`select:false` and removed in `toJSON`).
6. **How does JWT auth work?** Login returns a signed token (`sub`, `role`, `v`); the client sends `Authorization: Bearer`; `protect` verifies the signature/expiry and loads the user.
7. **JWTs are stateless, so how does logout work?** `tokenVersion` is stored on the user and in the token; logout/password change increments it, so older tokens fail the check.
8. **Authentication vs authorization?** Who you are vs what you may do. `protect` = authentication; `authorize(roles)` and ownership checks = authorization.
9. **How do you stop a traveller editing someone else's trip?** Controllers load the trip and compare `userId`; mismatch returns 404 (doesn't reveal it exists).
10. **Why the same message for wrong email and wrong password?** Prevents account enumeration.
11. **What do Helmet, CORS and rate limiting do?** Helmet sets safe HTTP headers; CORS allows only configured frontend origins; rate limiting slows brute force.
12. **Where are secrets kept?** Environment variables (`.env` locally, Render dashboard in production); `.env` is git-ignored.
13. **Can someone register as admin?** No; the register schema only allows traveller/organizer. The first admin comes from the seed using env variables.

## Data & booking
14. **Why does the server compute the price?** Never trust the client; it could send any total. Server uses stored price × travellers + 5% GST.
15. **How do you prevent overbooking?** Atomic `$inc` on a seat-inventory row with a capacity guard and a unique (package, date) index; concurrent requests cannot both succeed. Tested with parallel requests.
16. **What happens to seats on cancel/reject?** They are released with a negative `$inc`; re-activating re-reserves and can fail with 409.
17. **Why a unique index on reviews (package, user)?** Enforces one review per traveller at the database level, even under race conditions.
18. **Why is the itinerary embedded in the trip?** Always read/written together, bounded size; avoids joins.
19. **When is a booking's revenue counted?** Only `confirmed` and `completed` bookings; payment is simulated.
20. **Why can't packages with bookings be deleted?** To keep booking history consistent; set seats to 0 instead.

## Frontend
21. **How does the UI handle an expired token?** `api.js` sees 401 on an authenticated call, `AppContext` clears the session and shows a message; `RequireRole` redirects to login.
22. **How do you avoid fake success messages?** Actions show success only after the API call resolves; failures show the server message.
23. **Is anything stored in localStorage?** Only the JWT.

## Testing & deployment
24. **How is the backend tested?** Jest + Supertest against an in-memory MongoDB; covers auth, authorization, bookings, concurrency, trips, expenses, reviews, saved items, admin.
25. **Why CORS errors after deploying?** `CLIENT_URL` on Render must exactly match the Vercel origin.
26. **Why does the first request on Render take long?** Free instances sleep when idle.

## Honest-use questions
27. **What parts did you generate with AI, and what did you verify yourself?** *(Answer truthfully. The backend and integration were AI-generated with the institution's permission; be ready to explain every file.)*
28. **What would you add next?** Real payment sandbox, email (password reset, confirmations), pagination, image storage, notifications, CI.

# Database design (MongoDB Atlas, database `yatrika`)

| Collection | Key fields | Indexes / rules |
|---|---|---|
| **users** | name, email, passwordHash (bcrypt, never returned), role, status (active/pending/suspended), phone, city, bio, tokenVersion | unique email; tokenVersion bump revokes JWTs |
| **destinations** | name, country, category, perDay, best, rating, desc, attractions[], activities[], tips[], domestic, featured, image | text index (name, country, desc); category/featured/domestic |
| **packages** | title, destId→destinations, organizerId→users, days, price, seats (capacity per departure), types[], includes[], excludes[], status, baseRating, image | destId, organizerId, status; title text |
| **bookings** | ref (unique), packageId, userId, organizerId (copied from package), travelDate, travellers, subtotal, tax, total, status, payment (simulated), lead{}, others[] | ref unique; userId, organizerId, packageId, status |
| **seatinventories** | packageId, date, booked | **unique (packageId, date)**; changed only with atomic `$inc` |
| **trips** | userId, title, destId, start, end, travellers, budget, type, accommodation, itinerary[] (embedded day objects with activities and notes) | userId |
| **expenses** | userId, tripId, category, title, amount, date | userId, tripId |
| **reviews** | packageId, userId, rating 1-5, comment, status (pending/approved/hidden) | **unique (packageId, userId)** |
| **saveditems** | userId, type, refId | **unique (userId, type, refId)** |
| **contactmessages** | name, email, subject, message | admin-only read |

`seatinventories` and `contactmessages` are supporting collections beyond the 8 core models.

## Relationships
users 1—N packages (organizer) · destinations 1—N packages · packages 1—N bookings · users 1—N bookings · users 1—N trips 1—N expenses · packages 1—N reviews · users 1—N saveditems.

## Design decisions
- **No overselling.** Booking calls `updateOne({packageId,date,booked:{$lte:seats-n}},{$inc:{booked:n}},{upsert:true})`. If the departure is too full, the filter does not match, the upsert tries to insert a duplicate (packageId,date) and the unique index rejects it → HTTP 409. This is atomic under concurrent requests without needing transactions.
- **Server-side pricing.** The client sends no amounts; `total = price × travellers + 5% GST` is recomputed from the stored package price.
- **Seats held by** `pending`, `confirmed`, `completed`; released by `cancelled`, `rejected`.
- **Ownership** is enforced in controllers (queries filter by `userId`/`organizerId`); other users' records return 404.
- **Itinerary** is embedded in the trip document because it is always read and written with the trip.
- Revenue = sum of `confirmed` + `completed` booking totals (simulated money).

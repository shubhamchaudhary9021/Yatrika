# API documentation

Base URL: `http://localhost:5000/api`. JSON in/out. Authenticated routes need `Authorization: Bearer <JWT>`.
Errors: `{ "message": "...", "errors": [{ "field", "message" }] }` with status 400 (validation), 401 (no/expired token), 403 (role/ownership/suspended), 404, 409 (conflict, e.g. sold out), 429 (rate limit), 500.
Roles: **T** traveller, **O** organizer, **A** admin.

## Auth
| Method & path | Access | Notes |
|---|---|---|
| POST `/auth/register` | public | `{name,email,password,role: traveller\|organizer,phone?}`. Password 8+ chars with letters and numbers. Organizers start `pending`. Admin cannot self-register. → `{token,user}` |
| POST `/auth/login` | public | `{email,password}` → `{token,user}`. Same 401 message for unknown email and wrong password. Suspended → 403 |
| POST `/auth/logout` | any | bumps `tokenVersion`, revoking every token issued earlier |
| GET `/auth/me` | any | current user |
| PATCH `/auth/profile` | any | `{name?,phone?,city?,bio?}` (role/email cannot be changed) |
| POST `/auth/change-password` | any | `{currentPassword,newPassword}` → new token; old tokens revoked |

## Destinations
| GET `/destinations` | public | query: `q, category, country, location, featured=true, domestic=true\|false` |
|---|---|---|
| GET `/destinations/:id` | public | |
| POST / PUT `/destinations[/:id]` | A | `{name,country,category,perDay,desc(20+),attractions[],activities?,tips?,best?,rating?,featured?,image?}` |
| DELETE `/destinations/:id` | A | 409 if used by a package or trip |

## Packages
| GET `/packages` | public | approved only. query: `q, destId, type, minPrice, maxPrice, minDays, maxDays, sort=low\|high\|days` |
|---|---|---|
| GET `/packages/mine` | O | own packages, all statuses |
| GET `/packages/:id` | public* | non-approved visible only to owner/admin |
| GET `/packages/:id/availability` | public | seats left for the next 8 departures |
| POST `/packages` | O (active), A | created as `pending` |
| PUT `/packages/:id` | owner, A | organizer edits go back to `pending` |
| PATCH `/packages/:id/seats` | owner, A | `{seats}`; cannot go below seats already booked |
| PATCH `/packages/:id/status` | A | `{status: pending\|approved\|rejected}` |
| DELETE `/packages/:id` | owner, A | 409 if the package has any booking |

## Bookings (simulated payment)
| POST `/bookings` | T | `{packageId,travelDate,travellers 1-10,lead{name,email,phone},others?[]}`. Server computes `subtotal = price × travellers`, `tax = 5%`, `total`; checks the date is a listed departure; reserves seats atomically (409 when sold out); generates `YTR-xxxxxx` |
|---|---|---|
| GET `/bookings/mine` | any | own bookings |
| GET `/bookings/organizer` | O | `{bookings, travellers}` for own packages |
| GET `/bookings/admin` | A | all bookings |
| GET `/bookings/:id` | owner, package organizer, A | others get 404 |
| PATCH `/bookings/:id/status` | see below | `{status}` |

Status rules: **Traveller** may only `cancel` own `pending/confirmed` booking ≥ 7 days before departure. **Organizer** (own packages): `pending → confirmed\|rejected`, `confirmed → completed\|cancelled`. **Admin**: any change. Moving into `cancelled/rejected` releases seats; moving back re-reserves (409 if full).

## Trips, expenses (private to the logged-in user)
| GET/POST `/trips`, GET/PATCH/DELETE `/trips/:id` | any | trip `{title,destId,start,end,travellers?,budget?,type?,accommodation?,itinerary?[]}`; itinerary days are stored in MongoDB; deleting a trip deletes its expenses. Other users' trips → 404 |
|---|---|---|
| GET `/expenses?tripId=` , POST `/expenses`, PUT/DELETE `/expenses/:id` | any | `{tripId,category,title,amount>0,date}`; categories Accommodation, Transportation, Food, Activities, Shopping, Other |
| GET `/expenses/summary/:tripId` | any | `{budget,spent,remaining,overBudget,byCategory[]}` |

## Reviews, saved, misc
| GET `/reviews` | public | approved reviews (`?packageId=`) |
|---|---|---|
| GET `/reviews/mine` | any | |
| POST `/reviews` | T | `{packageId,rating 1-5,comment 10+}`; requires a **completed** booking; one per traveller per package (409); starts `pending` |
| DELETE `/reviews/:id` | author, A | |
| GET `/admin/reviews`, PATCH `/admin/reviews/:id` | A | `{status: pending\|approved\|hidden}` |
| GET `/saved`, POST `/saved` `{type: destination\|package, refId}`, DELETE `/saved/:type/:refId` | any | saving twice is idempotent |
| GET `/directory` | public | `[{id,name,role,city}]` for organizers and reviewers only (no emails) |
| POST `/contact` | public | `{name,email,subject,message 15+}` stored in MongoDB |
| GET `/health` | public | `{status,database,uptime}`; 503 when MongoDB is down |

## Organizer & Admin
| GET `/organizer/stats` | O | totals and per-package bookings, travellers, revenue |
|---|---|---|
| GET `/admin/stats` | A | users, organizers, packages, destinations, bookings, revenue (confirmed + completed only), revenue by month, bookings by status, pending counts |
| GET `/admin/users`, PATCH `/admin/users/:id/status` `{active\|pending\|suspended}`, DELETE `/admin/users/:id` | A | cannot change/delete yourself; cannot delete admins; 409 if user has bookings/packages (suspend instead) |
| GET `/admin/packages`, `/admin/messages` | A | |

Rate limits: 600 requests / 15 min / IP on `/api`; 30 / 15 min on login and register.

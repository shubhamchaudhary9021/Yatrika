# Backend setup

## 1. Get a MongoDB Atlas connection string
1. Create a free account at https://www.mongodb.com/cloud/atlas and a **free (M0) cluster**.
2. **Database Access → Add New Database User**: choose a username and a strong password (autogenerate is fine). Role: *Read and write to any database*. Save the password; you will not see it again.
3. **Network Access → Add IP Address**: for local work choose *Add Current IP Address*. For Render use `0.0.0.0/0` (Render's outbound IPs are not fixed on the free plan); this is safe only because the database user has a strong password.
4. **Database → Connect → Drivers**: copy the `mongodb+srv://...` URI.
5. Put the **database name `yatrika`** in the path: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/yatrika?retryWrites=true&w=majority`. Special characters in the password must be URL-encoded (`@` → `%40`).

## 2. Configure `backend/.env`
```
cp backend/.env.example backend/.env
```
| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | yes | URI from step 1 |
| `JWT_SECRET` | yes | 32+ chars. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no | default `7d` |
| `CLIENT_URL` | yes | frontend origin(s), comma separated, e.g. `http://localhost:5173` |
| `PORT` | no | default 5000 (Render sets it) |
| `BCRYPT_ROUNDS` | no | default 12 |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (10+ chars), `SEED_ADMIN_NAME` | no | only used by `npm run seed` to create the first admin |

`.env` is git-ignored. Never commit it or paste the URI in chat/screenshots.

## 3. Run
```
cd backend && npm install && npm run seed && npm run dev
curl http://localhost:5000/api/health      # {"status":"ok","database":"connected",...}
```
### What the seed does
Inserts 20 destinations and 15 approved packages **only if missing** (matched by name/title). It never deletes or overwrites users, bookings, trips, expenses, reviews or edited catalogue records, so it is safe to re-run. Three seeded organizer accounts (`*@seed.invalid`) own the sample packages; they have random discarded passwords, so nobody can log in as them. To test organizer flows, register a new organizer and approve it from the admin panel.

## Troubleshooting
| Symptom | Fix |
|---|---|
| `Missing required environment variables` | fill `.env` |
| `querySrv ENOTFOUND` / `ECONNREFUSED` | wrong cluster host, or no internet/DNS |
| `bad auth` | wrong DB username/password (URL-encode special characters) |
| `Server selection timed out` | your IP is not in Atlas Network Access |
| Browser shows CORS error | add the exact frontend origin to `CLIENT_URL` (no trailing slash) and restart |

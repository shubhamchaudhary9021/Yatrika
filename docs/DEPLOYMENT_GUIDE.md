# Deployment guide: MongoDB Atlas + Render (API) + Vercel or Netlify (frontend)

Order matters: database → API → frontend → update API CORS.

## 1. Push to GitHub
```
git init && git add . && git status     # confirm NO .env files are listed
git commit -m "Yatrika MERN" && git remote add origin <url> && git push -u origin main
```
`.gitignore` already excludes `.env`, `node_modules`, `dist`. If a secret was ever committed, rotate it (new Atlas password, new JWT_SECRET).

## 2. MongoDB Atlas
Follow `BACKEND_SETUP.md` §1. Network Access must allow Render (`0.0.0.0/0`). Run `npm run seed` once from your laptop against the Atlas URI (with `SEED_ADMIN_*` set) to create catalogue data and your admin.

## 3. Render (backend)
1. New → Web Service → connect the GitHub repo. (Or use `render.yaml` as a Blueprint.)
2. **Root Directory** `backend` · **Build** `npm install` · **Start** `npm start` · **Health check path** `/api/health`.
3. Environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (set after step 4; use your final frontend URL, no trailing slash). Optional: `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`.
4. Deploy, then open `https://<service>.onrender.com/api/health` → `{"status":"ok","database":"connected"}`.
Free instances sleep after inactivity; the first request can take ~50 s (the app shows a "Try again" screen if loading fails).

## 4. Vercel (frontend)
1. Import the repo, framework **Vite**, root directory = repository root, build `npm run build`, output `dist`.
2. Environment variable: `VITE_API_URL=https://<service>.onrender.com/api` (set before building; Vite bakes it in).
3. `vercel.json` already rewrites all routes to `index.html` (needed for React Router).
**Netlify:** build `npm run build`, publish `dist`, add `/*  /index.html  200` to `public/_redirects`, set `VITE_API_URL`.

## 5. Connect them
Back in Render set `CLIENT_URL=https://<your-app>.vercel.app` (comma-separate extra origins such as a custom domain) and redeploy/restart. Preview deployments have different URLs and will be blocked by CORS unless you add them.

## Production checklist
- [ ] `JWT_SECRET` is random, 32+ chars, only in Render
- [ ] Atlas password is strong; no credentials in git history
- [ ] `/api/health` OK · registration/login work from the Vercel URL
- [ ] CORS error absent in browser console
- [ ] Admin account created via seed; no shared/default passwords
- [ ] Payments are labelled simulated everywhere (they are)

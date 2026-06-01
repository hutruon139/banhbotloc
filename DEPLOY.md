# Deploy — Vercel (client) + Render (API) + Neon (Postgres)

Cost: **$0** on free tiers.

| Piece | Provider | Notes |
| --- | --- | --- |
| `client/` Vite SPA | **Vercel** | Global CDN, instant SPA rewrites via `vercel.json` |
| `server/` Express + SSE | **Render** (Web Service, free) | Free tier sleeps after 15 min idle — first request takes ~30 s |
| Postgres | **Neon** (free) | Serverless Postgres, 0.5 GB free, autosleeps |

> SSE works on Render's regular web service. Don't use Vercel/Netlify functions for the API — they kill long-lived connections.

---

## 1. Create the database (Neon)

1. Sign up at <https://neon.tech> (GitHub login is fine).
2. Create a project → name it `banh`. Pick a region close to you.
3. Copy the connection string. It looks like:
   ```
   postgresql://user:password@ep-xxx-yyy.us-east-2.aws.neon.tech/banh?sslmode=require
   ```
4. (Optional) From your machine, push the schema and seed:
   ```pwsh
   cd server
   $env:DATABASE_URL = "<your neon connection string>"
   npx prisma migrate deploy
   npm run seed
   ```

## 2. Push the repo to GitHub

```pwsh
cd C:\Users\726174\Desktop\Order
git init
git add .
git commit -m "init"
# create an empty repo on github.com first, then:
git remote add origin https://github.com/<you>/banh-loc.git
git branch -M main
git push -u origin main
```

## 3. Deploy the API (Render)

1. Sign in at <https://render.com> with GitHub.
2. **New +** → **Blueprint** → pick your repo. Render finds `render.yaml` and proposes `banh-api`.
3. When asked, fill in the env vars:
   - `DATABASE_URL` = your Neon connection string from step 1.
   - `CORS_ORIGIN` = leave blank for now (we'll set it after Vercel deploys).
4. Click **Apply**. Wait for build → green "Live" status. Copy the public URL, e.g.:
   ```
   https://banh-api.onrender.com
   ```
5. Sanity check: open `https://banh-api.onrender.com/api/health` → should return `{"status":"ok"}`.

## 4. Deploy the client (Vercel)

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New… → Project** → import your repo.
3. **Root Directory**: `client`. Framework should auto-detect as Vite.
4. **Environment Variables** → add:
   - `VITE_API_URL` = `https://banh-api.onrender.com` (from step 3, no trailing slash)
5. Click **Deploy**. You'll get a URL like `https://banh-loc.vercel.app`.

## 5. Lock down CORS

Back in Render → your `banh-api` service → **Environment**:
- Set `CORS_ORIGIN` = `https://banh-loc.vercel.app` (the Vercel URL).
- Save → Render redeploys automatically.

(Comma-separate multiple origins if you also want preview deploys allowed.)

## 6. Verify

- Storefront → `https://banh-loc.vercel.app/`
- Admin → `https://banh-loc.vercel.app/admin`
- Health → `https://banh-api.onrender.com/api/health`
- Realtime → open admin in one tab, place an order in another — LIVE badge auto-refreshes the list (SSE).

---

## Auto-deploy on push

Both Render and Vercel watch the `main` branch by default:
- Push to `main` → Vercel rebuilds the client.
- Push to `main` → Render rebuilds the API and runs `prisma migrate deploy` as part of the build.

No CI configuration needed.

---

## Heads-up about Render free tier

The free web service **sleeps after 15 minutes of inactivity**. First request after sleep takes ~30 s while it cold-starts.
For this app that means: the first customer to open the page after a quiet period sees a slow load, and the admin's SSE connection drops on sleep (auto-reconnects when traffic resumes).

If that's a problem, upgrade Render to the **Starter** plan ($7/mo, no sleep). Everything else stays free.

---

## Local dev (unchanged)

```pwsh
# Terminal 1
cd server; npm install; npm run dev
# Terminal 2
cd client; npm install; npm run dev
```

Copy `.env.example` → `.env` in both folders.

# Deploying Voyager

Two pieces, plus the services they use:

| Piece | Where | Why |
|---|---|---|
| Web (`apps/web`, Next.js) | Vercel | Built for Next.js; proxies `/api/v1/*` to the API so login cookies stay on your domain |
| API (`apps/api`, NestJS) | Render (or Railway / Fly) from `apps/api/Dockerfile` | Must be an always-on process: reminders run in the background |
| Database | MongoDB Atlas | Already in use |
| Reminders queue + cache | Upstash Redis | Already in use |
| Photos | Cloudinary | Already in use |

## Constraints worth knowing

- **Planner runs and reminders survive deploys and restarts.** A run's state
  is checkpointed in MongoDB after every step, and which instance is working
  on it is a lease in `planner_runs`. If that instance stops, the lease runs
  out within a minute and the next poll resumes the run from its last step
  (that step's model call is paid again). "Rethink my day" proposals are in
  MongoDB too. Reminders are claimed with a lease and their notification is
  unique per reminder, so a crash mid-delivery is retried, never duplicated.
- **Prefer one API instance for now.** Planner runs, proposals, reminders and
  AI quotas are safe on several instances, but a few things are still per
  process: the rate limits (requests and AI calls per user), some caches
  (Discover, place lookups), and the guard that stops a trip's reminders
  being scheduled twice at once. A second instance would loosen the limits
  and could, rarely, schedule a trip's reminders twice.
- **Don't use an instance that sleeps** (free tiers on most hosts). While
  asleep, reminders wait; any found more than 6 hours late are dropped.
- **Uploads go through the web proxy.** Photos are shrunk in the browser, but
  test a large video after deploying: proxies limit request sizes.

## 1. API on Render

Either runtime works. The settings below are the ones that matter.

**Node runtime** (what Render picks by default):

| Setting | Value |
|---|---|
| Root Directory | `apps/api` |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `node dist/main` |
| Health Check Path | `/api/v1/health/ready` |
| Environment | `NODE_VERSION=24` (newer time zone data) |

`--include=dev` matters: with `NODE_ENV=production` set, a plain
`npm install` skips dev dependencies, including the Nest CLI that
`npm run build` needs, and the build fails at `nest build`.

**Docker runtime** (uses `apps/api/Dockerfile`; Render decides the runtime
when the service is created): Root Directory `apps/api`, no build or start
command, same health check path.

For both:

1. One instance, on a paid plan that doesn't sleep.
2. Environment: everything marked required in `apps/api/.env.example`, plus
   the travel data keys you use. In particular:
   - `NODE_ENV=production`
   - `CORS_ORIGINS=https://<your web domain>`
   - `TRUST_PROXY_HOPS=2` (Render's proxy + Vercel's)
   - `JWT_SECRET`: a new long random value, not the development one.
3. Deploy. The log prints `Node v24…, time zone data 20xx` and the allowed
   origins; `https://<api>.onrender.com/api/v1/health` should answer `ok`.

MongoDB Atlas: allow the API's outbound addresses under Network Access
(Render lists them for paid instances), rather than `0.0.0.0/0`.

## 2. Web on Vercel

1. New Project → import the repo.
2. Root directory: `apps/web`. Framework: Next.js (detected).
3. Environment variable (under "Environment Variables", collapsed on the
   create screen): `API_URL=https://<api>.onrender.com` (no path, no trailing
   slash). The build fails on purpose if it's missing. It's declared in
   `turbo.json`, so Turbo passes it to the build and rebuilds when it changes.
4. Deploy, then add your domain. Update the API's `CORS_ORIGINS` to match it
   exactly (scheme and host, no trailing slash) and redeploy the API.

## 3. After the first deploy

- Sign up, plan a short trip, check `/today`, upload a photo, play a journey.
- Map tiles: the replay and trip maps use `tile.openstreetmap.org`, which
  doesn't allow production traffic. Switch to a keyed provider (MapTiler,
  Stadia) before inviting people.
- Weather and time zones use Open-Meteo, free for non-commercial use only.
- Watch Upstash's command count in its dashboard: the reminder worker polls.

## CI

`.github/workflows/ci.yml` runs on every pull request and on `main`: API
tests and build (pnpm, `apps/api`), web type-check and build (npm workspace).
Protect `main` in GitHub settings so PRs need it green.

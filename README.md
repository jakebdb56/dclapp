# Disney Cruise Tracker

Mobile-friendly web app for tracking Disney Cruise Line ships with AIS position data scraped from VesselFinder detail pages.

## What it does

- Lists Disney Cruise Line ships in a mobile-friendly card layout
- Shows each ship's most recent reported latitude and longitude
- Displays the next reported destination and ETA when AIS data is available
- Scrapes VesselFinder detail pages for every configured Disney Cruise Line ship
- Renders ship markers on a live map
- Collects positions in GitHub Actions and serves the latest snapshot from Cloudflare KV

## Included ships

- Disney Magic
- Disney Wonder
- Disney Dream
- Disney Fantasy
- Disney Wish
- Disney Treasure
- Disney Destiny
- Disney Adventure

## Cloudflare local development

Use Node 24.24.0 (see `.nvmrc`). Run `npm ci`, then `npm run dev`
and open the local URL printed by Vite. No Cloudflare login is required.
Run `npm test` and `npm run build` to check the Worker and build the
static assets under `.cloudflare/output/`. Building does not deploy.

For local writes, generate a random local-only UPLOAD_TOKEN in the ignored
`.dev.vars` before starting Vite. Run the following from another terminal
using the port printed by Vite.

```bash
FLEET_URL=http://127.0.0.1:5173/api/ships node --env-file=.dev.vars lib/publish-fleet.js
```

## Cloudflare staging

The staging Worker serves public GET requests at [the fleet API](https://dcl-tracker-staging.jakeeverettbrown.workers.dev/api/ships).
Pushes to `codex/cloudflare-dev` run the staging fleet workflow, which sends a
single authenticated PUT using the repository secret `DCL_STAGING_UPLOAD_TOKEN`.
This must match the staging Worker secret `UPLOAD_TOKEN`. Pushes refresh data
only. Worker code is deployed separately. There is no scheduled staging job.

The FLEET KV namespace stores one fleet snapshot for up to seven days.
Uploads with zero positions are rejected. Data older than 30 minutes is marked
stale. Browser trails are in memory only. Voyage identification is disabled.

## Production

The live Worker is `dcl-fleet-prod`. Its routes cover `thinkery.tech/*` and
`www.thinkery.tech/*`. Keep both DNS records proxied after cutover.
The www and HTTP routes redirect to the HTTPS apex, preserving ship links.

The [production workflow](.github/workflows/production-fleet.yml) runs on main
pushes, manual dispatch and at minutes 07, 22, 37 and 52 of each UTC hour.
GitHub can delay jobs or disable schedules on inactive public repositories.
Check the Actions tab and the timestamp in [the feed](https://thinkery.tech/api/ships)
if the tracker shows stale data. Re-enable or manually dispatch the production
workflow if necessary. A new snapshot does not guarantee a new fix for each ship.

The workflow writes to the production workers.dev endpoint so refreshes
continue independently of DNS. Keep that endpoint enabled. Set the GitHub
secret `DCL_PRODUCTION_UPLOAD_TOKEN` to the production Worker's `UPLOAD_TOKEN`.
Use a different token and KV namespace for staging.

Each push to `main` runs [the build workflow](.github/workflows/production-build.yml).
It posts to the `github-main` deploy hook stored in the GitHub Actions secret
`DCL_PRODUCTION_BUILD_HOOK`. A green workflow means Cloudflare accepted
the request. Cloudflare Workers Builds then runs `npm test`, then `npx cf deploy --mode live` builds and deploys the
production Worker and static assets if tests pass. Preview builds are disabled.
Check **dcl-fleet-prod → Builds** in Cloudflare for deployment status.
The scheduled GitHub Actions job only refreshes fleet data.
Cloudflare builds inherit the existing production KV binding and Worker
secrets. Do not upload local secrets files to GitHub.

For a manual deployment, keep production secrets in ignored
`.dev.vars.live` and staging secrets in ignored `.dev.vars`. Each file
contains only `UPLOAD_TOKEN` and `CARTO_BASEMAPS_KEY`. With the Cloudflare CLI
authenticated, verify the target and bindings before deploying.

```sh
npm test
npx cf deploy --mode live --secrets-file .dev.vars.live --dry-run
npx cf deploy --mode live --secrets-file .dev.vars.live
```

## Rollback

Prefer rolling back to a verified Worker version in Cloudflare. For a full
fallback while the original Vercel deployment and its domain assignments
remain available, verify its HTTPS response first. Set the apex and www
records back to DNS only with their original Vercel targets. Leave the
Cloudflare nameservers in place. The legacy deployment has its own Redis
cache and may need a manual refresh. Vercel Git builds and the hourly
Redis schedule are disabled on this branch.

## Checking data sources

Run `npm run check:collection` to make a single direct collection pass from
the current machine without Redis or the production API. A nonzero exit
indicates missing positions. Check report dates separately.
The last-seen field comes from vessel details and may differ from the map fix time.

On December 15, 2026, the local Worker returned eight positions while a
Cloudflare preview timed out for every ship, including with 12-second
map requests in groups of three. Collect outside the Worker.

## Map styling

Set `CARTO_BASEMAPS_KEY` in the ignored local `.dev.vars` and as a Worker
secret. The tracker requests Voyager and Dark Matter tiles through the
same-origin Worker route. Only the Worker sends the key to CARTO. Without
a working binding, the tracker falls back to OpenStreetMap after two tile
errors. Keep the map credits visible. Tile requests count toward Worker
usage. Ports can be enabled under Layers.

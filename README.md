<p align="center">
  <img src="public/liner.svg" width="420" alt="Cruise ship sailing at sunset">
</p>

<h1 align="center">Disney Cruise Tracker</h1>

<p align="center">
  Explore the latest reported positions of eight Disney Cruise Line ships on one interactive map.
</p>

<p align="center">
  <a href="https://thinkery.tech/"><strong>Open the map</strong></a> ·
  <a href="https://thinkery.tech/?ship=311001098">Find Disney Wish</a> ·
  <a href="https://thinkery.tech/api/ships">Fleet JSON</a>
</p>

## Explore the fleet

Select a ship to see its coordinates, speed, heading, destination and ETA when available. Copy the address bar link to share the selected ship, or jump straight to a region like [Alaska](https://thinkery.tech/?region=alaska) or the [Caribbean](https://thinkery.tech/?region=caribbean).

Open **Layers** to show ports, routes, trails, Disney parks and waves. The app draws routes toward a destination and builds trails from positions observed while the page is open. Reloading clears the trails.

| Fleet order 1–4 | Fleet order 5–8 |
| --- | --- |
| [Disney Magic](https://thinkery.tech/?ship=308516000) | [Disney Wish](https://thinkery.tech/?ship=311001098) |
| [Disney Wonder](https://thinkery.tech/?ship=308457000) | [Disney Treasure](https://thinkery.tech/?ship=311001221) |
| [Disney Dream](https://thinkery.tech/?ship=311042900) | [Disney Destiny](https://thinkery.tech/?ship=311001540) |
| [Disney Fantasy](https://thinkery.tech/?ship=311058700) | [Disney Adventure](https://thinkery.tech/?ship=311000934) |

## Run locally

Use Node.js 24.24.0, pinned in [`.nvmrc`](.nvmrc). The development server runs the Worker and serves the frontend locally without a Cloudflare login.

```sh
git clone https://github.com/jakebdb56/dclapp.git
cd dclapp
nvm use
npm ci
npm run dev
```

Open the URL printed by Vite. **The first run starts with an empty fleet.** The local Worker has its own KV store. It returns `awaiting_cache_seed` until the first upload.

### Load ship positions

1. From the repo root, create a local upload token. Skip this step if your ignored `.dev.vars` already contains `UPLOAD_TOKEN`.

   ```sh
   node -e "console.log('UPLOAD_TOKEN=' + crypto.randomUUID())" >> .dev.vars
   ```

2. Restart `npm run dev` so the Worker picks up the token. In another terminal, run the collector from the repo root. Replace `5173` if Vite chose a different port.

   ```sh
   FLEET_URL=http://127.0.0.1:5173/api/ships node --env-file=.dev.vars lib/publish-fleet.js
   ```

3. Reload the map. Run the same command whenever you want a fresh local snapshot.

For Voyager and Dark Matter tiles, add `CARTO_BASEMAPS_KEY` to `.dev.vars`. Vite may warn about a missing key. The map switches to OpenStreetMap after two tile errors.

### Check your changes

| Command | What it checks |
| --- | --- |
| `npm test` | Runs the Node.js test suite. |
| `npm run build` | Builds the Worker and static assets in `.cloudflare/output/` without deploying. |
| `npm run check:collection` | Queries VesselFinder directly. Exits nonzero if any ship lacks a position. |

## How fresh is the map?

[GitHub Actions](.github/workflows/production-fleet.yml) collects AIS reports from VesselFinder and port information from Disney Cruise Line at **07, 22, 37 and 52 minutes past each UTC hour**. Jobs can start late. The [publisher](lib/publish-fleet.js) sends one snapshot to the [Cloudflare Worker](worker.js), which stores it in KV under `fleet:latest` for up to seven days.

The [fleet API](https://thinkery.tech/api/ships) reports freshness in `connection.cacheStatus`.

| Status | Meaning |
| --- | --- |
| `hit` | The fleet snapshot is at most 30 minutes old. Individual positions may be older. |
| `stale` | The Worker serves the last snapshot; the map labels stale data and keeps the snapshot time visible. |
| `miss` | No snapshot is available. The API returns the ship list with empty positions and fallback ports. |

A browser-saved snapshot also becomes stale after 30 minutes, even if the original response said `hit`. Check `connection.lastEventAt` for the fleet update time. A ship’s `lastSeen` comes from the vessel details page and can differ from the time of its plotted position. The Worker can retain earlier positions when a collection is incomplete. Voyage identification is disabled.

## Deployment and troubleshooting

<details>
<summary><strong>Production builds and fleet refreshes</strong></summary>

A push to `main` starts two independent workflows.

- [Publish production fleet](.github/workflows/production-fleet.yml) refreshes the data. It also runs on the schedule above and supports manual dispatch. Keep the production `workers.dev` endpoint enabled so uploads can run independently of the custom domain.
- [Start Cloudflare production build](.github/workflows/production-build.yml) calls the `github-main` hook through `DCL_PRODUCTION_BUILD_HOOK`. A successful job confirms Cloudflare accepted the request. Check **dcl-fleet-prod → Builds** for the deployment result. Workers Builds runs `npm test` followed by `npx cf deploy --mode live` and inherits the production KV binding and secrets. Preview builds are disabled.

The production Worker also has a five-minute UTC Cron Trigger as a watchdog. Once the stored fleet is more than 20 minutes old (or absent), it checks the existing production workflow for queued, running, requested, waiting, or pending runs before requesting a dispatch on main. The original GitHub schedule stays enabled. An attempted dispatch is recorded in KV for a 15-minute cooldown, including ambiguous failures; subsequent ticks check the same snapshot key used by GET. KV cooldown is best effort because of eventual consistency; the existing GitHub concurrency group and timestamp rejection provide additional protection. Production collector runs perform an unauthenticated public readback, retrying for KV propagation, and fail if they cannot confirm a matching or newer fresh snapshot.

**Setup before merging a change to the production Worker:** create a dedicated expiring fine-grained GitHub token scoped only to `jakebdb56/dclapp` with repository Actions read/write permission (no contents write). Install it as the encrypted Worker secret `FLEET_WATCHDOG_TOKEN` using the Cloudflare dashboard on `dcl-fleet-prod`; do not paste it into code, CI logs, or chat. Configure or disable the cron via the checked-in `cloudflare.config.ts`. Staging does not have a cron or dispatch credential. Missing credential disables the handler, and API lookup errors fail closed. The new secret must be present for the live build. The PR itself must not deploy.

After an authorized deployment and up to 15 minutes of trigger propagation, check Cloudflare Cron Events and the public API timestamp, not just a green dispatch. Observe 24 hours (96 expected 15-minute intervals); aim for at least 99% of five-minute observations at most 30 minutes old, and investigate misses or unrecovered errors before relying on the watchdog. A deliberate simulated stale snapshot should use isolated KV and mocked GitHub requests, not overwrite production. Rollback: remove the scheduled trigger and secret binding in config, deploy the previously verified version, then revoke the dedicated GitHub token. Existing GitHub scheduled/manual publishing does not depend on the watchdog.

If data is stale, compare the [feed timestamp](https://thinkery.tech/api/ships) with the latest [fleet run](https://github.com/jakebdb56/dclapp/actions/workflows/production-fleet.yml). Re-enable the schedule if disabled or run the workflow manually. Keep collection outside the Worker, where direct VesselFinder requests have timed out.

</details>

<details>
<summary><strong>Worker bindings, staging and manual deployment</strong></summary>

[Cloudflare configuration](cloudflare.config.ts) selects the Worker by mode. Give each environment a separate `FLEET` KV namespace and match its Worker `UPLOAD_TOKEN` to the corresponding GitHub secret.

| Environment | Worker | GitHub upload secret |
| --- | --- | --- |
| [Production](https://thinkery.tech/api/ships) | `dcl-fleet-prod` | `DCL_PRODUCTION_UPLOAD_TOKEN` |
| [Staging](https://dcl-tracker-staging.jakeeverettbrown.workers.dev/api/ships) | `dcl-tracker-staging` | `DCL_STAGING_UPLOAD_TOKEN` |

The [staging workflow](.github/workflows/staging-fleet.yml) refreshes data on pushes to `codex/cloudflare-dev` or manual dispatch. Deploy staging code separately.

The Worker requires a bearer token for `PUT /api/ships`. Uploads must include all configured ships, at least one valid position and a newer timestamp. The Worker returns `401` for failed authentication, `400` for an invalid fleet and `409` for a duplicate or older snapshot.

Store `UPLOAD_TOKEN` and `CARTO_BASEMAPS_KEY` in ignored files, using `.dev.vars` for staging and `.dev.vars.live` for production. The Worker proxies CARTO tiles so the key stays server-side. Tile requests count toward Worker usage. Keep map attribution visible.

For a manual production deployment, authenticate the Cloudflare CLI and verify the target and bindings in the dry run before running the final command.

```sh
npm test
npx cf deploy --mode live --secrets-file .dev.vars.live --dry-run
npx cf deploy --mode live --secrets-file .dev.vars.live
```

</details>

<details>
<summary><strong>Routing and rollback</strong></summary>

Keep both `thinkery.tech` and `www.thinkery.tech` proxied. The Worker redirects HTTP and www requests to the HTTPS apex and preserves ship links.

Roll back to a verified Worker version in Cloudflare. If the original Vercel deployment and domain assignments are still available, verify its HTTPS response before using it as a fallback. Restore the original Vercel targets for the apex and www records and switch both to DNS only. Leave the Cloudflare nameservers in place. Vercel Git builds and the hourly Redis schedule are disabled, so the legacy Redis cache may need a manual refresh.

</details>

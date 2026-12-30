// Keep the existing GitHub collector and use a separate clock to detect missed runs.
export const FLEET_KEY = "fleet:latest";
export const WATCHDOG_KEY = "fleet:watchdog";
export const REFRESH_AGE_MS = 20 * 60_000;
export const COOLDOWN_MS = 15 * 60_000;
const WORKFLOW = "https://api.github.com/repos/jakebdb56/dclapp/actions/workflows/production-fleet.yml";
const ACTIVE = ["queued", "in_progress", "requested", "waiting", "pending"];

function timestamp(value) {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Use only the repo-scoped Actions credential; never send it to the public API.
async function github(fetcher, token, path, options = {}) {
  const response = await fetcher(WORKFLOW + path, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2026-03-10",
      "User-Agent": "dcl-fleet-watchdog",
      "Content-Type": "application/json"
    }
  });
  if (!response.ok) throw new Error("GitHub watchdog request failed: HTTP " + response.status);
  return response;
}

export async function checkFleetFreshness(env, { now = Date.now(), fetcher = fetch } = {}) {
  if (!env.FLEET_WATCHDOG_TOKEN) return { status: "disabled" };

  const [fleet, state] = await Promise.all([
    env.FLEET.get(FLEET_KEY, "json"),
    env.FLEET.get(WATCHDOG_KEY, "json")
  ]);
  const stamp = timestamp(fleet?.connection?.lastEventAt);
  const ageMs = stamp === null ? null : now - stamp;
  const fresh = ageMs !== null && ageMs >= -60_000 && ageMs <= REFRESH_AGE_MS;

  // Readback is from the same KV key served by GET /api/ships. A successful
  // dispatch is never reported as a successful refresh; observe a newer stamp.
  if (fresh) {
    if (state && stamp > (state.snapshotAt ?? -1)) {
      await env.FLEET.delete(WATCHDOG_KEY);
      return { status: "recovered", snapshotAt: stamp, ageMs };
    }
    return { status: "fresh", ageMs };
  }

  if (state && now - state.attemptAt < COOLDOWN_MS) return { status: "cooldown", ageMs };

  // Query each active status so an older queued run is not hidden by newer completed runs.
  const active = await Promise.all(ACTIVE.map(async status => {
    const result = await github(fetcher, env.FLEET_WATCHDOG_TOKEN,
      "/runs?branch=main&per_page=1&status=" + status);
    const body = await result.json();
    if (!Array.isArray(body.workflow_runs)) throw new Error("Unexpected workflow run response");
    return body.workflow_runs.length > 0;
  }));
  if (active.some(Boolean)) return { status: "active-run", ageMs };

  // Re-read the snapshot immediately before dispatch to avoid acting on an old read.
  const latest = await env.FLEET.get(FLEET_KEY, "json");
  const latestStamp = timestamp(latest?.connection?.lastEventAt);
  if (latestStamp !== null && now - latestStamp >= -60_000 && now - latestStamp <= REFRESH_AGE_MS) {
    return { status: "fresh", ageMs: now - latestStamp };
  }

  // Write BEFORE dispatch to throttle ambiguous network failures. KV is
  // eventually consistent: GitHub's existing concurrency group remains the
  // additional protection against overlapping collectors.
  await env.FLEET.put(WATCHDOG_KEY, JSON.stringify({
    attemptAt: now, snapshotAt: latestStamp
  }), { expirationTtl: 86400 });

  await github(fetcher, env.FLEET_WATCHDOG_TOKEN, "/dispatches", {
    method: "POST", body: JSON.stringify({ ref: "main" })
  });
  return { status: "dispatch-requested", ageMs };
}

import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import {
  FLEET_KEY, WATCHDOG_KEY, REFRESH_AGE_MS, COOLDOWN_MS, checkFleetFreshness
} from "../lib/fleet-watchdog.js";
import { verifyFleetReadback } from "../lib/fleet-readback.js";
import { isStaleFleet } from "../public/fleet-freshness.js";

const now = Date.parse("2026-12-30T01:30:00Z");
const fleet = age => ({ connection: { lastEventAt: new Date(now - age).toISOString() } });

function fixture(age = REFRESH_AGE_MS + 1, { active, failure, token = "fake-test-token" } = {}) {
  const data = new Map(age === null ? [] : [[FLEET_KEY, fleet(age)]]);
  const calls = [];
  const env = {
    FLEET_WATCHDOG_TOKEN: token,
    FLEET: {
      get: async key => data.get(key) ?? null,
      put: async (key, value) => data.set(key, JSON.parse(value)),
      delete: async key => data.delete(key)
    }
  };
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    assert.equal(new URL(url).origin, "https://api.github.com");
    assert.equal(options.headers.Authorization, "Bearer " + token);
    if (failure === "list" && url.includes("/runs?")) return new Response(null, { status: 403 });
    if (url.endsWith("/dispatches")) {
      assert.deepEqual(JSON.parse(options.body), { ref: "main" });
      if (failure === "dispatch") throw new Error("simulated network outage");
      return Response.json({ workflow_run_id: 123 });
    }
    return Response.json({ workflow_runs: new URL(url).searchParams.get("status") === active ? [{}] : [] });
  };
  return { env, data, calls, run: (time = now) => checkFleetFreshness(env, { now: time, fetcher }) };
}

test("fresh snapshots and missing credentials never call GitHub", async () => {
  const fresh = fixture(REFRESH_AGE_MS);
  assert.equal((await fresh.run()).status, "fresh");
  assert.equal(fresh.calls.length, 0);
  const disabled = fixture(null, { token: "" });
  assert.equal((await disabled.run()).status, "disabled");
  assert.equal(disabled.calls.length, 0);
  await worker.scheduled({}, disabled.env);
});

test("stale or unseeded snapshots dispatch the existing workflow once within cooldown", async () => {
  for (const age of [REFRESH_AGE_MS + 1, null]) {
    const f = fixture(age);
    assert.equal((await f.run()).status, "dispatch-requested");
    assert.equal(f.calls.filter(c => c.url.endsWith("/dispatches")).length, 1);
    assert.equal((await f.run(now + COOLDOWN_MS - 1)).status, "cooldown");
    assert.equal(f.calls.filter(c => c.url.endsWith("/dispatches")).length, 1);
    assert.equal((await f.run(now + COOLDOWN_MS)).status, "dispatch-requested");
    assert.equal(f.calls.filter(c => c.url.endsWith("/dispatches")).length, 2);
  }
});

test("Worker scheduled entry point uses the existing collector and no public write route", async t => {
  const f = fixture();
  const realNow = Date.now();
  f.data.set(FLEET_KEY, { connection: { lastEventAt: new Date(realNow - REFRESH_AGE_MS - 1).toISOString() } });
  const mocked = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new URL(url).origin, "https://api.github.com");
    if (options.method === "POST") return Response.json({ workflow_run_id: 1 });
    return Response.json({ workflow_runs: [] });
  });
  await worker.scheduled({}, f.env);
  assert.equal(mocked.mock.calls.filter(c => c.arguments[1].method === "POST").length, 1);
  assert.ok(f.data.has(WATCHDOG_KEY));
});

test("every active workflow status blocks dispatch", async () => {
  for (const active of ["queued", "in_progress", "requested", "waiting", "pending"]) {
    const f = fixture(REFRESH_AGE_MS + 1, { active });
    assert.equal((await f.run()).status, "active-run");
    assert.equal(f.calls.some(c => c.url.endsWith("/dispatches")), false);
  }
});

test("a newer snapshot observed on a later tick confirms recovery", async () => {
  const f = fixture();
  await f.run();
  f.data.set(FLEET_KEY, fleet(0));
  assert.equal((await f.run(now + 300_000)).status, "recovered");
  assert.equal(f.data.has(WATCHDOG_KEY), false);
  assert.equal((await f.run(now + 600_000)).status, "fresh");
  assert.equal(f.calls.filter(c => c.url.endsWith("/dispatches")).length, 1);
});

test("failed status lookup is fail-closed; uncertain dispatch is throttled", async () => {
  const list = fixture(REFRESH_AGE_MS + 1, { failure: "list" });
  await assert.rejects(list.run(), /HTTP 403/);
  assert.equal(list.calls.some(c => c.url.endsWith("/dispatches")), false);
  const dispatch = fixture(REFRESH_AGE_MS + 1, { failure: "dispatch" });
  await assert.rejects(dispatch.run(), /network outage/);
  assert.equal((await dispatch.run(now + 300_000)).status, "cooldown");
});

test("a snapshot becoming fresh before dispatch prevents a duplicate", async () => {
  const f = fixture();
  let reads = 0;
  const original = f.env.FLEET.get;
  f.env.FLEET.get = async key => {
    if (key === FLEET_KEY && ++reads === 2) return fleet(0);
    return original(key);
  };
  assert.equal((await f.run()).status, "fresh");
  assert.equal(f.calls.some(c => c.url.endsWith("/dispatches")), false);
});

test("public readback accepts fresh matching or newer timestamp without auth", async () => {
  const expected = new Date(now).toISOString();
  const replies = [
    { cacheStatus: "stale", lastEventAt: expected },
    { cacheStatus: "hit", lastEventAt: new Date(now - 1).toISOString() },
    { cacheStatus: "hit", lastEventAt: new Date(now + 1).toISOString() }
  ];
  const result = await verifyFleetReadback("https://thinkery.tech/api/ships", expected, {
    fetcher: async (_url, options) => {
      assert.equal(options.headers, undefined);
      return Response.json({ connection: replies.shift() });
    },
    sleep: async () => {}, attempts: 3
  });
  assert.equal(result, new Date(now + 1).toISOString());
  await assert.rejects(verifyFleetReadback("https://thinkery.tech/api/ships", expected, {
    fetcher: async () => Response.json({ connection: { cacheStatus: "stale", lastEventAt: expected } }),
    sleep: async () => {}, attempts: 2
  }), /did not confirm/);
});

test("stale API data and old browser snapshots are labeled; empty and fresh data are not", () => {
  const connection = { lastEventAt: new Date(now - 31 * 60_000).toISOString(), cacheStatus: "hit" };
  assert.equal(isStaleFleet(connection, now), true);
  assert.equal(isStaleFleet({ ...fleet(0).connection, cacheStatus: "stale" }, now), true);
  assert.equal(isStaleFleet({ ...fleet(0).connection, cacheStatus: "miss" }, now), true);
  assert.equal(isStaleFleet({ ...fleet(0).connection, cacheStatus: "hit" }, now), false);
  assert.equal(isStaleFleet({ cacheStatus: "miss" }, now), false);
});

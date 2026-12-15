import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { createShipState } from "../lib/disney-cruise-data.js";

function staging() {
  let stored = null;
  const FLEET = {
    get: async () => JSON.parse(stored),
    put: async (key, value) => { stored = value; }
  };
  return (method = "GET", data, token = "test", path = "ships") =>
    worker.fetch(new Request("https://example.org/api/" + path, {
      method, headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data)
    }), { FLEET, UPLOAD_TOKEN: "test" });
}

test("Worker rejects unknown routes, unsupported methods and unauthorized writes", async () => {
  const request = staging();
  assert.equal((await request("GET", undefined, "", "refresh-ships")).status, 404);
  const response = await request("POST");
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, PUT");
  assert.equal((await request("PUT", {}, "wrong")).status, 401);
});

test("KV keeps the latest fleet and rejects empty, invalid or older updates", async () => {
  const request = staging();
  assert.equal((await (await request()).json()).connection.cacheStatus, "miss");
  const data = {
    ships: [...createShipState().values()], ports: [],
    connection: { status: "connected", lastEventAt: new Date().toISOString() }
  };
  assert.equal((await request("PUT", data)).status, 400);
  Object.assign(data.ships[0], { latitude: 91, longitude: -80 });
  assert.equal((await request("PUT", data)).status, 400);
  data.ships[0].latitude = 28;
  assert.equal((await request("PUT", data)).status, 200);
  assert.equal((await request("PUT", data)).status, 409);
  data.connection.lastEventAt = new Date(Date.now() + 1000).toISOString();
  Object.assign(data.ships[0], { latitude: null, longitude: null });
  Object.assign(data.ships[1], { latitude: 25, longitude: -77 });
  assert.equal((await request("PUT", data)).status, 200);
  const result = await (await request()).json();
  assert.equal(result.connection.cacheStatus, "hit");
  assert.equal(result.ships[0].latitude, 28);
  assert.equal(result.ships[1].latitude, 25);
});

test("tile requests stay on the tracker and accept only supported tile coordinates", async t => {
  const tile = (path, headers = {}) => worker.fetch(
    new Request("https://example.org/api/tiles/" + path, { headers }),
    { CARTO_BASEMAPS_KEY: "test-key" }
  );
  const headers = { "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Dest": "image" };
  assert.equal((await tile("light/1/1/1.png")).status, 403);
  assert.equal((await tile("light/1/2/1.png", headers)).status, 404);
  assert.equal((await tile("other/1/0/0.png", headers)).status, 404);
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    new Response("test", { headers: { "Content-Type": "image/png", "X-Private": "secret" } }));
  const result = await tile("dark/1/1/1.png", headers);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("X-Private"), null);
  assert.equal(upstream.mock.calls[0].arguments[0], "https://basemaps.cartocdn.com/dark_all/1/1/1.png?key=test-key");
});

test("production redirects preserve paths and ship links on the canonical HTTPS host", async () => {
  for (const origin of ["https://www.thinkery.tech", "http://thinkery.tech"]) {
    const response = await worker.fetch(new Request(origin + "/?ship=311001098"), {});
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("Location"), "https://thinkery.tech/?ship=311001098");
  }
});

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

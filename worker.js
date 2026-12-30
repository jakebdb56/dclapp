import { mapTile } from "./lib/map-tiles.js";
import { DISNEY_SHIPS, mergeShipSnapshots } from "./lib/disney-cruise-data.js";
import { snapshotForResponse } from "./lib/snapshot-service.js";

import { checkFleetFreshness, FLEET_KEY as key } from "./lib/fleet-watchdog.js";
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

function validFleet(data) {
  if (!Number.isFinite(Date.parse(data?.connection?.lastEventAt)) ||
      data.connection.status !== "connected" || !Array.isArray(data.ships) ||
      data.ships.length !== DISNEY_SHIPS.length || !Array.isArray(data.ports)) return false;
  const ships = new Map(data.ships.map(ship => [ship?.mmsi, ship]));
  return DISNEY_SHIPS.every(({ mmsi, name }) => {
    const ship = ships.get(mmsi);
    if (ship?.name !== name) return false;
    const { latitude, longitude } = ship;
    return (latitude === null && longitude === null) ||
      (Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
       Number.isFinite(longitude) && Math.abs(longitude) <= 180);
  }) && data.ships.some(ship => ship.latitude !== null);
}

async function upload(request, env) {
  if (!env.UPLOAD_TOKEN || request.headers.get("Authorization") !== `Bearer ${env.UPLOAD_TOKEN}`) {
    return reply({ error: "Unauthorized" }, 401);
  }
  const data = await request.json().catch(() => null);
  if (!validFleet(data)) return reply({ error: "Invalid fleet" }, 400);
  const previous = await env.FLEET.get(key, "json");
  if (previous && Date.parse(previous.connection.lastEventAt) >= Date.parse(data.connection.lastEventAt)) {
    return reply({ error: "Outdated snapshot" }, 409);
  }
  const fleet = mergeShipSnapshots(previous, data);
  await env.FLEET.put(key, JSON.stringify(fleet), { expirationTtl: 604800 });
  return reply({ updated: fleet.connection.lastEventAt, positions: fleet.ships.filter(s => s.latitude !== null).length });
}

export default {
  async scheduled(_controller, env) {
    const result = await checkFleetFreshness(env);
    console.log("Fleet watchdog", result.status, result.ageMs ?? null);
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.thinkery.tech" ||
        (url.hostname === "thinkery.tech" && url.protocol !== "https:")) {
      url.protocol = "https:";
      url.hostname = "thinkery.tech";
      return Response.redirect(url.href, 308);
    }
    const { pathname } = url;
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (pathname.startsWith("/api/tiles/")) return mapTile(request, env);
    if (pathname !== "/api/ships") return new Response("Not found", { status: 404 });
    try {
      if (request.method === "PUT") return await upload(request, env);
      if (request.method !== "GET") {
        return new Response(null, { status: 405, headers: { Allow: "GET, PUT" } });
      }
      return reply(snapshotForResponse(await env.FLEET.get(key, "json")));
    } catch {
      return reply({ error: "Fleet unavailable" }, 503);
    }
  }
};

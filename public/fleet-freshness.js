const STALE_MS = 30 * 60_000;

// Browser-local saved snapshots age even if their original cacheStatus was hit.
export function isStaleFleet(connection, now = Date.now()) {
  const stamp = Date.parse(connection?.lastEventAt);
  return connection?.cacheStatus === "stale" ||
    (Number.isFinite(stamp) && (connection?.cacheStatus === "miss" || now - stamp > STALE_MS));
}

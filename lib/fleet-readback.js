// Verify the public, unauthenticated read path after a successful upload.
// A newer snapshot also satisfies verification if another publisher won the race.
export async function verifyFleetReadback(url, expectedTimestamp, {
  fetcher = fetch,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
  attempts = 9,
  intervalMs = 10_000
} = {}) {
  const expected = Date.parse(expectedTimestamp);
  if (!Number.isFinite(expected)) throw new Error("Invalid upload timestamp for readback");
  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:") throw new Error("Readback requires HTTPS");
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt) await sleep(intervalMs);
    try {
      const response = await fetcher(endpoint, {
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5_000)
      });
      if (!response.ok) continue;
      const { connection } = await response.json();
      if (connection?.cacheStatus === "hit" && Date.parse(connection.lastEventAt) >= expected) {
        return connection.lastEventAt;
      }
    } catch {
      // KV propagation or transient network errors can delay readback.
    }
  }
  throw new Error("Upload accepted, but public fleet readback did not confirm a fresh snapshot");
}

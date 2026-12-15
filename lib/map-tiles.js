const styles = { light: "rastertiles/voyager", dark: "dark_all" };

export async function mapTile(request, env) {
  const url = new URL(request.url);
  const match = /^\/api\/tiles\/(light|dark)\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})\.png$/.exec(url.pathname);
  if (!match || request.method !== "GET" || url.search) return new Response(null, { status: 404 });
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin" ||
      request.headers.get("Sec-Fetch-Dest") !== "image") return new Response(null, { status: 403 });
  const [, theme, z, x, y] = match;
  if (+z > 19 || +x >= 2 ** z || +y >= 2 ** z) return new Response(null, { status: 404 });
  if (!env.CARTO_BASEMAPS_KEY) return new Response(null, { status: 503 });

  const tile = new URL(`https://basemaps.cartocdn.com/${styles[theme]}/${z}/${x}/${y}.png`);
  tile.searchParams.set("key", env.CARTO_BASEMAPS_KEY);
  const response = await fetch(tile.href, { redirect: "manual", signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!response?.ok || response.headers.get("Content-Type") !== "image/png") {
    return new Response(null, { status: 502 });
  }
  return new Response(response.body, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": response.headers.get("Cache-Control") || "private, max-age=3600",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

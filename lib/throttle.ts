const hits = new Map<string, { n: number; t: number }>();
/** Tiny in-memory limiter (per server instance). Good enough for a first pass. */
export function throttled(key: string, max = 20, windowMs = 10 * 60_000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
  h.n++;
  return h.n > max;
}
export function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

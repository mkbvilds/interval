import "server-only";

/**
 * True when a write request came from Interval's own pages. Server Actions
 * check this themselves; API routes that change data call this.
 */
export function isSameOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

import { NextResponse, type NextRequest } from "next/server";

// Interval has no sign-in, so it must only answer this machine. The server
// binds to 127.0.0.1; this also refuses requests whose Host isn't local, which
// blocks DNS-rebinding tricks from websites open in a browser.

const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
const extra = (process.env.INTERVAL_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").toLowerCase().replace(/:\d+$/, "");
  if (LOCAL.has(host) || extra.includes(host)) return NextResponse.next();
  return new NextResponse("Interval only accepts connections from this computer.", { status: 403 });
}

export const config = {
  matcher: "/((?!_next/static|favicon.ico).*)",
};

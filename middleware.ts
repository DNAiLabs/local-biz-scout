import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, isValidToken } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ok = await isValidToken(req.cookies.get(AUTH_COOKIE)?.value);
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

// Private: the dashboard and every API route except login/logout and the public owner-photo API.
export const config = {
  matcher: ["/dashboard/:path*", "/api/((?!login|logout|public).*)"],
};

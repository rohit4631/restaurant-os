import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_COOKIE_NAME = "restaurantos_session";

function decodeJwtPayload(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") || "";
  const cleanHost = host.split(":")[0].toLowerCase();

  // Clone headers to inject tenant metadata
  const requestHeaders = new Headers(request.headers);

  // Subdomain detection (e.g. bella-italia.restaurantos.com or bella-italia.localhost)
  const hostParts = cleanHost.split(".");
  if (hostParts.length >= 2 && !["www", "app", "api", "localhost", "restaurantos"].includes(hostParts[0])) {
    requestHeaders.set("x-tenant-slug", hostParts[0]);
  }

  // Path-based tenant detection: /r/[slug]
  const tenantMatch = pathname.match(/^\/r\/([^\/]+)/);
  if (tenantMatch) {
    requestHeaders.set("x-tenant-slug", tenantMatch[1]);
  }

  // Super admin route is hidden/disabled in single-tenant app - redirect to /admin
  if (pathname.startsWith("/super-admin")) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Auth protection for protected management routes
  const isAdminRoute = pathname.startsWith("/admin");
  const isKitchenRoute = pathname.startsWith("/kitchen");
  const isPosRoute = pathname.startsWith("/pos");

  const isAdminApi = pathname.startsWith("/api/admin");
  const isPosApi = pathname.startsWith("/api/pos");

  if (isAdminRoute || isKitchenRoute || isPosRoute) {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = decodeJwtPayload(token);
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // RBAC RULE 1: Kitchen staff cannot access /admin or /pos
    if (payload.role === "KITCHEN_STAFF") {
      if (isAdminRoute || isPosRoute) {
        return NextResponse.redirect(new URL("/kitchen", request.url));
      }
    }
  }

  // API protection for kitchen staff attempting to access admin or pos APIs
  if (isAdminApi || isPosApi) {
    const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (token) {
      const payload = decodeJwtPayload(token);
      if (payload?.role === "KITCHEN_STAFF") {
        return NextResponse.json(
          { error: "Forbidden: Kitchen staff cannot access POS or Admin endpoints." },
          { status: 403 }
        );
      }
    }
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

import { NextResponse, type NextRequest } from "next/server";
import { legacyProductSlug, legacyRedirect } from "@/lib/legacy-urls";

const ADMIN_COOKIE = "seraphe_admin";

/**
 * 1. Old seraphe.bg URLs → 301 to the new ones.
 * 2. /admin without a session cookie → the login screen. This is only a fast path:
 *    every admin page and action verifies the signed cookie on its own.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname !== "/admin/vhod" && !request.cookies.has(ADMIN_COOKIE)) {
      return NextResponse.redirect(new URL("/admin/vhod", request.url));
    }
    return NextResponse.next();
  }

  const oldProduct = legacyProductSlug(pathname);
  if (oldProduct) {
    // In the path, not the query: a rewritten route handler still sees the original query string.
    return NextResponse.rewrite(new URL(`/api/legacy-product/${encodeURIComponent(oldProduct)}`, request.url));
  }

  // Legacy URLs drop their query (WordPress parameters); a plain trailing slash keeps it.
  const legacy = legacyRedirect(pathname);
  const stripped = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const target = legacy ?? stripped;
  if (target !== pathname) {
    // A plain URL: nextUrl.clone() would re-append the trailing slash it was parsed with.
    const url = new URL(target, request.url);
    if (!legacy) url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: no API, Next internals or files with an extension.
  matcher: ["/((?!api/|_next/|.*\\.[a-z0-9]+$).*)"],
};

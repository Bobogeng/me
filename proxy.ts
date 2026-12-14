import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

function isOgImagePath(pathname: string): boolean {
  return pathname.endsWith("/opengraph-image") || pathname.endsWith("/twitter-image");
}

export default function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (isOgImagePath(pathname)) {
    if (pathname.startsWith("/en/") || pathname.startsWith("/id/")) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = `/en${pathname}`;
    return NextResponse.rewrite(url);
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: [
    "/((?!api|monitoring|_next|_vercel|rss\\.xml|sitemap\\.xml|robots\\.txt|llms\\.txt|llms-full\\.txt|manifest\\.webmanifest|.*\\..*).*)",
  ],
};

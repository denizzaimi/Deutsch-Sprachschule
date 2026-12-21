import { defineMiddleware } from "astro:middleware";
import { COOKIE_NAME, verifySessionToken } from "./lib/auth";

// Everything under /admin and /api/admin needs a valid login cookie, except the login itself.
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const isApi = pathname.startsWith("/api/admin");
  const isAdmin = isApi || pathname === "/admin" || pathname.startsWith("/admin/");
  if (!isAdmin) return next();

  const isLogin = pathname === "/admin/login" || pathname === "/api/admin/login";
  if (!isLogin) {
    const ok = await verifySessionToken(context.cookies.get(COOKIE_NAME)?.value);
    if (!ok) {
      return isApi ? new Response("Unauthorized", { status: 401 }) : context.redirect("/admin/login");
    }
  }

  const response = await next();
  const secured = new Response(response.body, response);
  secured.headers.set("Cache-Control", "no-store");
  secured.headers.set("X-Robots-Tag", "noindex, nofollow");
  secured.headers.set("X-Frame-Options", "DENY");
  secured.headers.set("Referrer-Policy", "same-origin");
  return secured;
});

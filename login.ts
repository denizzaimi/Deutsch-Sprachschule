import type { APIRoute } from "astro";
import { COOKIE_NAME, SESSION_SECONDS, authConfigured, checkPassword, createSessionToken } from "../../../lib/auth";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect, url }) => {
  if (!authConfigured()) return redirect("/admin/login?error=config", 303);

  const form = await request.formData();
  const password = String(form.get("password") ?? "");

  if (!(await checkPassword(password))) {
    // small delay makes guessing passwords slower
    await new Promise((r) => setTimeout(r, 600));
    return redirect("/admin/login?error=1", 303);
  }

  cookies.set(COOKIE_NAME, await createSessionToken(), {
    httpOnly: true,
    secure: url.protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return redirect("/admin", 303);
};

import { env } from "cloudflare:workers";

// Single-user admin login. The password and the signing key are Cloudflare secrets,
// never stored in the code or the database.
export const COOKIE_NAME = "ds_admin";
export const SESSION_SECONDS = 60 * 60 * 8; // 8 hours

const enc = new TextEncoder();

function toB64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

async function hmac(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/** True when both secrets are set. Without them the admin panel stays locked. */
export function authConfigured(): boolean {
  return Boolean(env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 8 && env.SESSION_SECRET && env.SESSION_SECRET.length >= 16);
}

export async function checkPassword(input: string): Promise<boolean> {
  if (!authConfigured()) return false;
  const [a, b] = await Promise.all([sha256(input), sha256(env.ADMIN_PASSWORD as string)]);
  return safeEqual(a, b);
}

export async function createSessionToken(): Promise<string> {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const sig = toB64Url(await hmac(env.SESSION_SECRET as string, exp));
  return `${exp}.${sig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token || !authConfigured()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = toB64Url(await hmac(env.SESSION_SECRET as string, exp));
  return safeEqual(enc.encode(sig), enc.encode(expected));
}

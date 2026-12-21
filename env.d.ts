/// <reference types="astro/client" />

// Bindings configured in cloudflare.config.ts
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ADMIN_PASSWORD?: string;
    SESSION_SECRET?: string;
  }
}

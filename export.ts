import type { APIRoute } from "astro";
import { listRegistrations } from "../../../lib/db";

export const prerender = false;

// Cells that start with = + - @ can run as formulas when opened in Excel, so we defuse them.
function cell(value: unknown): string {
  let s = String(value ?? "");
  // Plain phone-number-like values (e.g. +389 70 123 456) are safe and must stay untouched.
  const looksLikePhone = /^[+-]?[\d\s()./-]+$/.test(s);
  if (!looksLikePhone && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const GET: APIRoute = async ({ url }) => {
  const rows = await listRegistrations(
    {
      status: url.searchParams.get("status") ?? undefined,
      course: url.searchParams.get("course") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
    },
    10000,
  );

  const header = ["ID", "Date (UTC)", "Status", "Full name", "Email", "Phone", "Course", "Message", "Notes", "Language"];
  const lines = [header.map(cell).join(",")];
  for (const r of rows) {
    lines.push([r.id, r.created_at, r.status, r.full_name, r.email, r.phone, r.course_label, r.message, r.notes, r.locale].map(cell).join(","));
  }

  const today = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${today}.csv"`,
    },
  });
};

import type { APIRoute } from "astro";
import { deleteRegistration, updateRegistration } from "../../../lib/db";

export const prerender = false;

function safeBack(value: FormDataEntryValue | null): string {
  const v = String(value ?? "");
  return v.startsWith("/admin") && !v.startsWith("//") ? v : "/admin";
}

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const id = Number(form.get("id"));
  const back = safeBack(form.get("back"));
  if (!Number.isInteger(id) || id <= 0) return redirect(back, 303);

  const intent = String(form.get("intent") ?? "save");
  if (intent === "delete") {
    await deleteRegistration(id);
  } else {
    await updateRegistration(id, String(form.get("status") ?? "new"), String(form.get("notes") ?? "").trim());
  }
  return redirect(back, 303);
};

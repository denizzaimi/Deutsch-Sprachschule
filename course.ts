import type { APIRoute } from "astro";
import { COURSE_KINDS, createCourse, deleteCourse, updateCourse, type CourseInput, type CourseKind } from "../../../lib/db";

export const prerender = false;

function parseCourse(form: FormData): CourseInput | null {
  const kind = String(form.get("kind") ?? "");
  if (!(COURSE_KINDS as readonly string[]).includes(kind)) return null;
  const level = String(form.get("level") ?? "").trim().slice(0, 12);
  if (!level) return null;

  const seatsRaw = String(form.get("seats") ?? "").trim();
  const seats = seatsRaw === "" ? null : Math.max(0, Math.min(1000, Math.floor(Number(seatsRaw))));
  if (seats !== null && Number.isNaN(seats)) return null;

  const sortNum = Math.floor(Number(form.get("sort") ?? 0));

  return {
    kind: kind as CourseKind,
    level,
    schedule: String(form.get("schedule") ?? "").trim().slice(0, 80),
    start_date: String(form.get("start_date") ?? "").trim().slice(0, 40),
    price: String(form.get("price") ?? "").trim().slice(0, 60),
    seats,
    is_open: form.get("is_open") === "on" ? 1 : 0,
    sort: Number.isFinite(sortNum) ? sortNum : 0,
  };
}

export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const id = Number(form.get("id"));

  if (intent === "delete" && Number.isInteger(id) && id > 0) {
    await deleteCourse(id);
    return redirect("/admin/courses", 303);
  }

  const course = parseCourse(form);
  if (!course) return redirect("/admin/courses?error=1", 303);

  if (intent === "create") {
    await createCourse(course);
  } else if (intent === "update" && Number.isInteger(id) && id > 0) {
    await updateCourse(id, course);
  }
  return redirect("/admin/courses", 303);
};

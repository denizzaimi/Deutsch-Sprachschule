import { env } from "cloudflare:workers";
import { en } from "../i18n/en";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export const COURSE_KINDS = ["general", "exam", "intensive", "kids", "business", "private"] as const;
export type CourseKind = (typeof COURSE_KINDS)[number];

export const STATUSES = ["new", "contacted", "enrolled", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

export interface Course {
  id: number;
  kind: CourseKind;
  level: string;
  schedule: string;
  start_date: string;
  price: string;
  seats: number | null;
  is_open: number;
  sort: number;
  taken: number; // registrations that are not cancelled
}

export interface Registration {
  id: number;
  created_at: string;
  course_id: number | null;
  course_label: string;
  full_name: string;
  email: string;
  phone: string;
  message: string;
  status: Status;
  notes: string;
  locale: string;
}

// ---------------------------------------------------------------------------
// Connection + automatic setup
// ---------------------------------------------------------------------------
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    level TEXT NOT NULL,
    schedule TEXT NOT NULL DEFAULT '',
    start_date TEXT NOT NULL DEFAULT '',
    price TEXT NOT NULL DEFAULT '',
    seats INTEGER,
    is_open INTEGER NOT NULL DEFAULT 1,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    course_id INTEGER,
    course_label TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new',
    notes TEXT NOT NULL DEFAULT '',
    locale TEXT NOT NULL DEFAULT 'en'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_reg_status ON registrations(status)`,
  `CREATE INDEX IF NOT EXISTS idx_reg_course ON registrations(course_id)`,
  `CREATE INDEX IF NOT EXISTS idx_reg_created ON registrations(created_at)`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
];

// Sample courses so the site is not empty on day one. Delete or edit them in the admin panel.
const SAMPLE_COURSES: Array<[CourseKind, string, string, string, number | null]> = [
  ["general", "A1", "Mon & Wed 18:00 – 19:30", "", 12],
  ["general", "A2", "Tue & Thu 18:00 – 19:30", "", 12],
  ["general", "B1", "Mon & Wed 19:30 – 21:00", "", 10],
  ["exam", "B2", "Sat 10:00 – 13:00", "", 10],
  ["kids", "A1", "Tue & Thu 16:00 – 17:00", "", 8],
];

let ready: Promise<void> | null = null;

async function setup(db: D1Database): Promise<void> {
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
  const seeded = await db.prepare("SELECT value FROM meta WHERE key = 'seeded'").first();
  if (!seeded) {
    const stmts = SAMPLE_COURSES.map(([kind, level, schedule, price, seats], i) =>
      db
        .prepare("INSERT INTO courses (kind, level, schedule, price, seats, sort) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(kind, level, schedule, price, seats, i),
    );
    stmts.push(db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('seeded', '1')"));
    await db.batch(stmts);
  }
}

/** Returns the D1 database, creating the tables the first time. */
export async function getDb(): Promise<D1Database> {
  const db = env.DB;
  if (!db) throw new Error("D1 binding `DB` is missing. Check cloudflare.config.ts.");
  ready ??= setup(db).catch((err) => {
    ready = null; // try again on the next request
    throw err;
  });
  await ready;
  return db;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function courseLabel(kind: string, level: string): string {
  const k = (en.courses.kinds as Record<string, { title: string }>)[kind]?.title ?? kind;
  return `${k} ${level}`.trim();
}

export function seatsLeft(c: Pick<Course, "seats" | "taken">): number | null {
  if (c.seats === null) return null;
  return Math.max(0, c.seats - c.taken);
}

export function isFull(c: Pick<Course, "seats" | "taken">): boolean {
  const left = seatsLeft(c);
  return left !== null && left <= 0;
}

const COURSE_SELECT = `
  SELECT c.*,
    (SELECT COUNT(*) FROM registrations r WHERE r.course_id = c.id AND r.status != 'cancelled') AS taken
  FROM courses c`;

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------
export async function listCourses(opts: { onlyOpen?: boolean } = {}): Promise<Course[]> {
  const db = await getDb();
  const where = opts.onlyOpen ? "WHERE c.is_open = 1" : "";
  const { results } = await db.prepare(`${COURSE_SELECT} ${where} ORDER BY c.sort, c.id`).all<Course>();
  return results;
}

export async function getCourse(id: number): Promise<Course | null> {
  const db = await getDb();
  return await db.prepare(`${COURSE_SELECT} WHERE c.id = ?`).bind(id).first<Course>();
}

export interface CourseInput {
  kind: CourseKind;
  level: string;
  schedule: string;
  start_date: string;
  price: string;
  seats: number | null;
  is_open: number;
  sort: number;
}

export async function createCourse(c: CourseInput): Promise<void> {
  const db = await getDb();
  await db
    .prepare("INSERT INTO courses (kind, level, schedule, start_date, price, seats, is_open, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(c.kind, c.level, c.schedule, c.start_date, c.price, c.seats, c.is_open, c.sort)
    .run();
}

export async function updateCourse(id: number, c: CourseInput): Promise<void> {
  const db = await getDb();
  await db
    .prepare("UPDATE courses SET kind=?, level=?, schedule=?, start_date=?, price=?, seats=?, is_open=?, sort=? WHERE id=?")
    .bind(c.kind, c.level, c.schedule, c.start_date, c.price, c.seats, c.is_open, c.sort, id)
    .run();
}

export async function deleteCourse(id: number): Promise<void> {
  const db = await getDb();
  // Registrations keep their text label, they just lose the link to the course.
  await db.batch([
    db.prepare("UPDATE registrations SET course_id = NULL WHERE course_id = ?").bind(id),
    db.prepare("DELETE FROM courses WHERE id = ?").bind(id),
  ]);
}

// ---------------------------------------------------------------------------
// Registrations
// ---------------------------------------------------------------------------
export interface NewRegistration {
  course_id: number | null;
  course_label: string;
  full_name: string;
  email: string;
  phone: string;
  message: string;
  locale: string;
}

export async function createRegistration(r: NewRegistration): Promise<void> {
  const db = await getDb();
  await db
    .prepare("INSERT INTO registrations (course_id, course_label, full_name, email, phone, message, locale) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(r.course_id, r.course_label, r.full_name, r.email, r.phone, r.message, r.locale)
    .run();
}

export interface RegistrationFilter {
  status?: string;
  course?: string; // course id, or "none" for registrations without a course
  q?: string;
}

function buildWhere(f: RegistrationFilter): { sql: string; params: (string | number)[] } {
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (f.status && (STATUSES as readonly string[]).includes(f.status)) {
    clauses.push("status = ?");
    params.push(f.status);
  }
  if (f.course === "none") {
    clauses.push("course_id IS NULL");
  } else if (f.course && /^\d+$/.test(f.course)) {
    clauses.push("course_id = ?");
    params.push(Number(f.course));
  }
  if (f.q && f.q.trim()) {
    const like = `%${f.q.trim().replace(/[%_\\]/g, (m) => "\\" + m)}%`;
    clauses.push("(full_name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR course_label LIKE ? ESCAPE '\\')");
    params.push(like, like, like, like);
  }
  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

export async function listRegistrations(f: RegistrationFilter = {}, limit = 500): Promise<Registration[]> {
  const db = await getDb();
  const { sql, params } = buildWhere(f);
  const { results } = await db
    .prepare(`SELECT * FROM registrations ${sql} ORDER BY id DESC LIMIT ?`)
    .bind(...params, limit)
    .all<Registration>();
  return results;
}

export async function updateRegistration(id: number, status: string, notes: string): Promise<void> {
  if (!(STATUSES as readonly string[]).includes(status)) throw new Error("Invalid status");
  const db = await getDb();
  await db.prepare("UPDATE registrations SET status = ?, notes = ? WHERE id = ?").bind(status, notes.slice(0, 2000), id).run();
}

export async function deleteRegistration(id: number): Promise<void> {
  const db = await getDb();
  await db.prepare("DELETE FROM registrations WHERE id = ?").bind(id).run();
}

export async function registrationCounts(): Promise<Record<string, number>> {
  const db = await getDb();
  const { results } = await db
    .prepare("SELECT status, COUNT(*) AS n FROM registrations GROUP BY status")
    .all<{ status: string; n: number }>();
  const out: Record<string, number> = { all: 0, new: 0, contacted: 0, enrolled: 0, cancelled: 0 };
  for (const row of results) {
    out[row.status] = row.n;
    out.all += row.n;
  }
  return out;
}

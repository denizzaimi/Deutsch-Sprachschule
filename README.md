# Deutsch Sprachschule website

Website for the German language school in Tetovo (since 1997): public pages in four languages
(English, Shqip, Македонски, Deutsch), online course registration, and a password-protected admin panel.

**Stack:** [Astro](https://astro.build) (no React) · Cloudflare Workers · Cloudflare D1 (SQLite database)

## Run it on your computer

```bash
npm install
cp .dev.vars.example .dev.vars   # Windows: copy .dev.vars.example .dev.vars
npm run dev
```

Open http://localhost:4321

- Copy `.dev.vars.example` to `.dev.vars` first. It holds your local admin password (`ADMIN_PASSWORD`). **Change it**, and never commit `.dev.vars` (it is in `.gitignore`).
- The database is created automatically on first use, including 5 sample courses.
  Delete or edit them in the admin panel.

## Pages

| URL (English) | What |
| --- | --- |
| `/` | Home |
| `/courses` | Courses (loaded from the database) |
| `/services` | Services (translation, visa support, ...) |
| `/about`, `/contact` | About us, Contact |
| `/register` | Registration form (saves to the database) |
| `/admin` | Admin panel (registrations) |
| `/admin/courses` | Admin panel (manage courses) |

Other languages use a prefix: `/sq/...`, `/mk/...`, `/de/...`. English is at the root.

## Admin panel

- Log in at `/admin` with the password (single user).
- **Registrations:** search, filter by status or course, change status (New / Contacted / Enrolled / Cancelled),
  add private notes, open WhatsApp / email / phone with one click, export to CSV (opens in Excel).
- **Courses:** add, edit, close or delete courses. Set seats; a course shows "Full" automatically when
  the seats are taken (cancelled registrations free the seat).

## Where to change things

| I want to change... | Edit |
| --- | --- |
| Phone, address, email, WhatsApp, map, domain | `src/config/site.ts` |
| Any text on the website (all 4 languages) | `src/i18n/en.ts`, `sq.ts`, `mk.ts`, `de.ts` |
| Colors, fonts, spacing | `src/styles/global.css` (variables at the top) |
| Opening hours | `contact.hoursValue` in the language files |
| Courses and prices | Admin panel, no code needed |

### Placeholders you must replace before going live

- `src/config/site.ts`: address, phone, WhatsApp number, email, domain, social links, Google Maps embed.
- Testimonials (sample text), the "Our team" section, and opening hours.
- Service descriptions and "Why us" text are drafts. Please adjust them to what the school really offers.
- Albanian, Macedonian and German texts were written by an AI. **Have a native speaker proofread them.**
- Photos: none yet. Add real photos of the school and teachers; the layout is ready for them.

## Deploy to Cloudflare

I could not test the deployment from my environment, so treat these steps as a checklist and
tell me if anything differs on your screen.

1. Push the project to GitHub.
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Import a repository** and pick the repo.
   Build command: `npm run build`.
3. The database binding is declared in `cloudflare.config.ts` (`DB`, a D1 database named `deutsch-db`).
   If Cloudflare does not create it for you, create a D1 database in **Storage & Databases → D1** and connect it to the Worker as `DB`.
   The tables are created automatically on the first visit.
4. Add two **secrets** to the Worker (**Settings → Variables and Secrets**):
   - `ADMIN_PASSWORD`: your admin password (at least 8 characters, use a long one)
   - `SESSION_SECRET`: any long random text (at least 16 characters, e.g. 40+ random characters)
5. Add your domain under **Settings → Domains & Routes** and put the same domain in `src/config/site.ts` (`url`).
6. Open `/admin` on the live site and log in.

Alternatively, from your computer after `npx cf login`: `npm run deploy`.

## Security notes

- The admin cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, signed, and expires after 8 hours.
- Forms are protected against cross-site requests (Astro `checkOrigin`).
- The registration form has a hidden spam trap and a minimum fill-in time.
- **Recommended:** in Cloudflare add a **Rate limiting rule** for `/api/admin/login` (for example 10 requests per minute per IP)
  and consider **Cloudflare Turnstile** on the registration form if spam appears.
- Registrations contain personal data. Only share the admin password with staff who need it, and delete old records you no longer need.

## Ideas for later

- Email notification to the school for every new registration (Resend or MailChannels).
- Photo gallery, news / blog, teacher profiles.
- Online payment for courses.
- Per-language course descriptions edited in the admin panel.

## Project structure

```
cloudflare.config.ts      Cloudflare bindings (database + secrets)
astro.config.mjs          Astro + languages
db/schema.sql             Reference copy of the database tables
src/config/site.ts        Contact details
src/i18n/                 Translations (en, sq, mk, de)
src/pages/[...locale]/    Public pages (one file serves all 4 languages)
src/pages/admin/          Admin panel pages
src/pages/api/admin/      Admin actions (login, update, export ...)
src/lib/db.ts             Database access
src/lib/auth.ts           Login / session
src/middleware.ts         Protects /admin
src/styles/               global.css (website), admin.css (panel)
```

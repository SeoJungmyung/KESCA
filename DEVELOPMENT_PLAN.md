# KESCA Website — Development Plan

> **Read this first.** This is the single source of truth for building the KESCA website.
> Antigravity (or any developer) should follow this document for stack, folder structure,
> database, API, and features. If anything here conflicts with the sample mockup page,
> follow the decisions from the November 10, 2026 meeting listed in Section 10.

## 1. Project overview

- **Client:** KESCA — Kitchen Exhaust Systems Cleaners Association (volunteer project for Air Advocates; contact: Rob Sweet, info@airadvocates.net).
- **Goal:** A new public website for KESCA. Benchmark: IKECA (https://www.ikeca.org/) — keep a similar, trusted structure, but with a more modern design that is easier to use.
- **Approved:** November 10, 2026 meeting — Rob approved the structure and design ("pretty nice"). The homepage is built with the structure decided in that meeting (Section 10).
- **Next meeting:** Friday, December 4, 2026, 10:00–11:00 AM EST (7th meeting, same Google Meet link). The confirmation email about the November 10 decisions was prepared but **not sent** (November 11 decision) — the content is in the Notion meeting page instead.
- **Proposal:** November 5, 2026 — JavaScript, React.js frontend, Node.js backend.
- **Stack change (December 3, 2026):** backend switched from Node.js/Express to **PHP + MySQL** — Network Solutions shared hosting does not support Node.js. Frontend stays React. Login switches from JWT to PHP sessions. User roles: `admin` / `business` / `inspector` / `visitor` (default `visitor`); there is no separate student role — a student becomes a business or an inspector after completing a course.
- **Monorepo:** one repository, two top-level projects: `frontend/` and `backend/`.

## 2. Tech stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React 18 + Vite | All component files use **`.js`** (no `.jsx` files). JSX syntax is used inside `.js` files — this is the standard way. |
| UI library | Ant Design (antd) 5.x | Use antd components first (Layout, Menu, Button, Card, Table, Form, Modal, Tabs, List, Breadcrumb, Grid). Custom CSS only when antd cannot do it. |
| Routing | react-router-dom v6 | See route table in Section 9. |
| HTTP | `fetch` (browser built-in) | No axios. One central client (`frontend/src/api/client.js`) used by every feature. |
| Backend | PHP 7.4+ (Apache, Network Solutions shared hosting) | REST JSON API only. No server-rendered pages. Server runs PHP 8.4.27. |
| Database | MySQL 5.7 (Network Solutions) | Accessed only through PDO with prepared statements. Never concatenate user input into SQL. |
| Data access | PDO (PHP built-in) | No ORM. SQL lives in small query functions, not in endpoint files. |
| Auth | PHP session + password_hash / password_verify | Session check helper (Section 7). |
| Dev tools | ESLint, Prettier | Same style rules in both projects. |

## 3. Repository layout

```
KESCA/
├── DEVELOPMENT_PLAN.md        # this file
├── README.md                  # how to run the project (keep updated)
├── .gitignore                 # node_modules, config.php, dist, build
├── frontend/                  # React app (Section 4)
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── public/                # logo, favicon, static images
│   └── src/
└── backend/                   # PHP API (Section 5)
    ├── config.php             # DB credentials — NEVER committed (see Section 12)
    ├── config.example.php     # template only — committed
    ├── db.php                 # PDO connection
    ├── auth.php               # session + role checks
    ├── lib/                   # shared helpers (respond, validate, upload)
    ├── sql/                   # schema.sql, seed.sql
    └── api/                   # one .php file per endpoint group
```

## 4. Frontend structure (React)

```
frontend/src/
├── index.js                   # entry: renders <App />
├── App.js                     # ConfigProvider (antd theme) + router
├── routes/
│   └── AppRoutes.js           # all routes (Section 9)
├── pages/                     # one folder per page
│   ├── Home/
│   │   ├── HomePage.js
│   │   ├── components/        # only used by Home (HeroVideo, Highlights, MapPreview)
│   │   └── HomePage.css
│   ├── About/
│   ├── Standards/
│   ├── Certification/
│   ├── Education/
│   ├── FindAPro/              # certified business directory + maps
│   ├── Events/
│   ├── Gallery/               # Before / After gallery
│   ├── Inquiry/               # customer inquiry board + form
│   ├── Contact/
│   ├── Verify/                # certificate verification
│   └── Admin/                 # login + content management
├── components/
│   ├── common/                # shared: TopBar, Header, Footer, Hero, SectionTitle,
│   │                          # BusinessCard, MapView, Loading, EmptyState
│   └── ...                    # feature components live under their page folder,
│                              # not here, unless shared by 2+ pages
├── api/
│   ├── client.js              # fetch wrapper: relative base URL (/api), JSON,
│   │                          # session cookie (credentials: 'same-origin'),
│   │                          # 401 handling, error normalization
│   ├── auth.js
│   ├── businesses.js
│   ├── certifications.js
│   ├── standards.js
│   ├── courses.js
│   ├── events.js
│   ├── gallery.js
│   └── inquiries.js
├── hooks/                     # useBusinesses, useEvents, useAuth, ...
├── context/
│   └── AuthContext.js         # logged-in user + role (from /api/auth/me.php)
├── utils/
│   ├── format.js              # dates, phone, province names
│   └── validation.js
└── styles/
    ├── theme.js               # antd ConfigProvider tokens (navy primary, large readable text)
    └── global.css
```

### Frontend rules

1. **File extension:** every React file is `.js`. Never create `.jsx` files.
2. **One component per file.** Component name = file name (PascalCase). One folder per page, one folder per feature.
3. **antd first:** always try antd components before writing custom markup/CSS. Theme (colors, font sizes) lives in `styles/theme.js` via `ConfigProvider`.
4. **All API calls go through `api/client.js`** (fetch, `async/await`). Components never call `fetch` directly and never hard-code the API URL — it is the relative path `/api` (same domain, so no CORS).
5. **Errors:** the client returns a normalized error; pages show antd `message` / `Result` states, never a blank page.
6. **Mobile first:** every page is designed for a small screen first, then desktop. Large, plain, readable text (one of the "better than IKECA" points).

## 5. Backend structure (PHP + MySQL)

```
backend/
├── config.php                 # DB credentials (host, name, user, password) — git-ignored, never committed
├── config.example.php         # template with empty values — committed
├── db.php                     # PDO connection (utf8mb4, exceptions, UTC dates)
├── auth.php                   # requireLogin(), requireAdmin(), currentUser() — session checks (Section 7)
├── lib/
│   ├── respond.php            # single JSON shape: success + { error: { code, message } }
│   ├── validate.php           # input validation helpers
│   └── upload.php             # image upload (gallery before/after photos)
├── sql/
│   ├── schema.sql             # CREATE TABLE statements (Section 6)
│   └── seed.sql               # Phase 1 seed data
└── api/
    ├── health.php             # GET /api/health -> { ok: true }
    ├── auth/
    │   ├── login.php          # POST — email + password, creates session
    │   ├── logout.php         # POST — destroys session
    │   └── me.php             # GET — current user + role
    ├── businesses.php         # directory list + one business + admin manage
    ├── certifications.php
    ├── standards.php
    ├── courses.php            # courses + enroll
    ├── events.php
    ├── gallery.php            # Before/After items + admin upload
    ├── inquiries.php          # public form (saved) + admin board
    ├── verify.php             # certificate verification
    ├── content.php            # editable page content
    └── admin.php              # admin-only helpers
```

> **No framework:** plain PHP files, one file (or one small group) per resource.
> Shared logic lives in `lib/` and `auth.php`, never copied into endpoint files.

### Backend rules

1. **Endpoints are thin:** validate input, run a prepared statement, return JSON via `respond.php`. No SQL string building with user input.
2. **Tables own the schema:** tables are created by SQL files in `backend/sql/` (`schema.sql`, `seed.sql`); changes go through a new numbered SQL file, never by hand-editing the database.
3. **One resource = one endpoint file** (same name).
4. **Errors:** all errors return `{ "error": { "code", "message" } }` with the right HTTP status.
5. **No secrets in code:** DB credentials live only in `config.php` (git-ignored). `config.example.php` shows the keys with empty values.

## 6. Database (MySQL + PDO)

- Create the database once: `CREATE DATABASE kesca CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
- Connection lives only in `backend/db.php` and reads credentials from `backend/config.php`. No credentials in code.
- Seed data (Phase 1): 6 sample certified businesses across Ontario, 3 certification
  levels, a few standards, courses, events, and gallery items — so every page works
  before real data exists.

> **Dates:** store in UTC; convert to local time only when displaying. Set the PDO
> connection charset to utf8mb4.

### Tables

| Table | Key columns |
|---|---|
| `users` | id, name, email (unique), password_hash, role (`admin` / `business` / `inspector` / `educator` / `visitor`), created_at |
| `businesses` | id, name, province, city, address, latitude, longitude, phone, email, website, services, certified (boolean), certification_id (FK), created_at |
| `certifications` | id, name, level (`Technician` / `Supervisor` / `Inspector`), description |
| `standards` | id, title, body, category (`cleaning` / `inspection` / `maintenance`) |
| `courses` | id, title, level, description, price_cents, is_free (free course for owners), certification_id (FK) |
| `enrollments` | id, user_id (FK), course_id (FK), paid_by (`owner` / `employer`), status, completed_at |
| `events` | id, title, description, starts_at, ends_at, location, url |
| `gallery_items` | id, title, business_id (FK), before_image_url, after_image_url, latitude, longitude, kml_ref, created_at |
| `inquiries` | id, name, email, phone, message, status (`new` / `answered`), created_at |
| `content_pages` | id, slug (unique, e.g. `about`, `home-hero`), title, body |
| `partners` | id, name, url, logo_url |

## 7. Authentication (login + session)

1. `POST /api/auth/register` — name, email, password (password_hash, min 8 chars, role defaults to `visitor`). Who can create accounts is decided with Rob (admin creates accounts vs. signup then approval).
2. `POST /api/auth/login` — email + password → on success creates a PHP session (`$_SESSION['user_id']`, `$_SESSION['role']`) and returns `{ user }`.
3. `POST /api/auth/logout` — destroys the session.
4. `GET /api/auth/me` — returns the current user from the session, or `401`.
5. **Helper `auth.php: requireLogin()`** — every protected endpoint calls it. It checks the session, loads the user, and returns `401` when there is no valid session.
6. **Helper `auth.php: requireAdmin()`** — runs after `requireLogin()`, allows only `role === 'admin'`.
7. Frontend: no token. `api/client.js` sends `credentials: 'same-origin'` so the session cookie goes with every request. `AuthContext` holds the logged-in user (from `/api/auth/me`); `/admin/*` routes are protected and redirect to `/admin/login` when there is no valid session. On `401`, log out.

## 8. API endpoints

Base URL: `/api` (relative path, same domain) in development and production. Local test uses the PHP built-in server (Section 13).

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | — | create account |
| POST | `/auth/login` | — | log in, creates session, returns user |
| POST | `/auth/logout` | session | log out, destroys session |
| GET | `/auth/me` | session | current user |
| GET | `/businesses?province=&q=&certified=` | — | directory list (filter + search + pagination) |
| GET | `/businesses/:id` | — | one business |
| POST / PUT / DELETE | `/businesses[/:id]` | admin | manage directory |
| GET | `/businesses/map?type=certified\|licensed` | — | map pins (lat/lng) for the two maps |
| GET | `/certifications` | — | certification levels |
| GET | `/standards` | — | standards list (with linked courses) |
| GET | `/courses` | — | courses (free flag visible) |
| POST | `/courses/:id/enroll` | session | enroll in a course |
| GET | `/events` | — | upcoming events + news |
| GET | `/gallery` | — | Before/After items (with GPS) |
| POST | `/gallery` | admin | upload a Before/After item (images) |
| POST | `/inquiries` | — | public inquiry form (saved to DB) |
| GET | `/inquiries` | admin | inquiry board |
| GET | `/verify/:code` | — | verify a certificate |
| GET | `/content/:slug` | — | editable page content |
| PUT | `/content/:slug` | admin | edit page content |
| GET | `/partners` | — | partner links |

## 9. Pages / routes (frontend)

| Route | Page | Purpose |
|---|---|---|
| `/` | Home | Video hero → About → Education & Certification → small certified-business map → Contact Us |
| `/about` | About KESCA | who KESCA is, what it does |
| `/standards` | Standards | cleaning / inspection / maintenance standards; hover a standard → its courses and directory |
| `/certification` | Certification | 3 levels + 4-step path to get certified |
| `/education` | Education | courses, free course for owners, employee training |
| `/find-a-pro` | Find a Pro / Find certified companies | directory + two maps (certified locations, licensed contractors), province filter, search |
| `/events` | Events & News | upcoming events list |
| `/gallery` | Installation Gallery | Before/After photos with business + GPS |
| `/inquiry` | Customer Inquiry | form (saved) + inquiry board preview |
| `/contact` | Contact Us | contact form + details |
| `/verify` | Verify a Certificate | check a certificate code |
| `/admin/login` | Admin login | PHP session login |
| `/admin` | Admin | edit content, businesses, courses, events, gallery, inquiries |

## 10. Decisions from the November 10, 2026 meeting (must follow)

These override the older proposal text and the sample mockup wherever they differ.

1. **Top bar:** remove the word **"Membership"** — "Find a Pro" covers it.
2. **Menu order:** **Find a Pro** sits between **Standards** and **Certification**.
3. **Top bar buttons:** **"Find certified companies"** and **"Get certified"**.
4. **Education button is required** — education is the biggest selling point.
5. **Consumer view:** the button that finds certified **restaurants** must stand out — ordinary visitors rarely click anything else.
6. **Two maps:** one for certified locations, one for licensed contractors.
7. **Standards:** hovering a standard shows related content (courses, directory).
8. **Gallery:** include it; it can connect to KML files (latitude/longitude, GPS positions).
9. **"Find a Pro" button** is currently hard to see — move it higher and make it prominent.
10. **Upcoming Events** is needed (public awareness).
11. **KESCA direction (not IKECA):** IKECA only sells membership/education and does not guarantee the cleaning was done. KESCA must actually enforce a **preventative maintenance code**. Before/After photos are the proof that grease was removed (they cannot be faked — GPS and time differ). Emphasize the economic payback of maintenance: saving electricity, saving repair costs, preventing food-poisoning lawsuits, reducing fire risk.
12. **Scope:** beyond kitchen exhaust — refrigeration and walk-in coolers, grease traps, dryer exhaust, bathroom exhaust, supply (make-up air) systems.
13. **Do not sell membership as the goal.** The goal is to gather industry people (even ~25) and set the industry standard; government will follow. Consumer demand for certified restaurants pushes uncertified ones to get certified.
14. **Rob's own logo and emailed content must be kept.** Do not replace them with new copy without asking Rob.
15. **Fonts:** Rob did not like the fonts chosen in the mockup — propose font options and let Rob choose, do not keep the mockup fonts as final.
16. **Video:** homepage opens with a short, high-quality, easy-to-understand video titled **"A video about The Dangers of Not Air Ventilating the Kitchen"** — it shows what KESCA does and sparks customers' interest. It is **not** a hero/ad video and **not** a documentary about hazardous substances. **The video itself is to be made and sent by Rob** — until it arrives, show the storyboard/placeholder, never a fake video.
17. **Partners:** clear links to Friendly Green Giant, Air Advocates, and Slumlord Patrol.
18. **Links to other official websites:** follow the *idea* of the old Strongpoint layout Rob sent on November 10, 2026 (http://airmedics.ipage.com/public_html/public_html/air-medics.ca/newadventures/strong.htm) — a sidebar with icon links to the other official sites (KESCA Certified, Air Advocates Certified, Strongpoint Adventures, Air-Medics TV, Air-Medics Kids!) plus links to the official Strongpoint site (strongpointadventures.com) and Air-Medics site (air-medics.ca). **Linking idea only — do not copy the old design** (very old fixed-width blue/white layout, footer copyright 1988–2011).

## 11. Features checklist

- [ ] Homepage in the Section 9 order, with the video area (placeholder until Rob sends the video)
- [ ] Certified business directory with province filter, search, and two maps
- [ ] Map pins from `latitude`/`longitude`; KML import for gallery/business locations
- [ ] Before/After gallery with image upload (admin) and GPS display
- [ ] Education & certification: 3 levels, 4-step path, free owner course, paid employee training, certificate verification
- [ ] Events & news (upcoming first)
- [ ] Inquiry form saved to DB + admin inquiry board
- [ ] Admin login (PHP session) and content editing (pages, businesses, courses, events, gallery)
- [ ] Partner links (Friendly Green Giant, Air Advocates, Slumlord Patrol) + links to other official sites (Strongpoint Adventures, Air-Medics) in the old Strongpoint sidebar style — links only, not the old design; Contact page; responsive mobile-first layout; large readable text
- [ ] SEO basics: page titles, meta descriptions, semantic HTML

## 12. Coding conventions

- **`.js` only, never `.jsx`.** JSX syntax inside `.js` is standard and required.
- **One component per file**, PascalCase file names, one folder per page / feature / component group.
- **antd first** — prefer antd components; theme tokens in `frontend/src/styles/theme.js`.
- **fetch only** — all requests through `api/client.js`; `async/await`; central error handling.
- **Naming:** files `camelCase.js` for utils/hooks, `PascalCase.js` for components; API routes `kebab-case` plural nouns.
- **No secrets in git:** `config.php` is git-ignored; only `config.example.php` is committed. Never commit passwords or DB credentials.
- **Git:** work on feature branches (`feat/homepage`, `feat/directory`, `fix/auth`); small commits, English commit messages; `main` always runs.
- **Language:** code, comments, and user-facing site text are in **English** (plain, simple English — Rob is not computer-savvy). This plan is in English for the same reason.

## 13. Environment & running the project

Prerequisites: Node.js 20 LTS + npm (frontend build only), PHP 7.4+, MySQL 5.7+.

```bash
# database (run once — in the Network Solutions panel, or local MySQL)
mysql -u root -p -e "CREATE DATABASE kesca CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u kesca -p kesca < backend/sql/schema.sql
mysql -u kesca -p kesca < backend/sql/seed.sql

# backend (local test)
cd backend
cp config.example.php config.php   # then fill in DB_* values
php -S localhost:8000              # http://localhost:8000, GET /api/health.php -> { ok: true }

# frontend (new terminal)
cd frontend
npm install
npm run dev                        # Vite, http://localhost:5173
                                   # vite.config.js proxies /api to http://localhost:8000 during development
```

`backend/config.example.php`:

```php
<?php
// Copy to config.php and fill in real values. NEVER commit config.php.
return [
  'DB_HOST' => '127.0.0.1',
  'DB_PORT' => 3306,
  'DB_USER' => 'kesca',
  'DB_PASSWORD' => '',
  'DB_NAME' => 'kesca',
];
```

## 14. Development phases (work in this order)

1. **Phase 0 — Skeleton:** repo layout (Section 3), `package.json` (frontend only), `.gitignore`, `README.md`, `config.example.php`. Both apps start (`/api/health.php` OK, frontend shows "Hello KESCA").
2. **Phase 1 — Backend skeleton:** `config.php`, `db.php`, `auth.php`, `schema.sql` + `seed.sql`, auth (`register`/`login`/`logout`/`me`), `requireLogin()` + `requireAdmin()`, `respond.php` error shape.
3. **Phase 2 — Frontend skeleton:** Vite + React + antd, `ConfigProvider` theme, routing, layout (TopBar/Header/Footer), `api/client.js`, `AuthContext`.
4. **Phase 3 — Public pages:** Home (with video placeholder) → About → Standards → Certification → Education → Find a Pro → Events → Gallery → Inquiry → Contact → Verify.
5. **Phase 4 — Features:** directory filters + two maps, gallery upload, inquiry board, certificate verification, KML import.
6. **Phase 5 — Admin:** login, content editing, business/course/event/gallery/inquiry management.
7. **Phase 6 — Polish:** responsive check on phone + desktop, SEO, accessibility, no console errors, README updated, deploy prep.

## 15. Deployment

- Hosting: Network Solutions shared hosting, domain kesca.net (Rob's account; Jungmyung has Technical Contact access since November 27, 2026).
- Shape: frontend as a static build + PHP API on the same host. Upload the `frontend` build output to `public_html/` and the `backend/` contents to `public_html/api/`. The database is the Network Solutions MySQL database. No separate backend host, no `VITE_API_URL` — the frontend calls the relative path `/api`.
- Apache: `frontend/public/.htaccess` (SPA fallback) must be included in the build output so direct links and refreshes work; `/api/*.php` are real files, so the rewrite skips them.
- **Do not deploy to a public URL before Rob confirms.** (December 3, 2026: Rob was emailed that the login/course system is being rebuilt for this hosting and may not be finished for the December 4 meeting.)

## 16. Definition of done

- Every route in Section 9 renders without errors; API endpoints in Section 8 return the documented shapes.
- Admin routes reject requests without a valid session; the frontend redirects to login.
- Maps show real pins from the database; directory filters work; inquiry form saves and appears in the admin board.
- The site is usable on a phone (single column, readable text, no horizontal scroll).
- `README.md` explains setup in under 10 steps.

## 17. References

- Sample mockup page (design reference only, not the real site):
  https://muse.ai/s/kesca-sample-page-xvu6cuaxfxm5xwxp/tyLMN36Sa9xtSMwm7zAS8H0xYC9F0pzTByfZWwgaSK8
- IKECA benchmark: https://www.ikeca.org/
- Proposal sent November 5, 2026 (React.js frontend, Node.js backend). Backend changed to PHP on December 3, 2026 — Network Solutions shared hosting does not support Node.js.
- Meeting notes: November 3, November 8, November 10, 2026 (structure, top-bar, and direction decisions); November 13, 2026 (4th meeting — "what's missing" list review; time TBD, Rob to confirm by text).
- Rob's Strongpoint layout example (November 10, 2026): http://airmedics.ipage.com/public_html/public_html/air-medics.ca/newadventures/strong.htm — linking idea only, not the design.
- Notion meeting pages: "KESCA 3번째 미팅" (November 10 prep), "KESCA 4번째 미팅" (November 13 prep, includes the 12-item "what's missing" list) under "면접, 미팅 대비".
- Contact: Rob Sweet, Air Advocates, info@airadvocates.net.

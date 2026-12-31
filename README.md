# CampusHub Frontend

Static React (Vite + TypeScript) single-page app.

## Mock accounts
Only with `npm run dev:mock` (see "Without the backend" below). Password for all: `Demo1234`.

| E-mail                     | Account                                   |
|----------------------------|-------------------------------------------|
| `ayse.yilmaz@metu.edu.tr`  | Verified student                          |
| `burak.celik@metu.edu.tr`  | Not verified yet: log in, then verify     |
| `zeynep.demir@metu.edu.tr` | University Admin (can create, edit and delete events, and create clubs) |
| `mert.aydin@metu.edu.tr`   | Verified student, to assign as a Club Manager when trying Create club |

Verification code: `123456`.

## Visuals
<img width="1612" height="1074" alt="18 Robotics Demo Day" src="https://github.com/user-attachments/assets/a7f9c14a-e3d5-4e4b-b151-6ca4dff68b6f" />



## Requirements
- Node.js 22 (see `.nvmrc`; minimum 20.19)

## Development
```bash
npm install
npm run dev        # http://localhost:5173
```
Requests to `/api/*` are proxied to the backend at `http://localhost:8080` (see `vite.config.ts`).

### Without the backend (mock API)
```bash
npm run dev:mock   # http://localhost:5173, /api/* answered by the mock in mock/
```
The mock covers sign-up, e-mail verification (OTP), resending the code, log-in, token refresh, log-out, `GET /api/me`,
listing events, event details, and creating, editing and deleting events (University Admin only), clubs
(with club pages, their announcements, joining and leaving clubs, and club events with a quota),
study groups (list, create, group page), and user and role management (System Admin only), with the same rules
as the backend (6-digit code, valid 10 minutes, 5 attempts, 60 s before a new code). No e-mail is sent:
the code is always **`123456`** and is also printed in the terminal. Data lives in memory and resets when
the dev server restarts. Ready-made accounts (password `Demo1234`): `ayse.yilmaz@metu.edu.tr` (verified student),
`burak.celik@metu.edu.tr` (waiting for verification), `zeynep.demir@metu.edu.tr` (University Admin) and
`mert.aydin@metu.edu.tr` (verified student, to assign as a Club Manager). The mock is never part of `npm run build`.

## Project structure
Code is grouped by feature (events, clubs, auth, ...). Import with the `@/` alias (`@/lib/http`), not `../../`.

```
src/
├── main.tsx        # Entry point: mounts <App />
├── App.tsx         # Root component
├── index.css       # Global styles
├── pages/          # One component per screen (EventsPage.tsx, ClubPage.tsx, ...)
├── features/       # One folder per feature, flat files inside, e.g.
│   └── events/
│       ├── EventCard.tsx   # UI used by this feature
│       ├── api.ts          # Backend calls (uses http() from @/lib/http)
│       └── types.ts        # Types for this feature
├── components/     # Shared UI used by several features (Button, Modal, ...)
└── lib/            # Helpers: http.ts (API client), env.ts (VITE_* config)
```

Rules of thumb:
- **Pages are thin:** they put features together; the real work lives in `features/`.
- **No `fetch` in components:** backend calls go in a feature's `api.ts`.
- **Start inside the feature;** move something to `components/` or `lib/` only once a second feature needs it.
- Add sub-folders (e.g. `features/events/components/`) only when a feature grows to many files.

## Authentication (access + refresh token)
| | Access token | Refresh token |
|---|---|---|
| Lifetime | 15 min | 7 days |
| Where | Response body; kept **in memory only** (`features/auth/session.ts`) | `campushub_refresh` cookie: `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` |
| Sent as | `Authorization: Bearer …` on signed-in calls | Automatically by the browser, only to `/api/auth/*` |
| Checked by | Signature + expiry (stateless) | Lookup in the database (can be revoked) |

Endpoints:
- `POST /api/auth/login` → `{ accessToken, expiresAt, user }` + sets the refresh cookie.
- `POST /api/auth/refresh` (cookie only) → same body + a **new** refresh cookie (rotation).
  `401` when the session has ended. Re-using an old refresh token is treated as theft: every session of that user ends.
- `POST /api/auth/logout` (cookie) → `204`, revokes all refresh tokens of the user (logs out every device), clears the cookie.

In the frontend:
- After a page load there is no access token yet: the app calls `/refresh` once (`status: 'loading'`).
- Signed-in calls use `http(path, init, { auth: true })`. It adds the access token; if the token has expired
  or the server answers `401`, it refreshes once and retries. If the refresh is refused, the session has ended
  and protected pages send the student to Log in.
- Only one refresh runs at a time, also across tabs (Web Locks API), so rotation never sees the same token twice.
  Log-in / log-out in one tab is broadcast to the other tabs (`BroadcastChannel`).
- The API must be **same-origin** (`/api` behind nginx, or the Vite proxy in development), so the cookie is sent
  and `SameSite=Strict` protects `/refresh` and `/logout` against CSRF.

## Roles
Hiding buttons and pages by role (e.g. Create event for `UNIVERSITY_ADMIN`, `RequireRole`) only keeps the
screens clear. **The backend must check the role on every request** and answer `403` with code `FORBIDDEN`,
because anyone can call the API directly.

`DEVELOPER_ADMIN` (COD-133) is the development team: the backend gives it to the verified accounts whose e-mail is
in `APP_DEVELOPER_ADMIN_EMAILS` (server configuration only) and lets it do everything every other role can. It is never
stored and cannot be given in the app. On the screens, compare roles with `hasRole` / `isUniversityAdmin`
(`src/features/auth/roles.ts`), not `user.role === …`, so Developer Admins see what every role sees. With the mock:
`APP_DEVELOPER_ADMIN_EMAILS=ayse.yilmaz@metu.edu.tr npm run dev:mock`.

The table lists the other roles; `DEVELOPER_ADMIN` may call every endpoint.

| Endpoint | Allowed roles |
|---|---|
| `GET /api/events`, `GET /api/events/{id}` | every signed-in user |
| `POST /api/events` | `UNIVERSITY_ADMIN` |
| `PUT /api/events/{id}`, `DELETE /api/events/{id}` | `UNIVERSITY_ADMIN`, or for a club event the club's own `CLUB_MANAGER` (COD-159; editing closes 24 hours before the start) |
| `GET /api/clubs` | every signed-in user |
| `POST /api/clubs` | `UNIVERSITY_ADMIN` (COD-119; the student in `managerEmail` becomes `CLUB_MANAGER`) |
| `GET /api/clubs/manager-candidates?q=` | `UNIVERSITY_ADMIN` (verified students without a club, for Create club) |
| `GET /api/clubs/{id}` | every signed-in user (COD-18: also `memberCount` and `member`) |
| `POST /api/clubs/{id}/events` | the club's own `CLUB_MANAGER` (COD-17; a club event with `capacity` 1–10000; joining a full event gives 409 `EVENT_FULL`) |
| `POST /api/clubs/{id}/membership`, `DELETE /api/clubs/{id}/membership` | `STUDENT`, `CLUB_MANAGER` (COD-18; join and leave a club; joining twice gives 409 `ALREADY_JOINED`) |
| `PUT /api/clubs/{id}` | `UNIVERSITY_ADMIN`, or the club's own `CLUB_MANAGER` (COD-16; edit name/description) |
| `DELETE /api/clubs/{id}` | `UNIVERSITY_ADMIN` (the manager goes back to `STUDENT`) |
| `GET /api/clubs/{id}/announcements` | every signed-in user (COD-16; newest first, paged) |
| `POST /api/clubs/{id}/announcements`, `PUT` / `DELETE /api/clubs/{id}/announcements/{announcementId}` | the club's own `CLUB_MANAGER` (COD-16) |
| `PUT /api/clubs/{id}/manager` | `UNIVERSITY_ADMIN` (new Club Manager; the previous one goes back to `STUDENT`) |
| `GET /api/me/clubs` | every signed-in user (the clubs they manage; shown on My account) |
| `GET /api/me/joined-clubs` | every signed-in user (COD-158; the clubs they have joined, A to Z; shown on the Clubs page) |
| `GET /api/study-groups`, `GET /api/study-groups/{id}` | every signed-in user (COD-19) |
| `POST /api/study-groups` | `STUDENT`, `CLUB_MANAGER` (COD-19; the creator becomes the first member) |
| `GET /api/listings?q=`, `GET /api/listings/{id}` | every signed-in user (COD-24; open listings newest first, `q` searches the title and description; a closed listing's page still opens) |
| `POST /api/listings` | `STUDENT`, `CLUB_MANAGER` (COD-23; `type` `SECOND_HAND`, `LOST` or `FOUND`, `title` and `description` required) |
| `POST /api/listings/{id}/close` | the listing's owner (COD-23; closing again changes nothing) |
| `GET /api/users?q=` | `SYSTEM_ADMIN` (COD-13; accounts whose name or e-mail contains `q`, A to Z, paged) |
| `PUT /api/users/{id}/role`, `PUT /api/users/{id}/status` | `SYSTEM_ADMIN` (COD-13; role `STUDENT`, `UNIVERSITY_ADMIN` or `SYSTEM_ADMIN`; status `DISABLED` or `ACTIVE` again. Not for their own account, a Developer Admin's or an unverified one; a Club Manager's role is changed on the club pages) |

## Paging
List endpoints use Spring's `Pageable` conventions: `GET /api/events?page=0&size=10`
(`page` counts from 0, `size` 1–50, defaults 0 and 10; invalid values → `400 VALIDATION_FAILED`).
The answer is `{ content: [...], page, size, totalElements, totalPages }`; a page past the end has empty `content`.
In the app the address shows the page counted from 1 (`/events?page=2&size=20`), so Back/Forward, reload and
shared links keep the page.

## API errors
Every non-2xx response is an RFC 9457 Problem Details body (Spring `ProblemDetail`,
`Content-Type: application/problem+json`) with two extra members:

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Please check the highlighted fields.",
  "instance": "/api/auth/register",
  "code": "VALIDATION_FAILED",
  "fieldErrors": { "password": "Password must be at least 8 characters with a letter and a number." }
}
```

- `detail`: text shown to the user. 500 responses have no `detail` (nothing internal leaks out).
- `code`: stable, machine-readable reason. The full list is `src/lib/errorCodes.ts`.
  The frontend decides what to do from `status` + `code`, **never from the `detail` text**.
- `fieldErrors`: only for validation errors, keyed by the request field name (`email`, `password`, ...),
  so each message appears under the matching form field.

`http()` turns this into an `HttpError` with `status`, `code`, `fieldErrors` and `message` (= `detail`).

## Tests
```bash
npm test           # runs the automated tests once (Vitest)
```
Test files sit next to the code they check (`*.test.ts`): `src/features/auth/validation.test.ts` (sign-up and
log-in rules) and `src/features/events/validation.test.ts` (Create event form). The pull-request CI workflow runs
them, and a failing test fails the check (COD-142, review finding 4).

## Build
```bash
npm run build      # type-checks, then writes static files to dist/
npm run preview    # serve dist/ locally to check the build
```
`dist/` contains only static files (`index.html` + hashed assets under `dist/assets/`).
On merge to `main`, `.github/workflows/deploy.yml` uploads `dist/` to S3 and unpacks it on the EC2
instance under `/var/www/campushub/` (served by nginx, which also proxies `/api` to the backend).
AWS setup: see `campushub-backend/deploy/README.md`.

In CI, prefer `npm ci` over `npm install` (requires the committed `package-lock.json`).

### Hosting notes
- Files under `assets/` have content hashes in their names and can be cached forever
  (`Cache-Control: public, max-age=31536000, immutable`); `index.html` should be `no-cache`.
- The app uses client-side routing (`/login`, `/events/12`, ...), so the server must answer unknown paths
  with `index.html`. The production nginx config already does this
  (`try_files $uri $uri/ /index.html;` in `campushub-backend/deploy/nginx-campushub.conf`);
  Vite's dev and preview servers do it too.

## Configuration
Build-time env vars (see `.env.example`):

| Variable            | Default | Purpose                                              |
|---------------------|---------|------------------------------------------------------|
| `VITE_API_BASE_URL` | `""`    | API origin; empty means same origin (`/api/...`).    |



## AI Usage

We used AI tools during this project as an assistant. The team made every decision and reviewed every change.
### Tool
- Claude Code
### What we used it for
**Frontend (React + TypeScript + Vite)**
- Building the screens: sign up, e-mail verification with an OTP code, log in and log out, the event list and event details, and creating, editing and deleting events for the University Admin.
- Writing the mock API (`npm run dev:mock`), so the frontend could be built and tested before the backend endpoints were ready.

### How we used it.
- We ran every code change in the browser and checked it ourselves first. Then it went through a pull request with a team member's approval and a green CI run before it was merged into `main`.
- The AI did not change any document without the Product Owner's approval; changes were made step by step.
- Product decisions (scope, priorities, roles, sprint plan) were made by the team. The AI only suggested options.
  
### What we did not use it for
- Secret information such as passwords, API keys or e-mail lists was not shared with the AI and is not stored in the repository.
- The AI had no access to the production server or the AWS account.
- The team tested the system and found bugs, for example the automatic move to the next OTP box.


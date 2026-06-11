# AGENTS.md

Instructions for AI agents working in this repository.

## Project Overview

RunTracker is a simple running activity tracker (Node.js/Express) where users
register, log runs manually, and share them via public links. It includes a
public REST API and an MCP server for AI assistant integration.

## Setup

```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL and JWT_SECRET
npm run migrate        # creates tables in PostgreSQL
```

Required environment variables (see `.env.example`):
- `DATABASE_URL` — PostgreSQL connection string (e.g. Neon, Supabase)
- `JWT_SECRET` — secret for signing JWTs
- `NODE_ENV` — `development` or `production`
- `PORT` — defaults to 3000

## Running

```bash
npm start        # production
npm run dev      # dev with auto-restart (node --watch)
npm run mcp      # start MCP server (stdio transport)
```

## Testing

```bash
npm test
```

- Tests use **Jest + Supertest** with mocked PostgreSQL (`pg` module is mocked).
- All test files live in `tests/` and follow the pattern `*.test.js`.
- Tests mock `../db` to avoid needing a real database connection.
- When adding a new route file, add a corresponding test file.
- Run tests after every change; all 24+ tests must pass.

## Project Structure

```
├── server.js            # Express app entry point, route mounting, exports {app, start}
├── db.js                # PostgreSQL pool + migrate() function
├── mcp-server.js        # MCP server (stdio, read-only public data tools)
├── middleware/
│   └── auth.js          # JWT verification middleware
├── routes/
│   ├── auth.js          # POST /api/auth/register, /api/auth/login
│   ├── activities.js    # CRUD /api/activities (authenticated)
│   └── public.js        # GET /api/public/* (no auth)
├── public/              # Static frontend (served by Express)
│   ├── index.html       # Main SPA (login/register + dashboard)
│   ├── shared.html      # Shared activity viewer
│   ├── css/style.css    # All styles
│   └── js/app.js        # Frontend logic (vanilla JS)
├── tests/               # Jest test suites
│   ├── auth.test.js
│   ├── activities.test.js
│   └── public.test.js
├── docs/adr/            # Architecture Decision Records
├── Dockerfile           # Production container image
├── .env.example         # Template for environment variables
└── package.json
```

## Key Conventions

1. **No frontend framework** — vanilla HTML/CSS/JS in `public/`. No build step.
2. **Async route handlers** — all route handlers that touch the DB are `async`.
3. **PostgreSQL via `pg`** — use parameterized queries (`$1`, `$2`) to prevent SQL injection. Never interpolate user input into SQL strings.
4. **Auth** — JWT in `Authorization: Bearer <token>` header. Middleware in `middleware/auth.js` attaches `req.user` with `{ id, username }`.
5. **Error responses** — always `{ error: "message" }` JSON with appropriate HTTP status.
6. **Public vs authenticated routes** — `/api/public/*` requires no auth. Everything under `/api/activities` requires the auth middleware.
7. **Sharing** — activities get a `share_token` (32-char hex via `crypto.randomBytes(16)`). Public endpoints only return data for `is_public = TRUE` rows.
8. **Color scheme** — primary color is `#2b6cb0` (blue/indigo). This is NOT Strava; do not use Strava's orange branding.
9. **Testing pattern** — mock `pg` and `../db` at the top of each test file using Jest's `jest.mock()` with `mockPoolInstance` (must use `mock` prefix for Jest scoping).
10. **ADRs** — significant architectural decisions are recorded in `docs/adr/` using the format `NNN-title.md`.

## Before Making Changes

- Read the relevant source files before editing.
- Run `npm test` after changes and ensure all tests pass.
- If adding a new API endpoint, add corresponding tests.
- If adding a new dependency, justify it (prefer small, well-maintained packages).
- Do not add a frontend build step or framework without explicit instruction.
- Keep the MCP server read-only (public data only, no writes).
- Never commit `.env` — it contains secrets and is in `.gitignore`.

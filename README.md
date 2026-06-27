# Yadakino API (NestJS + Prisma + PostgreSQL)

Backend for the Yadakino automotive marketplace. This is **Phase 0** —
authentication, user accounts, and the vehicle garage. Later phases
(marketplace, mechanic booking, logistics, etc.) build on top of this.

## Stack

- NestJS 11
- Prisma 7 (PostgreSQL)
- Passport + JWT auth
- class-validator for request validation

## Prerequisites

- Node.js 20+
- A running PostgreSQL instance (local install, or Docker once you're ready
  for that — not required to get started)

## Setup

1. **Install PostgreSQL locally** (if you haven't already) and create a database:

   ```bash
   psql -U postgres -c "CREATE DATABASE yadakino;"
   ```

2. **Copy the env file and adjust if needed:**

   ```bash
   cp .env.example .env
   ```

   By default it expects Postgres on `localhost:5432` with user/password
   `postgres`/`postgres`. Edit `DATABASE_URL` in `.env` to match your setup.

3. **Install dependencies.** This also runs `prisma generate` automatically
   via the `postinstall` script:

   ```bash
   npm install
   ```

4. **Run the migration** to create the tables:

   ```bash
   npx prisma migrate dev
   ```

   Prisma will detect the existing `prisma/migrations/00000000000000_init`
   folder and either apply it (fresh DB) or tell you it's already applied.

5. **Start the dev server:**

   ```bash
   npm run start:dev
   ```

   API runs at `http://localhost:3001/api`.

## Verifying it works

```bash
curl http://localhost:3001/api
# {"status":"ok","service":"yadakino-api","timestamp":"..."}

curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"password123","fullName":"Your Name"}'
# returns { accessToken, user }

curl http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer <accessToken from above>"
```

## What's implemented (Phase 0)

- `POST /api/auth/register` — create account (defaults to CUSTOMER role)
- `POST /api/auth/login` — get a JWT
- `GET /api/auth/me` — resolve the current token to a user (sanity check route)
- `GET /api/users/me` / `PATCH /api/users/me` — view/update your own profile
- `GET /api/vehicles`, `POST /api/vehicles`, `GET/PATCH/DELETE /api/vehicles/:id`
  — the personal vehicle garage, scoped to the logged-in user

Roles exist in the schema (`CUSTOMER`, `MECHANIC`, `VENDOR`, `COURIER`,
`ADMIN`) and there's a `@Roles()` decorator + `RolesGuard` ready to use,
but nothing is role-gated yet — that comes with the Store/Mechanic panels
in later phases.

## Useful Prisma commands

```bash
npx prisma studio       # visual DB browser
npx prisma migrate dev  # create/apply a new migration after schema changes
npx prisma generate     # regenerate the client after schema changes
```

> **Note — Prisma 7 changes:**
> - The database URL moved out of `schema.prisma` into `prisma.config.ts` at the project root.
> - `prisma.config.ts` imports `dotenv/config` so it can read your `.env` file — Prisma 7 no longer loads `.env` automatically for CLI commands.
> - `migrate dev` no longer runs `prisma generate` automatically — the `postinstall` script in `package.json` handles generation after `npm install`, but after a manual `migrate dev` you should run `npx prisma generate` yourself if you changed the schema.

## Project structure

```
src/
  auth/           # register, login, JWT strategy, guards, role decorator
  users/          # profile (read/update self)
  vehicles/       # personal vehicle garage (CRUD, scoped to owner)
  prisma/         # PrismaService (global module)
  common/filters/ # global exception filter -> consistent error JSON
prisma/
  schema.prisma   # Phase 0 models: User, Address, Vehicle
  migrations/     # SQL migrations
```

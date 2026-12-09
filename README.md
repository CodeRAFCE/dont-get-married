# Make My Marriage

Make My Marriage (MMM) is a private wedding planning and guest experience application. This repository contains a single Next.js App Router application. The root URL currently shows a development scaffold status.

## Local development

Use Node.js 24 LTS. The exact CI version is in [.node-version](.node-version). On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

The build and smoke tests run without credentials. When working on database-backed features, copy [.env.example](.env.example) to `.env.local` and set `MONGODB_URI` and `MONGODB_DB` for your Atlas Free development database. The connection opens on first use with a minimum pool size of 0 and a maximum of 5. Set `MONGODB_MAX_POOL_SIZE` to a positive integer to adjust the maximum. The auth API also needs:

- `JWT_SECRET`: at least 32 random characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- `APP_BASE_URL`: the app's own URL, such as `http://127.0.0.1:3000`. Auth requests must come from this origin, and emailed links point to it.
- `RESEND_API_KEY`: from your Resend account. Without `EMAIL_FROM`, mail goes from Resend's test sender, which only delivers to the Resend account owner's address.
- `EMAIL_FROM`: a sender on a domain verified in Resend, such as `"Make My Marriage <no-reply@example.com>"`.
- Password registration requires email verification. Legacy accounts with only a verification timestamp must reset their password by email or sign in with verified Google before using organizer features.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: from a Google Cloud OAuth client of type "Web application". Add `APP_BASE_URL` as an authorized JavaScript origin and `<APP_BASE_URL>/api/auth/google/callback` as an authorized redirect URI. Open the app at exactly `APP_BASE_URL` (`localhost` and `127.0.0.1` are different origins).

Other integration variables are reserved for later features.

## Checks

To check your Atlas connection, start the development server with
`npm run dev -- --hostname 127.0.0.1` and open
[the database health endpoint](http://127.0.0.1:3000/api/health/database).
It uses `MONGODB_URI` and `MONGODB_DB` from the app's server configuration and
sends a MongoDB ping. It returns HTTP 200 on success or HTTP 503 if the ping
cannot complete. The endpoint is available in development.

```sh
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run format` applies Prettier. `npm test` runs two Vitest projects: `unit` (`tests/unit`) and `integration` (`tests/integration`). The integration project calls the auth route handlers against an in-memory MongoDB replica set from `mongodb-memory-server`, so it needs no credentials. Its first run downloads a MongoDB binary. Email sending is replaced by an in-test outbox. Run one project with `npx vitest run --project unit`. Playwright starts the production build on port 3100 and tests the browser scaffold. GitHub Actions runs all checks on pull requests and pushes to `main`.

## Project layout

- `src/app` holds pages, layouts and future API route handlers. The auth, organizer and guest groups document where their routes belong.
- `src/features` is for feature-specific UI, validation, services and data access. Add modules as their release needs them.
- `src/components/ui` holds shadcn/ui primitives. The theme in `src/app/globals.css` maps the Contemporary Rosé palette, semantic states and typography to Tailwind utilities. Fonts are served by the application.
- `src/lib/database/connect.ts` is the shared server-only Mongoose connection helper.
- `tests/unit` and `tests/e2e` hold the Vitest and Playwright smoke tests.

See [AGENTS.md](AGENTS.md) for the approved product, architecture, implementation and design references.

To add a shadcn/ui primitive when a feature needs it, run `npx shadcn@4.24.1 add <component>` and review the generated styles against the MMM theme.

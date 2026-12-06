# Make My Marriage

Make My Marriage (MMM) is a private wedding planning and guest experience application. This repository contains a single Next.js App Router application. The root URL currently shows a development scaffold status.

## Local development

Use Node.js 24 LTS. The exact CI version is in [.node-version](.node-version). On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

The build and smoke tests run without credentials. When working on database-backed features, copy [.env.example](.env.example) to `.env.local` and set `MONGODB_URI` and `MONGODB_DB` for your Atlas Free development database. The connection opens on first use with a minimum pool size of 0 and a maximum of 5. Set `MONGODB_MAX_POOL_SIZE` to a positive integer to adjust the maximum. Integration variables are reserved for later features.

## Checks

```sh
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run format` applies Prettier. Vitest tests the database helper with a mocked client. Playwright starts the production build on port 3100 and tests the browser scaffold. GitHub Actions runs all checks on pull requests and pushes to `main`.

## Project layout

- `src/app` holds pages, layouts and future API route handlers. The auth, organizer and guest groups document where their routes belong.
- `src/features` is for feature-specific UI, validation, services and data access. Add modules as their release needs them.
- `src/components/ui` holds shadcn/ui primitives. The theme in `src/app/globals.css` maps the Contemporary Rosé palette, semantic states and typography to Tailwind utilities. Fonts are served by the application.
- `src/lib/database/connect.ts` is the shared server-only Mongoose connection helper.
- `tests/unit` and `tests/e2e` hold the Vitest and Playwright smoke tests.

See [AGENTS.md](AGENTS.md) for the approved product, architecture, implementation and design references.

To add a shadcn/ui primitive when a feature needs it, run `npx shadcn@4.24.1 add <component>` and review the generated styles against the MMM theme.

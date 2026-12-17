# Make My Marriage engineering guide

These instructions apply to every coding agent in this repository. **Requirements** are mandatory. **Guidelines** are defaults: depart from one when it makes the code clearer, and say why in the hand-off.

Setup and check commands are in [README.md](README.md).

## Requirements

- **Security and scope.** Keep MongoDB and secrets on the server. Enforce authentication, authorization and wedding and resource scope at protected server entry points and services. Preserve the business invariants in the PRDs.
- **Contracts.** The [system architecture](docs/SYSTEM-ARCHITECTURE.md), [API contracts](docs/API-DESIGN.md), [database design](docs/DATABASE-DESIGN.md), [design guidelines](docs/DESIGN.md) and release PRDs in `docs/` are authoritative. Never invent an endpoint, response shape, error code or CSS class; if something you need doesn't exist, stop and ask. Raise open product decisions before building behaviour that depends on them. When a contract changes, update its doc in the same change.
- **Real data and real endpoints.** No mockup data in product code: user data comes from the server or the session. The UI calls only endpoints that exist on the branch. Playwright may intercept real endpoints to simulate failures, never to stand in for missing ones.
- **Cost.** Use MongoDB Atlas Free (M0) and AWS Free Tier where available. Get approval before adding paid services or provisioning cloud resources.
- **Verification.** Before a completed slice is committed, run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` and then `npm run test:e2e` (e2e serves the latest build). Keep security, authorization, integration and regression tests for the behaviour you change. Report pass or fail and paste only failures.
- **Git safety.** Keep `main` deployable. Get explicit approval before committing, pushing, merging, deleting branches or rewriting history.

## Guidelines

Keep it simple. Build only what is requested and in the approved design: no speculative props, variants, hidden UI, feature flags for unfinished work, or layers without a concrete need. Reuse before creating. Don't refactor unrelated code. Don't create files only to satisfy a convention, and don't trade maintainability for a lower file count.

### Workflow

1. **Size the task by its actual complexity and risk.** S: small and low risk. M: moderate, such as an endpoint or a screen. L: high risk or architectural, such as permission rules, invariants, concurrency, money or data migrations.
2. **Read only what the task needs:** the PRD requirement, the API and database sections, the design file and the nearby code. V0.2+ material isn't required reading until its release starts.
3. **Plan in proportion.** S: state the change. M: list the expected files and why each new one is needed. L: plan the contract, error cases and security rules in plan mode before building; don't write plans into the repository. If a task needs more than 15 new files, explain why, propose a simpler option where feasible and wait for approval. This is a review checkpoint, not a file limit.
4. **Build the backend first, or with the UI in the same slice.** Build screens only from approved designs in `design/`; without one, build the backend and ask.
5. **Test in proportion.** While working, run targeted checks (typecheck, lint, affected tests) instead of repeating unrelated slow suites. M adds an integration test per new endpoint (success, validation, auth, permission) and Playwright coverage for new user-visible states. L adds negative, race and security cases, and the owner tests negative cases by hand. For screens, check loading, empty, error and permission states at mobile and desktop widths.
6. **Hand off one reviewable slice** with the files changed, check results, and assumptions and open questions, naming the file each one lives in. Keep `docs/PROJECT-STATUS.md` current: what was built and tested, what is next, and open decisions.

### Code organization

- Keep `src/app` route files thin: metadata, session checks and initial data loading, then one feature entry component. Account pages go in `(auth)`, organizer pages in `(organizer)` and guest capability routes in `(guest)`. Prefer loading initial data on the server and calling APIs from the browser for mutations and refreshes, unless there is a reason not to.
- Put feature code in `src/features/<feature>/`, starting from a `<feature>-page.tsx` entry component. Add `constants.ts`, `copy.ts`, `types.ts`, `client/`, `hooks/` or subfolders only when they earn their place, and prefer a shallow structure.
- Split files by responsibility, cohesion, readability and genuine reuse. Closely related small components may share a file. About 200 lines is a prompt to reconsider, not a limit.
- Share code that is genuinely reusable. Search `src/components`, `src/lib` and other features first; when a second feature needs a component, move it to `src/components` in that change. Don't build a generic abstraction for code that is only superficially similar. Primitives live in `src/components/ui` and brand assets in `src/components/brand`.
- Style with Tailwind utilities and theme tokens. Use a CSS Module for keyframes, complex selectors, data-attribute variants or long rule sets; one module may serve several components. Keep shared animations and type styles in `globals.css` or a shared primitive. Never style another component's internals; pass `className`. Turn a repeated arbitrary value into a primitive variant. Combine classes with `cn()` from `@/lib/utils`.
- Keep lists of copy and sample data in typed `.ts` files and single strings in the JSX. Drive variations from data fields, never array positions. Use `constants.ts` for identifiers shared across files, and `ROUTES` for paths.
- Prefer explicit union props to boolean flags. Add `"use client"` only to the smallest component that needs it.
- Share browser fetch plumbing instead of copying it into each feature client, and reuse the server's response types.
- Verify refactors that should not change the UI with e2e and before-and-after screenshots.

### Git conventions

- Branch per change with a lowercase, hyphenated name and one of these prefixes: `feat/`, `fix/`, `refactor/`, `chore/`, `docs/`, `test/`, `style/`, `perf/`.
- Commit with Conventional Commits, `<type>(<scope>): <description>`, such as `feat(landing): implement responsive hero section`. Types: `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`, `perf`, `build`, `ci`, `revert`. Use a feature or module scope such as `auth`, `onboarding`, `api`, `db` or `config`. Write a lowercase, imperative subject under 72 characters with no final period. Keep each commit to one logical change and add a body when context helps.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

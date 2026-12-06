# Make My Marriage — Project Status

| Field | Value |
|---|---|
| Last updated | 7 December 2026 |
| Current release | [V0.1 Platform Foundation](PRD-V0.1-Foundation.md) |
| Active branch | `feat/landing-page` (pushed, not yet merged to `main`) |
| Overall state | Scaffold and public landing page are built. No backend feature (auth, wedding, events) is implemented yet. |

This file is the running record of what has shipped. Update it in the same branch as the work it describes (see [How to keep this file current](#how-to-keep-this-file-current)). Product scope lives in the [Master PRD](MASTER-PRD.md); this file tracks delivery against it.

**Status key:** ✅ Done · 🟡 In progress · ⬜ Not started

## Contents

[Release roadmap](#release-roadmap) · [Completed work](#completed-work) · [V0.1 feature progress](#v01-feature-progress) · [AI permissions and guardrails](#ai-permissions-and-guardrails) · [Quality gates](#quality-gates) · [Up next](#up-next) · [How to keep this file current](#how-to-keep-this-file-current)

## Release roadmap

| Release | Theme | Status |
|---|---|---|
| Groundwork | Scaffold, design system, landing page, engineering guidelines | ✅ Done on `feat/landing-page` (merge to `main` pending) |
| [V0.1](PRD-V0.1-Foundation.md) | Platform Foundation: AUTH, WED, ORG, DASH, EVT | 🟡 Not yet started on features |
| [V0.2](PRD-V0.2-Planning.md) | Planning & Finances | ⬜ |
| [V0.3](PRD-V0.3-Guests.md) | Guests & Invitations | ⬜ |
| [V0.4](PRD-V0.4-Experience.md) | Digital Wedding Experience | ⬜ |
| [V0.5](PRD-V0.5-Memories.md) | Wedding Memories | ⬜ |
| V1.0 | Stable MVP after integration, security and production-readiness checks | ⬜ |

## Completed work

### Project scaffold ✅

- Next.js 16 App Router application with React 19, TypeScript, Tailwind CSS 4 and shadcn/ui primitives (`button`, `card`).
- Contemporary Rosé theme and self-hosted fonts (Cormorant Garamond, Manrope) in `src/app/globals.css`.
- Server-only MongoDB connection helper with Zod-validated config (`src/lib/database/connect.ts`). It is unit-tested with a mocked client. No database is provisioned and no models exist yet.
- Route groups reserved with README files: `(auth)`, `(organizer)`, `(guest)`.
- Tooling: ESLint, Prettier, Vitest, Playwright, and a GitHub Actions workflow that runs every check on pull requests and pushes to `main`. Node version is pinned in `.node-version`.
- `.env.example` lists the variables reserved for later features (MongoDB, Google sign-in, Resend, S3).

### Landing page ✅

The public home page at `/`, built under `src/features/landing` following the [frontend code structure](../AGENTS.md#frontend-code-structure).

- **Sections:** hero, plan, invite, celebrate, journey, story, closing.
- **Navigation:** sticky header with a mobile menu, footer, smooth anchor scrolling with Lenis. Reduced-motion preferences are respected.
- **Product previews:** dashboard, planning, guest list, invitation, QR sharing, livestream and memories, drawn from typed sample data in `previews/sample-wedding.ts`.
- **Account buttons are placeholders.** Sign in and sign up open a dialog explaining that accounts are not available yet. They are not wired to authentication.
- **Responsive:** checked for horizontal overflow by the e2e suite.
- **Tests:** six Playwright specs in `tests/e2e/landing.spec.ts` (local fonts and overflow, mobile menu, full-card links, anchor scrolling, smooth scrolling and reduced motion), plus an unknown-route 404 check.

### Design and documentation ✅

- Product docs: [Master PRD](MASTER-PRD.md), PRDs for V0.1–V0.5, [system architecture](SYSTEM-ARCHITECTURE.md), [API design](API-DESIGN.md), [database design](DATABASE-DESIGN.md) and [design guidelines](DESIGN.md).
- UI mockups in `design/` for the landing page, login, signup, onboarding and dashboard, each at mobile, tablet and desktop sizes. These are reference only and are excluded from lint and format.
- Engineering rules in [AGENTS.md](../AGENTS.md) (git workflow, commit conventions, frontend structure), imported by [CLAUDE.md](../CLAUDE.md).

## V0.1 feature progress

Requirement IDs are defined in the [V0.1 PRD](PRD-V0.1-Foundation.md).

| Area | Scope | Status | Notes |
|---|---|---|---|
| AUTH | Register, sign in (email and Google), password recovery, post-login routing | ⬜ | Login, signup and recovery mockups exist in `design/`. Needs decisions D-01 and D-12. |
| WED | Create or join one wedding, guided onboarding, settings | ⬜ | Onboarding mockups exist in `design/`. |
| ORG | Organizer invitations and the admin and manager roles | ⬜ | Depends on AUTH and WED. |
| DASH | Wedding dashboard (countdown, events, next ceremony) | ⬜ | Dashboard mockups exist. The landing page only shows a static preview. |
| EVT | Create and manage ceremonies; stable event identities | ⬜ | Depends on WED. |
| LOG | Activity recording (UI ships in V0.2) | ⬜ | Must start with the first mutating feature. |

**Not started anywhere:** database models, API route handlers, sessions, email delivery and authorization middleware.

## AI permissions and guardrails

Not a product feature. This is the project policy for what an AI coding assistant may do here. It is enforced by [.claude/settings.json](../.claude/settings.json) and mirrors the rules in [AGENTS.md](../AGENTS.md).

**Status:** ✅ Added on 7 December 2026, not yet committed.

| Behavior | Rule | Reason |
|---|---|---|
| Read-only git (`status`, `diff`, `log`, `show`, `branch`) | Allowed | Safe inspection. |
| Validation scripts (`lint`, `typecheck`, `format`, `format:check`, `test`, `build`, `test:e2e`) | Allowed | Standard checks from the [README](../README.md). |
| Editing `src/`, `tests/`, `docs/` | Allowed | Normal feature work. |
| `git commit`, `push`, `merge`, `rebase`, `reset`, `cherry-pick`, `revert`, `tag`, `stash`, branch delete or rename | Ask first | AGENTS.md requires explicit approval for these. |
| Installing or removing dependencies, `shadcn add` | Ask first | Changes `package.json` and the lockfile. |
| `aws`, `stripe`, `vercel`, `mongosh`, AWS MCP server | Ask first | AGENTS.md requires approval before paid services or cloud provisioning. |
| Editing `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.github/`, `package.json`, `package-lock.json` | Ask first | Project rules, CI and dependencies. |
| Reading or writing `.env`, `.env.local`, other real env files and `*.pem` | Denied | Secrets stay out of the AI's context. `.env.example` remains readable. |
| Force push, `reset --hard`, `git clean`, `--no-verify`, `--no-gpg-sign` | Denied | Destroys work or skips safeguards. |
| Recursive force delete (`rm -rf`, `Remove-Item -Recurse`), `npm publish` | Denied | Irreversible or outward-facing. |
| Anything not listed | Prompts by default | Claude Code's default mode asks before acting. |

**Limits to know about:**

- Rules match command text. They are a strong guardrail, not a sandbox. A determined command written another way, such as reading `.env.local` through a shell redirect, may not match a deny rule. Keep real secrets out of the repository folder where possible.
- The file is shared through git so every contributor gets the same policy. For personal changes, use `.claude/settings.local.json`, which is git-ignored. Your user-level `~/.claude/settings.json` also applies and is combined with this file. A deny rule in either place wins.
- To loosen a rule, edit `.claude/settings.json` in a reviewed change. Do not rely on one-off approvals.

## Quality gates

CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) runs on every pull request and push to `main`:

`npm run lint` → `npm run typecheck` → `npm run format:check` → `npm test` → `npm run build` → `npm run test:e2e`

Current coverage: 2 Vitest suites (button variants, database helper) and 2 Playwright files (landing, scaffold). This file does not record pass or fail results; check the latest CI run for that.

## Up next

1. Review and approve the permission settings, then commit them with this file.
2. Merge `feat/landing-page` to `main` after checks pass.
3. Settle the V0.1 decisions that block AUTH: **D-01** (who can create a wedding) and **D-12** (invitation and session lifecycle). See the [decision register](MASTER-PRD.md#11-decision-register).
4. Provision MongoDB Atlas Free (M0) for development. Needs approval and a quota check per AGENTS.md.
5. Start V0.1 with AUTH on a `feat/auth-*` branch, including the first activity-log recording.

## How to keep this file current

- Update it in the same branch as the feature, before the pull request is opened.
- Change the status icon and the "Last updated" date. Add a short entry under **Completed work** only when a feature is finished, not while it is in progress.
- List what was actually built and any known gaps, such as placeholders. Do not list planned scope as done.
- Keep requirement IDs and decision IDs consistent with the PRDs.

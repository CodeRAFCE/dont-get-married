# Make My Marriage — Project Status

| Field | Value |
|---|---|
| Last updated | 8 December 2026 |
| Current release | [V0.1 Platform Foundation](PRD-V0.1-Foundation.md) |
| Active branch | `feat/authentication` (V0.1 AUTH; branched from `main`) |
| Overall state | Scaffold and public landing page are merged to `main`. AUTH is in progress and uncommitted on `feat/authentication`. Sign-up, login and logout work end to end against MongoDB Atlas, with a placeholder `/onboarding` page. Email verification is switched off, and password recovery has not been tried with real email yet. No other V0.1 feature is implemented yet. |

This file is the running record of what has shipped. Update it in the same branch as the work it describes (see [How to keep this file current](#how-to-keep-this-file-current)). Product scope lives in the [Master PRD](MASTER-PRD.md); this file tracks delivery against it.

**Status key:** ✅ Done · 🟡 In progress · ⬜ Not started

## Contents

[Release roadmap](#release-roadmap) · [Completed work](#completed-work) · [V0.1 feature progress](#v01-feature-progress) · [AI permissions and guardrails](#ai-permissions-and-guardrails) · [Quality gates](#quality-gates) · [Up next](#up-next) · [How to keep this file current](#how-to-keep-this-file-current)

## Release roadmap

| Release | Theme | Status |
|---|---|---|
| Groundwork | Scaffold, design system, landing page, engineering guidelines | ✅ Done and merged to `main` (PR #1) |
| [V0.1](PRD-V0.1-Foundation.md) | Platform Foundation: AUTH, WED, ORG, DASH, EVT | 🟡 In progress: AUTH started on `feat/authentication` |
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
- **Account buttons are placeholders on `main`.** Sign in and sign up open a dialog explaining that accounts are not available yet. On `feat/authentication` the dialog is removed and the buttons link to `/register` and `/login`.
- **Responsive:** checked for horizontal overflow by the e2e suite.
- **Tests:** six Playwright specs in `tests/e2e/landing.spec.ts` (local fonts and overflow, mobile menu, full-card links, anchor scrolling, smooth scrolling and reduced motion), plus an unknown-route 404 check.

### Design and documentation ✅

- Product docs: [Master PRD](MASTER-PRD.md), PRDs for V0.1–V0.5, [system architecture](SYSTEM-ARCHITECTURE.md), [API design](API-DESIGN.md), [database design](DATABASE-DESIGN.md) and [design guidelines](DESIGN.md).
- UI mockups in `design/` for the landing page, login, signup, forgot password, reset password, onboarding and dashboard, each at mobile, tablet and desktop sizes. These are reference only and are excluded from lint and format.
- Engineering rules in [AGENTS.md](../AGENTS.md) (git workflow, commit conventions, frontend structure), imported by [CLAUDE.md](../CLAUDE.md).

## V0.1 feature progress

Requirement IDs are defined in the [V0.1 PRD](PRD-V0.1-Foundation.md).

| Area | Scope | Status | Notes |
|---|---|---|---|
| AUTH | Register, sign in (email and Google), password recovery, post-login routing | 🟡 | 8 Dec: `/verify-email` (built from the new mockups), its backend, and Google sign-in in a popup are built and tested automatically, awaiting a manual run with real email and Google. See [AUTH additions, 8 December](#auth-additions-8-december-2026). Screens and backend are connected (see [AUTH screens](#auth-screens), [AUTH backend](#auth-backend) and [AUTH end-to-end flow](#auth-end-to-end-flow)). Sign-up, login, logout and route protection were checked manually in the browser. Email verification is off, password recovery waits for Resend, and Google sign-in is not built. Decisions in [AUTH decisions](#auth-decisions-agreed-7-december-2026). D-01 and D-12 are still open. |
| WED | Create or join one wedding, guided onboarding, settings | ⬜ | Onboarding mockups exist in `design/`. |
| ORG | Organizer invitations and the admin and manager roles | ⬜ | Depends on AUTH and WED. |
| DASH | Wedding dashboard (countdown, events, next ceremony) | ⬜ | Dashboard mockups exist. The landing page only shows a static preview. |
| EVT | Create and manage ceremonies; stable event identities | ⬜ | Depends on WED. |
| LOG | Activity recording (UI ships in V0.2) | ⬜ | Must start with the first mutating feature. |

**Not started anywhere:** wedding, membership and event models, authorization for wedding-scoped resources, and Google sign-in.

### AUTH screens

✅ Finished on `feat/authentication` and connected to the backend, not yet committed.

- **Routes:** `/login`, `/register`, `/forgot-password` and `/reset-password` in the `(auth)` route group, built in `src/features/auth` from the `design/` mockups at desktop, tablet and mobile sizes.
- **States:** every state in the mockups is wired: field errors, busy buttons, wrong credentials, unverified email with resend, account conflict, rate limits, server and network errors, Google cancelled or failed, the "Check your inbox" views with a masked email, the 60-second resend cooldown, and expired, used and updated reset links.
- **Desktop layout (above 1024px):** the page is exactly one viewport tall (`100dvh`) and never scrolls. The brand panel fills the left side and stays fixed; only the form side can scroll, and only when the window is too short for the form. Windows up to 920px tall get tighter padding and gaps. Tablet (card) and phone layouts scroll normally.
- **Fit:** login fits with no scrolling at 1440×900, 1366×768 and 1280×720. Register fits at 1440×900; at 1366×768 and below, the form side scrolls by about 22px (the guest note). Hiding that note on short desktop windows is proposed but not decided.
- **Sizing:** account inputs use a new medium `Input` size (`md`, 48px), and the account screen buttons use the `lg` size (48px) to match. The register subtitle is shortened to "Create your account to plan your wedding, together."
- **Validation:** Zod schemas in `src/features/auth/validation.ts`, written so the backend can reuse them. The password rule is 8 to 64 characters with a letter and a number, shown as a live checklist.
- **Integration seam:** the screens call `src/features/auth/client/auth-client.ts` only. It targets the [API design](API-DESIGN.md) endpoints and maps HTTP statuses to error codes.
- **Security:** the reset token is removed from the address bar once read, the reset page sends no referrer and is not indexed, and only same-site `nextPath` values are followed after login.
- **Shared UI:** shadcn `input` (with `default`, `md` and `lg` sizes) and `label` primitives, adapted to the theme tokens. `radix-ui` is added as a dependency.
- **Known gaps:** `/verify-email` is paused until its design exists. `/terms`, `/privacy` and `/dashboard` return 404 until those pages ship. The reset screen calls `POST /api/auth/reset-password/check`, which still needs adding to the API design.
- **Open for the backend:** whether register answers 409 (the mockup's conflict banner) or a generic 202 (API design), and whether resending the verification email gets a cooldown.

### AUTH backend

✅ Built on `feat/authentication` and called by the screens, not yet committed.

- **Endpoints** (`src/app/api/auth`, documented in [API design §2](API-DESIGN.md#2-authentication-and-account-lifecycle)):
  - `register`, `verify-email`, `resend-verification`, `login`, `me`, `logout`, `forgot-password`, `reset-password/check` and `reset-password`.
  - Route files stay thin. The logic lives in `src/features/auth/services`, and shared pieces in `src/lib/auth`, `src/lib/http`, `src/lib/email` and `src/lib/rate-limit`.
- **Data:** Mongoose models for `users`, `authLogins` and `authTokens` per the [database design](DATABASE-DESIGN.md), plus a new `rateLimits` collection (§3.23).
- **Sessions:** a signed JWT in an HttpOnly `mmm_session` cookie. It lasts 30 days and is renewed while in use.
  - Every request rechecks the login record and the user's `authVersion`.
  - Logout revokes this device's login and deletes the cookie.
  - A password reset signs out every device.
- **Email links:** sent through Resend (`src/lib/email/send-email.ts`). Only token hashes are stored.
  - Verification links last 24 hours and reset links 1 hour.
  - Each link is single-use, and a newer link replaces older ones.
  - A reset link is used up on submit, never on open.
- **Security:**
  - Passwords are hashed with Argon2id.
  - Unknown emails and wrong passwords get the same 401.
  - Requests are checked for the app's origin and a JSON content type.
  - Rate limits are stored in MongoDB.
  - Responses send `no-store`.
  - `Referrer-Policy: no-referrer` is set on `/verify-email` and `/reset-password`.
- **Validation:** reuses `src/features/auth/validation.ts`, so the server and the screens apply the same rules and error messages.
- **New dependencies:** `jose`, `@node-rs/argon2`, `resend`, and `mongodb-memory-server` (dev).
- **Tests:**
  - `tests/unit/auth-server.test.ts` covers the JWT, password, token, origin guard, request parsing and schemas.
  - Three integration files in `tests/integration` (34 tests) run the route handlers against an in-memory MongoDB replica set, with email captured in an outbox.
- **Known gaps:**
  - **Resend not set up yet.** Atlas is connected and working. No email has been sent through Resend, because `RESEND_API_KEY` is not configured yet.
  - **Resend's test sender:** it only delivers to the Resend account owner's address.
  - **No Google sign-in.**
  - **No `/verify-email` page** (its design is pending).
  - **Client IP trust:** rate limits trust the first `x-forwarded-for` hop. Revisit when AWS hosting is chosen.
  - **CSRF tokens deferred:** protection relies on the origin check and `SameSite=Lax`.
  - **Ahead of the UI:** the e2e spec "shows the server error before the API exists" now passes only because the e2e server has no database configured. It should be revisited when the screens are connected.

**Started, uncommitted on `feat/authentication`:** a development-only `GET /api/health/database` route (`src/app/api/health/database/route.ts`) that pings MongoDB and returns 200, 503, or 404 outside development, documented in the README. It is a connection check, not a product feature.

### AUTH end-to-end flow

🟡 Working on `feat/authentication`, not yet committed. Checked manually in Chrome on 7 December 2026 against a MongoDB Atlas cluster.

- **Flow:** sign up → "Your account is ready" → login (email filled in, "Account created" note) → `/onboarding` → sign out → login ("You've signed out").
- **Email verification is off.** `EMAIL_VERIFICATION` defaults to off: new accounts are created already verified, no email is sent, and login skips the verification check. Set `EMAIL_VERIFICATION=required` to turn it back on; the integration tests do this.
- **Placeholder onboarding:** `/onboarding` (`src/features/onboarding`) shows the signed-in name and email, a logo link home and a sign-out button. The real WED onboarding replaces it.
- **Route protection:**
  - Organizer pages call `requirePageSession(path)` (`src/features/auth/services/require-page-session.ts`). Signed-out visitors go to `/login?notice=login-required&next=<path>` and come back to that page after logging in.
  - `/login` and `/register` send signed-in users to `/onboarding`, or to a safe `next` path. Unsafe values such as `//other-site` are ignored.
- **Sign-out:**
  - It waits for the server to revoke the login, then does a full page load to `/login`, so no signed-in page stays cached in the browser.
  - If the request fails, it shows an error and keeps the user on the page.
  - It ends this device's login only; other devices stay signed in.
- **Landing page:**
  - When signed in, the header and mobile menu show "Go to workspace" instead of "Log in" and "Start planning".
  - The other home page buttons still say "Log in" and "Start planning", but they land on `/onboarding` because the auth pages redirect signed-in users.
  - The home page now checks the session on each request, so it is no longer static.
- **Rate limits in the UI:** after too many failed logins, the button shows a countdown from the server's `Retry-After` header and stays disabled until it ends.
- **Local MongoDB note:** on this Windows machine, Node's DNS could not resolve the `mongodb+srv://` address (`querySrv ECONNREFUSED`), although Compass could. Using Atlas's standard `mongodb://host1,host2,host3/...` connection string fixed it. This only affects this machine, not production.
- **Known gaps:**
  - **Google buttons** go to `/api/auth/google/start`, which returns 404. This is left as is until Google sign-in is built.
  - **Forgot and reset password** were not tested end to end, pending Resend setup.
  - **No automated tests yet** for the onboarding page, route protection or the sign-out redirect. These were checked manually only.

### AUTH additions, 8 December 2026

🟡 Built on `feat/authentication`, not yet committed or tried by hand.

- **`/verify-email`** follows `design/VerifyEmail*.dc.html`. With a link, it confirms the email from script after the page opens. Results: verified, already verified, expired (sends a fresh link without typing), invalid, and server error. Without a link, it waits for the account this browser just signed up with, offering "I've verified my email", resend with a 60 s cooldown, and "Sign up again". Sign-up and an unverified login now go to this page. The "invitation waiting" version waits for ORG.
- **Backend:** the `mmm_verify_pending` cookie, `GET /api/auth/verification-status`, resend by `{token}` or `{}`, `alreadyVerified` and `maskedEmail` results. Details in [API design §2.1](API-DESIGN.md#21-implemented-behavior-v01-december-2026).
- **Google sign-in:** direct OAuth with PKCE, nonce and an encrypted state cookie, no new dependencies. It opens in a popup and falls back to a full-page redirect when popups are blocked. Either button creates a verified account for a new Google identity. Sign-in works both ways: Google links to an existing password account with the same email (an unverified account loses its password and logins first), and a Google-only account can add a password through forgot-password. An email linked to a different Google account is refused (`account-exists`).
- **Tests:** integration (verify flow, verification status, Google callback with Google mocked) and e2e (every verify-email state, the redirects from sign-up and login).
- **To try it:** set `EMAIL_VERIFICATION=required` and `EMAIL_FROM`, and make `APP_BASE_URL` the exact origin you browse and register in Google Cloud.

### AUTH decisions agreed 7 December 2026

These settle parts of D-12 and the password policy for the AUTH work. They are not yet reflected in the PRDs or the decision register.

- **Order of work:** build the UI first (login, sign up, forgot password, reset password) from the `design/` mockups. The backend follows right after.
- **No mocks in the app.** The UI calls one auth client that targets the [API design](API-DESIGN.md) endpoints. Server-response states are verified in e2e by Playwright request interception only.
- **Password rule:** 8 to 64 characters with at least one letter and one number, shown as a live checklist.
- **Sessions:** should last a long time so users are not logged out often (input to D-12 session lifetime).
- **Reset links:** single-use, consumed on password submit, not on link open, because email scanners open links (agreed in the approved AUTH UI plan). The reset screen checks the link without using it up.
- **Terms and Privacy links:** stay clickable as designed. The pages themselves are added after the auth phase.
- **`/verify-email`:** paused until its design is ready.
- **Landing page:** "Start planning" and "Log in" link to the real `/register` and `/login`. When signed in, the nav bar shows "Go to workspace", and the other buttons lead to the workspace.
- **Email verification:** switched off until the verification flow and email are set up; accounts can log in right after sign-up.
- **Test order:** finish sign-up, login and logout first. Password recovery and email follow once Resend is configured.
- **Google sign-in:** the button may lead to a 404 for now; no change until the feature is built.

## AI permissions and guardrails

Not a product feature. This is the project policy for what an AI coding assistant may do here. It is enforced by [.claude/settings.json](../.claude/settings.json) and mirrors the rules in [AGENTS.md](../AGENTS.md).

**Status:** ✅ Added on 7 December 2026 and committed to `main`.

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

Current coverage: 6 Vitest unit suites (button variants, database helper, auth validation, auth formatting, auth client, auth server), 3 Vitest integration suites for the auth API (in-memory MongoDB), and 3 Playwright files (landing, scaffold, auth). The health-check route has no tests yet. This file does not record pass or fail results; check the latest CI run for that.

## Up next

1. Commit the AUTH work on `feat/authentication` once the sign-up, login and logout flow is approved.
2. Add `RESEND_API_KEY`, then test forgot password and reset password end to end.
3. Build the `/verify-email` page once its design is ready, then turn on `EMAIL_VERIFICATION=required`.
4. Settle the remaining decisions: **D-01** (who can create a wedding), and the open parts of **D-12** (organizer invite expiry). See the [decision register](MASTER-PRD.md#11-decision-register).
5. Plan Google sign-in, then start WED (create or join a wedding, onboarding), including the first activity-log recording.

## How to keep this file current

- Update it in the same branch as the feature, before the pull request is opened.
- Change the status icon and the "Last updated" date. Add a short entry under **Completed work** only when a feature is finished, not while it is in progress.
- List what was actually built and any known gaps, such as placeholders. Do not list planned scope as done.
- Keep requirement IDs and decision IDs consistent with the PRDs.

# Make My Marriage — Project Status

| Field | Value |
|---|---|
| Last updated | 17 December 2026 |
| Current release | [V0.1 Platform Foundation](PRD-V0.1-Foundation.md) |
| Latest merged feature | V0.1 AUTH ([PR #2](https://github.com/CodeRAFCE/dont-get-married/pull/2)) |
| Overall state | Scaffold, landing page and AUTH are merged to `main`. On `feat/wedding-onboarding` (not yet merged), the wedding API, the onboarding wizard and the dashboard work end to end against MongoDB: an organizer can sign up, verify, create a wedding and land on a dashboard showing it. The join page, the invitation preview and accept APIs, and the leave and remove APIs are built and manually tested. Sending invitations is on (commit `4023deb`, manually tested on 17 December 2026). Cover photos are hidden until a media API exists. No event API exists yet. |

This file is the running record of what has shipped. Update it in the same branch as the work it describes (see [How to keep this file current](#how-to-keep-this-file-current)). Product scope lives in the [Master PRD](MASTER-PRD.md); this file tracks delivery against it.

**Status key:** ✅ Done · 🟡 In progress · ⬜ Not started

## Contents

[Release roadmap](#release-roadmap) · [Completed work](#completed-work) · [V0.1 feature progress](#v01-feature-progress) · [AI permissions and guardrails](#ai-permissions-and-guardrails) · [Quality gates](#quality-gates) · [Up next](#up-next) · [How to keep this file current](#how-to-keep-this-file-current)

## Release roadmap

| Release | Theme | Status |
|---|---|---|
| Groundwork | Scaffold, design system, landing page, engineering guidelines | ✅ Done and merged to `main` (PR #1) |
| [V0.1](PRD-V0.1-Foundation.md) | Platform Foundation: AUTH, WED, ORG, DASH, EVT | 🟡 In progress: AUTH merged in PR #2. On `feat/wedding-onboarding`, wedding creation and onboarding work end to end and the dashboard reads the real wedding, and organizer invitations and joining are built. Covers and EVT are next. |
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
- Route groups reserved: `(auth)`, `(organizer)`, `(guest)`. Their placeholder READMEs were removed on 11 December 2026; AGENTS.md says what goes in each.
- Tooling: ESLint, Prettier, Vitest, Playwright, and a GitHub Actions workflow that runs every check on pull requests and pushes to `main`. Node version is pinned in `.node-version`.
- `.env.example` lists the variables reserved for later features (MongoDB, Google sign-in, Resend, S3).

### Landing page ✅

The public home page at `/`, built under `src/features/landing` following the [frontend code structure](../AGENTS.md#frontend-code-structure).

- **Sections:** hero, plan, invite, celebrate, journey, story, closing.
- **Navigation:** sticky header with a mobile menu, footer, smooth anchor scrolling with Lenis. Reduced-motion preferences are respected.
- **Product previews:** dashboard, planning, guest list, invitation, QR sharing, livestream and memories, drawn from typed sample data in `previews/sample-wedding.ts`.
- **Account buttons** link to `/register` and `/login`. The "accounts are not available yet" dialog from the first landing release was removed with AUTH (PR #2).
- **Responsive:** checked for horizontal overflow by the e2e suite.
- **Tests:** six Playwright specs in `tests/e2e/landing.spec.ts` (local fonts and overflow, mobile menu, full-card links, anchor scrolling, smooth scrolling and reduced motion), plus an unknown-route 404 check.

### Design and documentation ✅

- Product docs: [Master PRD](MASTER-PRD.md), PRDs for V0.1–V0.5, [system architecture](SYSTEM-ARCHITECTURE.md), [API design](API-DESIGN.md), [database design](DATABASE-DESIGN.md) and [design guidelines](DESIGN.md).
- UI mockups in `design/` for the landing page, login, signup, forgot password, reset password, verify email, onboarding and dashboard (including the new-wedding dashboard), plus Account Settings, Events, Event Details, Event Form and the Join wedding variants (invite, resume, settings and switch). Most exist at mobile, tablet and desktop sizes. These are reference only and are excluded from lint and format.
- Engineering rules in [AGENTS.md](../AGENTS.md) (git workflow, commit conventions, frontend structure), imported by [CLAUDE.md](../CLAUDE.md).

## V0.1 feature progress

Requirement IDs are defined in the [V0.1 PRD](PRD-V0.1-Foundation.md).

| Area | Scope | Status | Notes |
|---|---|---|---|
| AUTH | Registration, email and Google sign-in, recovery and post-login routing | ✅ | On 9 December 2026, the project owner confirmed that email/password login and Google sign-up work on `feat/wedding-onboarding` with mailbox verification required. The 8 December manual run also covered email verification, password reset, logout, route protection and Google sign-in linking to an existing account. The initial AUTH implementation merged in [PR #2](https://github.com/CodeRAFCE/dont-get-married/pull/2). |
| WED | Create or join one wedding, guided onboarding, settings | 🟡 | On `feat/wedding-onboarding`: `POST`/`PATCH /api/wedding`, wedding and membership models with the one-wedding limit, and the onboarding wizard connected to them, including resume after a refresh. Manually tested on 9 December 2026, including negative cases. Joining a wedding (`/join-wedding`) is built, and leaving and removing a wedding are built as APIs (see ORG). Not built: the settings page, leave and remove screens, and cover photos. See [WED onboarding](#wed-onboarding). |
| ORG | Organizer invitations and the admin and manager roles | 🟡 | On `feat/wedding-onboarding`: sending (`POST /api/organizer-invitations`), the account's list, and preview and accept (`POST /api/organizer-invitations/preview` and `/accept`), with integration tests, plus the `/join-wedding` page. Leave and remove (`POST /api/wedding/leave`, `GET /api/wedding/removal-impact`, `POST /api/wedding/archive`) are built as APIs only, with no screens (commit `e65d0db`); on 11 December 2026 they passed a manual run over HTTP and in Chrome with two real accounts. Sending is on: the `ORGANIZER_INVITATIONS_AVAILABLE` switch is gone and the wizard always shows its invite forms (commit `4023deb`). An e2e test covers invite, accept and the dashboard with real endpoints, and a manual run in Chrome passed on 17 December 2026 (see [Organizer invitations manual test](#organizer-invitations-manual-test-17-december-2026)). Revoke, role changes and the organizer list are not built. |
| DASH | Wedding dashboard (countdown, events, next ceremony) | 🟡 | Workspace shell and new-wedding dashboard built. `loadDashboard()` reads the caller's real wedding and membership, so the header, date, location and countdown are live. Events and the next ceremony wait for EVT. See [DASH workspace shell](#dash-workspace-shell-and-dashboard). |
| EVT | Create and manage ceremonies; stable event identities | ⬜ | Depends on WED. The dashboard has an empty placeholder panel and the sidebar links to `/events`, which does not exist yet. |
| LOG | Activity recording (UI ships in V0.2) | ⬜ | Must start with the first mutating feature. |

**Upcoming foundation work:** merging `feat/wedding-onboarding`, then media, event models and authorization for the remaining wedding-scoped resources. See [Up next](#up-next).

### WED onboarding

🟡 Built on `feat/wedding-onboarding` and connected to the wedding API, not merged. Screens in commit `aba7b7a`, API in `3767fd9`, resume and held invitations in `6ea7057`, and the fixes from the 9 December manual test in `ec51674`, `100b7fc` and `a708baf`.

- **Route:** `/onboarding`, built in `src/features/onboarding` from the `design/Onboarding*.dc.html` mockups. The page renders a four-step wizard: wedding details, cover photo, invite your partner, invite family. Only step one is required. Skipped steps are marked and finished steps can be revisited. A "setup complete" screen closes the flow.
- **Join hint:** step one shows the "Join a wedding" hint first. When the verified email has a pending invitation, it shows that invitation instead.
- **Cover photo:** hidden behind `COVER_UPLOADS_AVAILABLE = false` in `src/features/wedding/constants.ts`. Step 2 explains that covers are temporarily unavailable and offers only Back and Skip. The upload flow (checks, upload, replace, remove, failure states) is still in the code for when the media API exists; the wedding API rejects `coverAssetId` with 422 until then.
- **Invitations:** the partner invite handles duplicates and failed emails. Family invites can be queued, sent together, and retried individually when some fail. Both forms always show (slice 3).
- **Wedding API:** `POST /api/wedding` creates the wedding, its admin membership and an activity record in one transaction; a unique membership index keeps each account to one wedding, even under concurrent requests (a second create answers 409). `PATCH /api/wedding` saves edits, and clearing the location or description sticks. A title left blank, or never edited in the wizard, is derived from the couple's names.
- **Step 1 validation:** both names (up to 80 characters), title and location (up to 120), description (up to 280), and a date from today up to five years ahead in the wedding's time zone. The form checks the same limits as the API, caps the inputs, shows any API field error on its field, and moves focus to the first invalid field.
- **Resume:** an admin with a wedding who opens `/onboarding?step=2` to `?step=4` continues with their details filled in. Plain `/onboarding` and `?step=1` send anyone with a wedding to the dashboard.
- **Layout:** the wizard is checked at a 390px phone width, with the primary action above Back.
- **Integration seam:** the screens call `src/features/onboarding/client/onboarding-client.ts` only. Its wedding and invitation routes exist; `POST /api/media/uploads` and its `/complete` step do not.
- **Shared code:** `src/lib/dates.ts` and `src/lib/initials.ts`, and a `useSignOut` hook that replaces the old sign-out button.
- **Tests:** a Playwright spec (`tests/e2e/onboarding.spec.ts`) that simulates server replies with `page.route`; unit tests for validation and formatting (`tests/unit/onboarding-format.test.ts`) and resume (`tests/unit/onboarding-resume.test.ts`); and integration tests for the wedding and invitation APIs against an in-memory MongoDB (`tests/integration/wedding.test.ts`, `organizer-invitations.test.ts`). The cover upload e2e test is skipped while covers are hidden.
- **Join a wedding:** `/join-wedding` is built (commit `e77201e`), with the preview and accept APIs (`771c96f`).
- **Not built:** Account Settings (`/account`, which the profile menu and the join page link to), Wedding Settings, and screens for leaving or removing a wedding.

### WED onboarding manual test, 9 December 2026

Manual Chrome run against MongoDB Atlas and live Resend email, from sign-up to the dashboard, covering the forms' negative cases as well as the happy path.

- **Found and fixed:**
  - A truncated verification or reset link showed "Something went wrong on our side. Your link still works" instead of "This link can't be used" (`ec51674`).
  - Step 1 did not check name, title or location length, so an over-long value reached the API and came back as a generic server error; API field errors were never shown on their fields; two long names produced an automatic title over the 120-character limit that the API rejected; focus stayed put on errors; and the preview card overflowed with long names (`100b7fc`).
  - Step 2 offered a cover upload whose API does not exist, failing with a misleading "connection dropped" error. Hidden behind a flag (`a708baf`).
- **Passed:**
  - **Login:** empty and invalid fields, unknown account and wrong password (same generic message), unverified account sent to the verify screen, off-site `next` values ignored.
  - **Register:** empty fields, whitespace-only name, invalid email, weak and over-long passwords, 101-character name, duplicate email regardless of case and spaces, show-password toggle, focus on the first invalid field.
  - **Verify email:** "I've verified" before verifying, resend cooldown, used and unknown links, opening a link twice ("Already verified").
  - **Forgot and reset password:** neutral confirmation for unknown emails, empty, weak and mismatched passwords, successful reset, the old session signed out, reused link rejected, old password refused and new password accepted.
  - **Onboarding:** empty and whitespace-only names, past and too-distant dates, field limits, skipping ahead blocked, invalid cover file type and size, editing after creation, resume after a refresh, a second wedding refused with 409.
  - **Guards:** signed-out visitors redirected from `/dashboard` and `/onboarding`, `POST /api/wedding` answers 401 when signed out, signed-in visitors redirected from `/login` and `/register`, logout and the Back button.
- **Open:**
  - A title the API derives from long names is saved without the 120-character limit (a 133-character title was stored). Decided on 11 December 2026: cut it to 120. Derived titles are now cut to 120 characters (commit `4023deb`); titles already saved are left as they are.
  - Two simultaneous creates from the wizard were not tried by hand; the integration tests cover the one-wedding limit under concurrent requests.

### Organizer invitations manual test, 17 December 2026

Chrome run of slice 3 against the production build on the e2e server (in-memory MongoDB, three seeded verified accounts, email off so every send reports `failed`).

- **Passed:**
  - **Long names:** two 80-character names give a suggested title of exactly 120 characters, and the wedding saves.
  - **Step 3, partner:** empty, invalid and own email each show their field error. A valid address saves the invitation and shows "We couldn't email the invitation" with a retry; inviting again resends (200), as API-DESIGN §3.1 specifies for a failed email.
  - **Step 4, family:** invalid and own email are refused, a case-different duplicate is refused in the queue, and two queued invitations are sent together and marked "Couldn't send" with "Retry failed (2)".
  - **Step 1 hint:** always shows "Join a wedding"; the invitee sees the pending-invitation card with "View invitation".
  - **Accept:** the invitee opens the invitation, accepts, sees "Welcome to the family" and reaches the dashboard as an admin. `/onboarding` then sends them to the dashboard; accepting again answers 200 unchanged and preview reports `alreadyJoined`.
  - **Wrong account:** another account gets 404 `INVITATION_NOT_FOUND` from preview and accept for the invitation id, its list is empty, and `/join-wedding?invite=…` shows only the generic waiting view.
  - **Already in another wedding:** the join page shows the invitation with "You already belong to a wedding" and the current wedding, with no accept button; a forced accept answers 409 `ALREADY_WEDDING_MEMBER` and the current membership is kept.
- **Not covered:** the masked-email screen for an email-link `token` and `INVITATION_PENDING` after a successful send (both need real email), and expired or withdrawn invitations (need a database edit). Integration tests cover all of these.
- **Fixed:** a long name with no spaces ran past the edge of the setup-complete card, the pending-invitation card on step 1 and the join page's cards. The couple's names now wrap (`overflow-wrap: anywhere`, as the dashboard preview already does), and `tests/e2e/invite-accept.spec.ts` uses an 80-character partner name and checks that each of these screens contains it.
- **Not a bug:** after a failed email, the setup-complete screen says "Partner not invited yet". Every send fails here because email is off and the accounts use `example.com`; with real addresses a failure is rare, and the step itself already offered a retry.

### DASH workspace shell and dashboard

🟡 Screens built on `feat/wedding-onboarding` (commit `5aa82a6`), not merged and with no data behind them.

- **Shell:** `src/features/workspace` provides the sidebar, topbar, profile menu with sign-out, a quick-actions menu, and a no-access page for a membership removed while the session is still valid. The sidebar shows Dashboard and Events, and hides admin-only entries from managers. Organizers and Wedding Settings are not added yet. A `dropdown-menu` primitive was added to `src/components/ui`, along with shared form components and workspace design tokens (commit `c128076`).
- **Dashboard:** `/dashboard` (`src/features/dashboard`) shows the wedding header, the countdown, a setup card and an upcoming-events panel, with loading and error states. The countdown logic is in `countdown.ts`.
- **Data source:** `loadDashboard()` in `src/features/dashboard/services/load-dashboard.ts` reads the caller's wedding and membership. Accounts without a wedding are sent to `/onboarding`.
- **Not built:** the events list and next-ceremony data (EVT), and the `/events`, `/account` and `/join-wedding` pages that the navigation and menus link to.
- **Tests:** two e2e specs (signed-out redirect, and no-wedding redirect to onboarding) and unit tests for the countdown. The populated dashboard has no automated coverage yet; it was checked by hand on 9 December 2026.

### AUTH screens

✅ AUTH screens and backend integration merged in PR #2.

- **Routes:** `/login`, `/register`, `/forgot-password` and `/reset-password` in the `(auth)` route group, built in `src/features/auth` from the `design/` mockups at desktop, tablet and mobile sizes.
- **States:** every state in the mockups is wired: field errors, busy buttons, wrong credentials, unverified email with resend, account conflict, rate limits, server and network errors, Google cancelled or failed, the "Check your inbox" views with a masked email, the 60-second resend cooldown, and expired, used and updated reset links.
- **Desktop layout (above 1024px):** the page is exactly one viewport tall (`100dvh`) and never scrolls. The brand panel fills the left side and stays fixed; only the form side can scroll, and only when the window is too short for the form. Windows up to 920px tall get tighter padding and gaps. Tablet (card) and phone layouts scroll normally.
- **Fit:** login fits with no scrolling at 1440×900, 1366×768 and 1280×720. Register fits at 1440×900; at 1366×768 and below, the form side scrolls by about 22px (the guest note). Hiding that note on short desktop windows is proposed but not decided.
- **Sizing:** account inputs use a new medium `Input` size (`md`, 48px), and the account screen buttons use the `lg` size (48px) to match. The register subtitle is shortened to "Create your account to plan your wedding, together."
- **Validation:** Zod schemas in `src/features/auth/validation.ts`, written so the backend can reuse them. The password rule is 8 to 64 characters with a letter and a number, shown as a live checklist.
- **Integration seam:** the screens call `src/features/auth/client/auth-client.ts` only. It targets the [API design](API-DESIGN.md) endpoints and maps HTTP statuses to error codes.
- **Security:** the reset token is removed from the address bar once read, the reset page sends no referrer and is not indexed, and only same-site `nextPath` values are followed after login.
- **Shared UI:** shadcn `input` (with `default`, `md` and `lg` sizes) and `label` primitives, adapted to the theme tokens. `radix-ui` is added as a dependency.
- **Remaining screens:** Terms, Privacy and the wedding dashboard follow in later work.
- **Open for the backend:** whether register answers 409 (the mockup's conflict banner) or a generic 202 (API design), and whether resending the verification email gets a cooldown.

### AUTH backend

✅ AUTH backend merged in PR #2.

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
- **Backend notes from 7 December** (Google sign-in and verification UI shipped in the 8 December additions):
  - **Resend not set up yet.** Atlas is connected and working. No email has been sent through Resend, because `RESEND_API_KEY` is not configured yet.
  - **Resend's test sender:** it only delivers to the Resend account owner's address.
  - **Client IP trust:** rate limits trust the first `x-forwarded-for` hop. Revisit when AWS hosting is chosen.
  - **CSRF tokens deferred:** protection relies on the origin check and `SameSite=Lax`.
  - **Ahead of the UI:** the e2e spec "shows the server error before the API exists" now passes only because the e2e server has no database configured. It should be revisited when the screens are connected.

**Merged in PR #2:** a development-only `GET /api/health/database` route (`src/app/api/health/database/route.ts`) that pings MongoDB and returns 200, 503, or 404 outside development, documented in the README. It is a connection check, not a product feature.

### AUTH end-to-end flow

Manual Chrome check on 7 December 2026 against MongoDB Atlas. The following records the flow as it existed on that date.

- **Flow:** sign up → "Your account is ready" → login (email filled in, "Account created" note) → `/onboarding` → sign out → login ("You've signed out").
- During the 7 December check, password registration marked new accounts verified without sending email. The 9 December branch requires mailbox proof for organizer access.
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
  - **Google buttons** go to `/api/auth/google/start`, which returned 404 on 7 December. Resolved: Google sign-in was built on 8 December (see below), and popup failures and cancels are reported in the opening tab.
  - **Forgot and reset password** were not tested end to end, pending Resend setup.
  - **No automated tests yet** for the onboarding page, route protection or the sign-out redirect. These were checked manually only.

### AUTH additions, 8 December 2026

✅ Merged in PR #2. The repository records automated coverage for these additions.

- **`/verify-email`** follows `design/VerifyEmail*.dc.html`. With a link, it confirms the email from script after the page opens. Results: verified, already verified, expired (sends a fresh link without typing), invalid, and server error. Without a link, it waits for the account this browser just signed up with, offering "I've verified my email", resend with a 60 s cooldown, and "Sign up again". Sign-up and an unverified login now go to this page. The "invitation waiting" version waits for ORG.
- **Backend:** the `mmm_verify_pending` cookie, `GET /api/auth/verification-status`, resend by `{token}` or `{}`, `alreadyVerified` and `maskedEmail` results. Details in [API design §2.1](API-DESIGN.md#21-implemented-behavior-v01-december-2026).
- **Google sign-in:** direct OAuth with PKCE, nonce and an encrypted state cookie, no new dependencies. It opens in a popup and falls back to a full-page redirect when popups are blocked. Either button creates a verified account for a new Google identity. Sign-in works both ways: Google links to an existing password account with the same email (an unverified account loses its password and logins first), and a Google-only account can add a password through forgot-password. An email linked to a different Google account is refused (`account-exists`).
- **Tests:** integration (verify flow, verification status, Google callback with Google mocked) and e2e (every verify-email state, the redirects from sign-up and login).
- For the current local setup, including the email sender and Google callback origin, see the [README](../README.md).

### AUTH decisions agreed 7 December 2026

These historical notes describe the order of work on 7 December. The 8 December additions above and the Master PRD decision register record the subsequent decisions.

- **Order of work:** build the UI first (login, sign up, forgot password, reset password) from the `design/` mockups. The backend follows right after.
- **No mocks in the app.** The UI calls one auth client that targets the [API design](API-DESIGN.md) endpoints. Server-response states are verified in e2e by Playwright request interception only.
- **Password rule:** 8 to 64 characters with at least one letter and one number, shown as a live checklist.
- **Sessions:** 30 days with sliding renewal.
- **Reset links:** single-use, consumed on password submit, not on link open, because email scanners open links (agreed in the approved AUTH UI plan). The reset screen checks the link without using it up.
- **Terms and Privacy links:** stay clickable as designed. The pages themselves are added after the auth phase.
- **`/verify-email`:** paused until its design is ready.
- **Landing page:** "Start planning" and "Log in" link to the real `/register` and `/login`. When signed in, the nav bar shows "Go to workspace", and the other buttons lead to the workspace.
- **Email verification:** switched off until the verification flow and email are set up; accounts can log in right after sign-up.
- **Test order:** finish sign-up, login and logout first. Password recovery and email follow once Resend is configured.
- **Google sign-in:** the button may lead to a 404 for now; no change until the feature is built.

## AI permissions and guardrails

Not a product feature. What an AI coding assistant may run is enforced by [.claude/settings.json](../.claude/settings.json); the approvals it must ask for (git, paid services, cloud resources) are the Requirements in [AGENTS.md](../AGENTS.md). Added on 7 December 2026; on 11 December 2026 the pinned `npx shadcn@4.24.1 add` became allowed without a prompt.

## Quality gates

CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) runs on every pull request and push to `main`:

`npm run lint` → `npm run typecheck` → `npm run format:check` → `npm test` → `npm run build` → `npm run test:e2e`

Current automated coverage includes AUTH unit tests, integration tests for registration, verification, recovery, sessions and Google callbacks, and Playwright screen coverage. On `feat/wedding-onboarding`, it also includes integration tests for the wedding and organizer invitation APIs, and onboarding and dashboard e2e specs and unit tests. The e2e specs simulate API replies. There are no tests for event behavior yet. On 11 December 2026, typecheck, lint, format, the unit and integration tests (237), the build and the e2e suite (48 passed, 5 skipped behind the cover and invitation flags) passed locally. See the latest CI run for execution results.

## Up next

Plans are written in Claude's plan mode when work starts, not in this repository. This list is the order of work.

| # | Work | Status | Notes |
|---|---|---|---|
| 1 | Merge `feat/wedding-onboarding` into `main` | 🟡 Next | Through a GitHub pull request. `main` has two commits this branch lacks (`d3dab75`, `a8896e0`); `AGENTS.md` may conflict. Run every check on the merged result. Commits `4023deb` and later are not pushed yet. |
| 2 | Media uploads and cover photos | ⬜ | Storage decision first; approval needed before any cloud resource. |
| 3 | EVT: event models, API and `/events` screens | ⬜ | Then the dashboard's event count and next ceremony. |
| 4 | Account Settings, Wedding Settings and Organizers pages | ⬜ | Designs exist for Account Settings only; the others need designs. |
| 5 | Run the V0.1 acceptance criteria (AC-10-xx) | ⬜ | At the end of V0.1, once Events exist. |

When a second feature reuses an onboarding component, move it to `src/components` in that change. Candidates: `OnboardingHeader`, `FormNote`, `RoleChip` / `RoleBadge`, the heading block, `BusyButton` / `SubmitButton`.

### Open decisions

- **Branches after the merge:** work so far is committed on the current branch without creating new ones. Decide whether items 2 to 4 start on new branches.
- **UI calls made without a design** on the join page: an "invalid link" screen for a bad token; "Log in with the invited email" signs out first, because `/login` sends signed-in users straight back; no auto-redirect after joining, the success screen links to the dashboard.
- **Links to pages not built yet:** `/account` (Account Settings), from the profile menu, "Manage current membership" and the join page's `?entry=settings` back link.

### Not yet tested by hand

These need real email or a database edit, so the integration tests cover them for now. Run them on the dev server with a real Resend key, using Resend's test addresses (`delivered@resend.dev`) or plus-aliases of the owner's own inbox, never addresses that might belong to someone else:

- An email-link `token` opened by another account shows only a masked email.
- Inviting an address again after a successful send answers 409 `INVITATION_PENDING`.
- Expired and withdrawn invitations are explained and can't be accepted (change the invitation's `expiresAt` or `status` in the database; revoking isn't built).

## How to keep this file current

- Update it in the same branch as the feature, before the pull request is opened.
- Change the status icon and the "Last updated" date. Add a short entry under **Completed work** only when a feature is finished, not while it is in progress.
- List what was actually built and any known gaps, such as placeholders. Do not list planned scope as done.
- Keep requirement IDs and decision IDs consistent with the PRDs.

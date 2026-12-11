# Handoff: Join a wedding

| Field | Value |
|---|---|
| Last updated | 10 December 2026 |
| Branch | `feat/wedding-onboarding`, not pushed |
| State | Join a wedding UI committed. Preview and accept APIs (slice 1 in [PLAN.md](PLAN.md)) built and reviewed, not committed. Waiting for manual testing before any push. |

This file covers work in progress that [PROJECT-STATUS.md](PROJECT-STATUS.md) does not record yet. Delete it, or move what still matters into PROJECT-STATUS, when this branch merges.

## ⚠️ Local flag

`ORGANIZER_INVITATIONS_AVAILABLE` in `src/features/wedding/constants.ts` may be set to `true` in the working tree **for local manual testing only**. It is `false` in every commit. Never stage that change. Leave and remove are not built, so enabling it in a commit would let people receive invitations they cannot act on while they belong to another wedding. Re-run the checks after reverting, because the onboarding e2e tests skip different cases depending on this flag.

## What changed

The first version of `/join-wedding` was written by another model. Its review found about 30 issues: broken sign-out, placeholder data in the UI, unstyled buttons, and back, retry and stuck-loading bugs. The feature was rewritten against the `design/JoinWedding*.dc.html` mockups.

- **Route:** `src/app/(organizer)/join-wedding/page.tsx`. It requires a session (the return path keeps `?token=`), reads the current membership on the server and sets `robots: noindex`.
- **Feature:** `src/features/join-wedding/`.
  - `join-wedding-page.tsx` composes the header and the flow.
  - `components/join-wedding-flow.tsx` is the only client entry. It switches between views: checking, waiting, list, invite, success and unavailable.
  - `join-wedding-state.ts` is a pure reducer, with unit tests.
  - `hooks/use-join-wedding.ts` loads the list, previews an email token, opens `?invite=<id>`, checks again and accepts.
  - `client/join-wedding-client.ts` is the only code that calls the API.
- **Shared tweaks:** `OnboardingHeader` takes an optional `label`. `useSignOut(next?)` can return to a page after login, which is used by "Log in with the invited email".
- **Rules:** `AGENTS.md` has a new **Definition of done** section for all agents.
- **Tests:** `tests/unit/join-wedding.test.ts` (13 tests) and `tests/e2e/join-wedding.spec.ts` (8 tests, with list, preview and accept simulated through `page.route`).

**Checks on 10 December 2026, with the flag `false`:** typecheck, lint and format pass; unit tests 184 passed; build passes; e2e 47 passed and 5 skipped (the existing cover and invitation flag cases).

## Assumptions and open decisions

1. **Wedding date, place and "sent" time (settled).** The list and preview now return `createdAt`, `wedding.weddingDate` and `wedding.location` when set, in one shared shape (`src/features/wedding/services/invitation-dto.ts`).
2. **Preview and accept contract (built).** See API-DESIGN §3.1. Accept takes `confirm: true` (the client was changed from `accept: true`). The unused `ALREADY_JOINED` error code was dropped from the client: "already joined" arrives as a preview `eligibility`.
3. **Small UI calls:**
   - An "invalid link" screen for a bad token. The design has no state for it.
   - "Log in with the invited email" signs out first, because `/login` sends signed-in users straight back.
   - No auto-redirect after joining; the success screen links to the dashboard.
4. **Links to pages that are not built yet:** `/account` (Account settings), linked from "Manage current membership" and the back link for `?entry=settings`.

## Manual testing (in progress)

The user tests forms, flows and negative cases. With the flag on and two verified accounts:

- A creates a wedding and invites B.
- B sees the invitation card on onboarding, the list and the invitation screen.
- B opens the email link and the `?invite=<id>` link, sees the date and place, and accepts.
- Negative cases: a link opened by another account (masked email only), B already in another wedding (accept refused), an expired or withdrawn invitation, and opening the link again after joining.
- A sees the member version of the page.

To test expiry or withdrawal by hand, change the invitation's `expiresAt` or `status` in the database.

## Next steps

1. Manually test slice 1 and fix what it finds.
2. Commit slice 1 with approval, revert the flag in the working tree and re-run the checks.
3. Continue with the roadmap in [PLAN.md](PLAN.md): leave and remove, then turning invitations on.

## Resuming

- The slice being built, its contract and the roadmap are in [PLAN.md](PLAN.md).
- Read `AGENTS.md`, this file and the designs `design/JoinWedding*.dc.html` (including the Invite, Resume, Settings and Switch variants) before changing the flow.
- The user wants small slices of about 20–30 files, explicit approval before every commit or push, and decisions on minor details made without asking.
- A backup of the original, pre-rewrite files is in the previous session's scratchpad and may be gone; nothing depends on it.

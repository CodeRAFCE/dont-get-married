# Handoff: Join a wedding UI

| Field | Value |
|---|---|
| Last updated | 10 December 2026 |
| Branch | `feat/wedding-onboarding`, not pushed |
| State | Join a wedding UI built, passing all checks and committed. Waiting for manual testing before any push. |

This file covers work in progress that [PROJECT-STATUS.md](PROJECT-STATUS.md) does not record yet. Delete it, or move what still matters into PROJECT-STATUS, when this branch merges.

## ⚠️ Local flag

`ORGANIZER_INVITATIONS_AVAILABLE` in `src/features/wedding/constants.ts` may be set to `true` in the working tree **for local manual testing only**. It is `false` in every commit. Never stage that change. Preview and accept are not built, so enabling it in a commit would let admins send invitations that nobody can accept. Re-run the checks after reverting, because the onboarding e2e tests skip different cases depending on this flag.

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

1. **Wedding date, place and "sent" time on invitations (needs a decision).** The design shows them, but `GET /account/organizer-invitations` deliberately returns only `id`, `role`, `expiresAt`, `wedding.coupleLabel` and `invitedBy.fullName`. The UI shows each one only when the API sends it. Recommendation: add `wedding.weddingDate`, `wedding.location` and `createdAt` to the list and preview responses.
2. **Preview and accept contract (assumed).** The proposed request, response and error codes are at the top of `join-wedding-client.ts`: `eligibility` is `canAccept`, `alreadyJoined` or `mustDepart`, and the errors are `INVITATION_EXPIRED`, `INVITATION_REVOKED`, `INVITATION_EMAIL_MISMATCH` (with `details.invitedEmailHint`), `INVITATION_NOT_FOUND` and `ALREADY_WEDDING_MEMBER`. Build the API to match, or update the client.
3. **Small UI calls:**
   - An "invalid link" screen for a bad token. The design has no state for it.
   - "Log in with the invited email" signs out first, because `/login` sends signed-in users straight back.
   - No auto-redirect after joining; the success screen links to the dashboard.
4. **Links to pages that are not built yet:** `/account` (Account settings), linked from "Manage current membership" and the back link for `?entry=settings`.

## Manual testing (in progress)

The user tests forms, flows and negative cases. With the flag on and two verified accounts:

- A creates a wedding and invites B.
- B sees the invitation card on onboarding, the list and the invitation screen.
- B's accept fails with the inline alert, because the API is missing.
- An email link (`?token=`) shows the "couldn't open" toast.
- A sees the member version of the page.

Success, expired, withdrawn, wrong-email and invalid-link screens are only reachable through `npx playwright test join-wedding --ui` until preview and accept exist.

## Next steps

1. Finish manual testing and fix what it finds.
2. Revert the flag in the working tree, re-run the checks, and push only with approval.
3. **Shared refactor slice:** promote `OnboardingHeader`, `FormNote` and `RoleChip` to `src/components`, now that two features use them.
4. **Backend (ORG):** preview, accept, leave and remove, matching the assumed contract or updating it. Then enable the flag, run the 4 flag-gated onboarding e2e tests and update API-DESIGN §3.1 and PROJECT-STATUS.

## Resuming

- Read `AGENTS.md`, this file and the designs `design/JoinWedding*.dc.html` (including the Invite, Resume, Settings and Switch variants) before changing the flow.
- The user wants small slices of about 20–30 files, explicit approval before every commit or push, and decisions on minor details made without asking.
- A backup of the original, pre-rewrite files is in the previous session's scratchpad and may be gone; nothing depends on it.

# Development plan

| Field | Value |
|---|---|
| Last updated | 17 December 2026 |
| Branch | `feat/wedding-onboarding`, pushed |
| Current slice | 3: turn on organizer invitations, built and manually tested, waiting for commit |

This is the working file for work in progress: the roadmap, the current slice, open decisions and local setup. [PROJECT-STATUS.md](PROJECT-STATUS.md) records what is finished. The workflow, task sizes and Definition of done are in [AGENTS.md](../AGENTS.md).

**Who builds what:** Nemotron builds S tasks and M tasks that follow an existing pattern, from a focused plan here. Claude builds L tasks and new screens, and reviews Nemotron's work. Nothing is committed or pushed without the project owner's approval.

When a slice is committed, mark it in the roadmap and replace **Current slice** with the next one. Finished slice plans live in git history.

## Roadmap

| # | Slice | Status | Notes |
|---|---|---|---|
| 0 | Join a wedding UI (`/join-wedding`) | ✅ Committed (`e77201e`) | Manual testing partly done, below; it finishes with slice 3. |
| 1 | ORG: preview and accept invitation APIs | ✅ Committed (`771c96f`) | Manual testing partly done, below; it finishes with slice 3. |
| 2 | ORG: leave wedding and remove (archive) wedding APIs | ✅ Committed (`e65d0db`) | `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`. Backend only: no departure screen designs yet. Manual testing passed on 11 December. |
| 3 | Turn on organizer invitations | 🟡 M, built, not committed | Remove `ORGANIZER_INVITATIONS_AVAILABLE`, run the 4 skipped onboarding e2e tests, add a real end-to-end invite → accept test, and cut derived titles to 120 characters. Plan below. |
| 4 | ~~Shared refactor~~ | Folded | Under AGENTS.md, a component moves to `src/components` in the slice that next reuses it. Candidates: `OnboardingHeader`, `FormNote`, `RoleChip` / `RoleBadge`, the heading block, `BusyButton` / `SubmitButton`. |
| 5 | Media uploads and cover photos | ⬜ | Storage decision first. Approval needed before any cloud resource. |
| 6 | EVT: event models, API and `/events` screens | ⬜ | Then the dashboard's event count and next ceremony. |
| 7 | Account Settings, Wedding Settings and Organizers pages | ⬜ | Designs exist for Account Settings only. Ask for the others. |
| 8 | Merge `feat/wedding-onboarding` into `main` | ⬜ | After slice 3, through a GitHub pull request. `main` has two commits this branch lacks (`d3dab75`, `a8896e0`); AGENTS.md may conflict. Slices 5–7 then start on new branches. |
| 9 | Run the V0.1 acceptance criteria (AC-10-xx) | ⬜ | At the end of V0.1: they include Events, which isn't built yet. |

Each slice gets a plan sized by its tier when it becomes current.

## Join a wedding: where things are

- **Route:** `src/app/(organizer)/join-wedding/page.tsx` requires a session (the return path keeps `?token=`), reads the current membership on the server and sets `robots: noindex`.
- **Feature:** `src/features/join-wedding/`. `components/join-wedding-flow.tsx` is the only client entry and switches between the checking, waiting, list, invite, success and unavailable views. `join-wedding-state.ts` is a pure, unit-tested reducer. `hooks/use-join-wedding.ts` drives loading, preview and accept. `client/join-wedding-client.ts` is the only code that calls the API.
- **APIs:** preview and accept share `src/features/wedding/services/resolve-invitation.ts`. The list and preview return one DTO from `invitation-dto.ts`. The contract is API-DESIGN §3.1.
- **Designs:** `design/JoinWedding*.dc.html`, including the Invite, Resume, Settings and Switch variants.

## Open decisions and assumptions

1. **Small UI calls made without a design:**
   - An "invalid link" screen for a bad token.
   - "Log in with the invited email" signs out first, because `/login` sends signed-in users straight back.
   - No auto-redirect after joining; the success screen links to the dashboard.
2. **Links to pages not built yet:** `/account` (Account Settings), from "Manage current membership" and the back link for `?entry=settings`.

## Manual testing (slices 0 and 1, partly done)

Done on 11 December 2026 in Chrome with two real accounts: an admin invited a manager from onboarding step 4, the manager accepted through the email link, and after leaving, the used link showed "This invitation link doesn't work" and could not rejoin them. The rest runs with slice 3's manual testing.

The owner tests forms, flows and negative cases, with the flag on and two verified accounts:

- A creates a wedding and invites B.
- B sees the invitation card on onboarding, the list and the invitation screen.
- B opens the email link and the `?invite=<id>` link, sees the date and place, and accepts.
- Negative cases: a link opened by another account (masked email only), B already in another wedding (accept refused), an expired or withdrawn invitation, and opening the link again after joining.
- A sees the member version of the page.

To test expiry or withdrawal by hand, change the invitation's `expiresAt` or `status` in the database. Fixes found here go in follow-up commits.

## Current slice: turn on organizer invitations

**Tier M** (turns on a user-visible feature whose APIs and screens already exist; no new endpoint, model or error code). Built by Claude. Sources: PRD-V0.1 FR-ORG-001 to 003, FR-WED-002; API-DESIGN §3.1; the `design/Onboarding*` and `design/JoinWedding*` mockups the screens were built from.

**Status: approved and built on 12 December 2026; manually tested on 17 December 2026 (results, and the long-name wrapping fix, in [PROJECT-STATUS.md](PROJECT-STATUS.md#organizer-invitations-manual-test-17-december-2026)); not yet committed.** Slice 2 (leave and remove, `e65d0db`) is committed, pushed and manually tested; its plan is in git history.

### Why now

Sending invitations was switched off only because people could not yet leave or remove a wedding, so an invitee already in another wedding would have been stuck. Leave and remove now exist, so nothing blocks it. Without this slice, merging to `main` would ship onboarding with no way to invite a partner or family.

### What changes

1. **Remove the `ORGANIZER_INVITATIONS_AVAILABLE` flag.** Once invitations are on, the flag and its "off" branches are dead code (AGENTS.md: no flags for finished work), so they go instead of being set to `true`:
   - `POST /api/organizer-invitations` no longer answers 503 `INVITATIONS_UNAVAILABLE`.
   - Onboarding steps 3 (partner) and 4 (family) always show their invite forms; the "temporarily unavailable" text goes.
   - Step 1's join hint always shows "Join a wedding", and the pending-invitation card always shows "View invitation".
   - The preview and accept routes drop their "not gated by the flag" comments.
2. **Cut a derived wedding title to 120 characters** (decided 11 December). `defaultWeddingTitle()` in `src/features/wedding/title.ts` builds "A & B’s Wedding"; with two 80-character names that is 173 characters. It now cuts the result to `TITLE_MAX_LENGTH` (120) and trims a trailing space. The same function feeds the wizard's suggestion, create, update and resume, so the form and the API agree. No ellipsis: the title stays editable. Titles already stored longer (one 133-character title in the dev database) are left as they are.
3. **A real end-to-end invite → accept test.** The existing onboarding e2e tests simulate the wedding and invitation APIs with `page.route`, so no test yet proves the real pieces work together. The new one uses only real endpoints.

### Contract and errors

No new endpoint, field or error code. The only contract change is removing the 503 `INVITATIONS_UNAVAILABLE` answer from `POST /api/organizer-invitations`; API-DESIGN §3.1's Invite and Preview/accept bullets lose their gating sentences, and the Create bullet notes the 120-character cut. Every other rule (admin only, 50 a day per admin, seven-day expiry, duplicate and self-invite errors, the preview and accept error order) is unchanged and already covered by integration tests.

### Security rules

Unchanged, and worth restating because this slice exposes them to real users:

- Only an admin can send, scope comes from the session's membership, and the request is same-origin JSON.
- Tokens are random, only their hashes are stored, and they expire after seven days.
- Preview and accept check the invited email and never reveal another wedding (404 for unknown, masked email hint for a mismatch).
- An accepted invitation never readmits a former member, and an archived wedding's invitations answer 404.

### Files

| File | Change | Why |
|---|---|---|
| `src/features/wedding/constants.ts` | edit | delete the flag |
| `src/app/api/organizer-invitations/route.ts` | edit | drop the 503 gate |
| `src/app/api/organizer-invitations/preview/route.ts`, `accept/route.ts` | edit | drop the gating comments |
| `src/features/onboarding/steps/partner-step.tsx`, `family-step.tsx`, `join-hint.tsx` | edit | drop the "off" branches |
| `src/features/wedding/title.ts` | edit | cut to 120 |
| `tests/integration/organizer-invitations.test.ts` | edit | delete the two "holds invitations" 503 tests and the flag mock |
| `tests/integration/organizer-invitation-preview.test.ts`, `-accept.test.ts`, `wedding-leave.test.ts`, `wedding-archive.test.ts` | edit | delete the flag mocks |
| `tests/unit/onboarding-resume.test.ts` | edit | the 120-character cut |
| `tests/e2e/onboarding.spec.ts` | edit | unskip the four invitation tests; the "unavailable" test keeps only the cover check; the pending-invitation test expects "View invitation" linking to `/join-wedding?invite=…` |
| `tests/e2e/support/server.mjs` | edit | an in-memory **replica set** (wedding create, invite and accept use transactions, which a standalone server refuses); seed the two accounts below; start with `RESEND_API_KEY` empty so no e2e run can send real email even when `.env.local` has a key |
| `tests/e2e/support/e2e-invite-accounts.json` | new | an admin and an invitee, separate from the existing e2e account so other specs are unaffected |
| `tests/e2e/invite-accept.spec.ts` | new | below |
| `docs/API-DESIGN.md`, `docs/PLAN.md`, `docs/PROJECT-STATUS.md` | edit | contract and status |

That's 2 new files.

### Tests

- **Integration:** the existing invitation, preview, accept, leave and archive suites run without the flag mock, minus the two 503 tests.
- **Unit:** two 80-character names give a 120-character title with no trailing space; short names are unchanged.
- **E2E, existing:** the four invitation tests now run (partner invite with duplicates and failed emails; family queue, retry and finish; ask before finishing; send and finish). The pending-invitation card links to the join page.
- **E2E, new (`invite-accept.spec.ts`), real endpoints only:** the admin signs in, creates a wedding in the wizard and invites the invitee as their partner. Email is off in e2e, so the step shows its failed-email state while the invitation is saved anyway. The invitee signs in, sees the invitation card on onboarding, opens it, accepts on the join page and reaches a dashboard showing the wedding and their admin role. Then opening `/onboarding` sends them to the dashboard.
- Checked at 390px and desktop: the invite forms in steps 3 and 4 (already covered by the existing layout test once unskipped).

### Manual testing (after the build, in Chrome on localhost:3000)

Forms and negative cases, with two real accounts. These also finish the slice 0 and 1 manual testing:

1. Steps 3 and 4: empty, invalid and own email; an existing organizer; a pending duplicate; send several family invitations at once.
2. Open an invitation link while signed in to the wrong account → only a masked email is shown, nothing joins.
3. Accept while already in another wedding → refused, and the current membership is kept.
4. Expired and withdrawn invitations → explained, can't be accepted. This needs the invitation's `expiresAt` or `status` changed in the database by hand, because revoking isn't built.
5. Long partner names → the suggested title stops at 120 characters and saves.

### Decision for the owner

**Remove the flag (recommended) or set it to `true`?** Removing it deletes the 503 path and the "unavailable" UI and leaves nothing to forget later. Keeping it at `true` would keep a switch that can turn invitations off again, at the cost of dead code and tests for both states. Nothing in the PRD asks for a switch.

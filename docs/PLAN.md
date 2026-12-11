# Development plan

| Field | Value |
|---|---|
| Last updated | 11 December 2026 |
| Branch | `feat/wedding-onboarding`, pushed |
| Current slice | 2: leave wedding and remove (archive) wedding APIs, not yet planned |

This is the working file for work in progress: the roadmap, the current slice, open decisions and local setup. [PROJECT-STATUS.md](PROJECT-STATUS.md) records what is finished. The workflow, task sizes and Definition of done are in [AGENTS.md](../AGENTS.md).

**Who builds what:** Nemotron builds S tasks and M tasks that follow an existing pattern, from a focused plan here. Claude builds L tasks and new screens, and reviews Nemotron's work. Nothing is committed or pushed without the project owner's approval.

When a slice is committed, mark it in the roadmap and replace **Current slice** with the next one. Finished slice plans live in git history.

## Roadmap

| # | Slice | Status | Notes |
|---|---|---|---|
| 0 | Join a wedding UI (`/join-wedding`) | ✅ Committed (`e77201e`) | Manual testing in progress, below. |
| 1 | ORG: preview and accept invitation APIs | ✅ Committed (`771c96f`) | Manual testing in progress, below. |
| 2 | ORG: leave wedding and remove (archive) wedding APIs | ⬜ L | `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`. Backend only: no departure screen designs yet. |
| 3 | Turn on organizer invitations | ⬜ | Set `ORGANIZER_INVITATIONS_AVAILABLE = true`, run the 4 flag-gated onboarding e2e tests and add a real end-to-end invite → accept test. |
| 4 | ~~Shared refactor~~ | Folded | Under AGENTS.md, a component moves to `src/components` in the slice that next reuses it. Candidates: `OnboardingHeader`, `FormNote`, `RoleChip` / `RoleBadge`, the heading block, `BusyButton` / `SubmitButton`. |
| 5 | Media uploads and cover photos | ⬜ | Storage decision first. Approval needed before any cloud resource. |
| 6 | EVT: event models, API and `/events` screens | ⬜ | Then the dashboard's event count and next ceremony. |
| 7 | Account Settings, Wedding Settings and Organizers pages | ⬜ | Designs exist for Account Settings only. Ask for the others. |
| 8 | Merge `feat/wedding-onboarding` and run the V0.1 acceptance criteria (AC-10-xx) | ⬜ | |

Each slice gets a plan sized by its tier when it becomes current.

## ⚠️ Local flag

`ORGANIZER_INVITATIONS_AVAILABLE` in `src/features/wedding/constants.ts` may be `true` in the working tree **for local manual testing only**. It is `false` in every commit: never stage that change. Leave and remove are not built, so enabling it in a commit would let people receive invitations they cannot act on while they belong to another wedding. Run the checks with the flag `false`, because the onboarding e2e tests skip different cases depending on it.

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

## Manual testing (slices 0 and 1, in progress)

The owner tests forms, flows and negative cases, with the flag on and two verified accounts:

- A creates a wedding and invites B.
- B sees the invitation card on onboarding, the list and the invitation screen.
- B opens the email link and the `?invite=<id>` link, sees the date and place, and accepts.
- Negative cases: a link opened by another account (masked email only), B already in another wedding (accept refused), an expired or withdrawn invitation, and opening the link again after joining.
- A sees the member version of the page.

To test expiry or withdrawal by hand, change the invitation's `expiresAt` or `status` in the database. Fixes found here go in follow-up commits.

## Current slice: leave and remove APIs

Not planned yet. It is L tier (membership invariants and concurrency), so Claude writes the full plan here before building: contract, error cases and security rules from PRD-V0.1, API-DESIGN and DATABASE-DESIGN §3.4–3.6.

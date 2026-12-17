# Development plan

| Field | Value |
|---|---|
| Last updated | 17 December 2026 |
| Branch | `feat/wedding-onboarding`; slice 3 (`4023deb`) is committed but not pushed |
| Current slice | 8: merge `feat/wedding-onboarding` into `main` |

This is the working file for work in progress: the roadmap, the current slice, open decisions and local setup. [PROJECT-STATUS.md](PROJECT-STATUS.md) records what is finished. The workflow, task sizes and Definition of done are in [AGENTS.md](../AGENTS.md).

**Who builds what:** Nemotron builds S tasks and M tasks that follow an existing pattern, from a focused plan here. Claude builds L tasks and new screens, and reviews Nemotron's work. Nothing is committed or pushed without the project owner's approval.

When a slice is committed, mark it in the roadmap and replace **Current slice** with the next one. Finished slice plans live in git history.

## Roadmap

| # | Slice | Status | Notes |
|---|---|---|---|
| 0 | Join a wedding UI (`/join-wedding`) | ✅ Committed (`e77201e`) | Manual testing finished with slice 3 on 17 December. |
| 1 | ORG: preview and accept invitation APIs | ✅ Committed (`771c96f`) | Manual testing finished with slice 3 on 17 December. |
| 2 | ORG: leave wedding and remove (archive) wedding APIs | ✅ Committed (`e65d0db`) | `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`. Backend only: no departure screen designs yet. Manual testing passed on 11 December. |
| 3 | Turn on organizer invitations | ✅ Committed (`4023deb`) | Flag removed, derived titles cut to 120 characters, long names wrap in their cards, and a real-endpoint invite → accept e2e test. Manual testing passed on 17 December; see [PROJECT-STATUS.md](PROJECT-STATUS.md#organizer-invitations-manual-test-17-december-2026). |
| 4 | ~~Shared refactor~~ | Folded | Under AGENTS.md, a component moves to `src/components` in the slice that next reuses it. Candidates: `OnboardingHeader`, `FormNote`, `RoleChip` / `RoleBadge`, the heading block, `BusyButton` / `SubmitButton`. |
| 5 | Media uploads and cover photos | ⬜ | Storage decision first. Approval needed before any cloud resource. |
| 6 | EVT: event models, API and `/events` screens | ⬜ | Then the dashboard's event count and next ceremony. |
| 7 | Account Settings, Wedding Settings and Organizers pages | ⬜ | Designs exist for Account Settings only. Ask for the others. |
| 8 | Merge `feat/wedding-onboarding` into `main` | 🟡 Current | After slice 3, through a GitHub pull request. `main` has two commits this branch lacks (`d3dab75`, `a8896e0`); AGENTS.md may conflict. Slices 5–7 then start on new branches. |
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

## Not yet tested by hand

These need real email or a database edit, so the 17 December run on the e2e server left them to the integration tests. Run them on the dev server with a real Resend key, using Resend's test addresses (`delivered@resend.dev`) or plus-aliases of the owner's own inbox, never addresses that might belong to someone else:

- An email-link `token` opened by another account shows only a masked email.
- Inviting an address again after a successful send answers 409 `INVITATION_PENDING`.
- Expired and withdrawn invitations are explained and can't be accepted (change the invitation's `expiresAt` or `status` in the database; revoking isn't built).

## Current slice: merge `feat/wedding-onboarding` into `main`

**Tier M** (no new code; the risk is the merge itself). Through a GitHub pull request, with the owner's approval for each step: push, open the PR, merge.

1. Push `feat/wedding-onboarding`.
2. Bring in `main`'s two commits this branch lacks (`d3dab75`, `a8896e0`) and resolve conflicts; `AGENTS.md` is the likely one.
3. Run every check (`typecheck`, `lint`, `format:check`, `test`, `build`, `test:e2e`) on the merged result.
4. Open the pull request and merge after review; then mark AUTH, WED, ORG and DASH progress in PROJECT-STATUS as merged.

**Open decision:** the roadmap says slices 5–7 start on new branches after the merge, but the owner's working rule so far is to commit on the current branch and not create branches. Decide which applies before slice 5.

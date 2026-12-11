# Development plan

| Field | Value |
|---|---|
| Last updated | 11 December 2026 |
| Branch | `feat/wedding-onboarding`, pushed |
| Current slice | 2: leave wedding and remove (archive) wedding APIs, committed and manually tested. Next: slice 3 |

This is the working file for work in progress: the roadmap, the current slice, open decisions and local setup. [PROJECT-STATUS.md](PROJECT-STATUS.md) records what is finished. The workflow, task sizes and Definition of done are in [AGENTS.md](../AGENTS.md).

**Who builds what:** Nemotron builds S tasks and M tasks that follow an existing pattern, from a focused plan here. Claude builds L tasks and new screens, and reviews Nemotron's work. Nothing is committed or pushed without the project owner's approval.

When a slice is committed, mark it in the roadmap and replace **Current slice** with the next one. Finished slice plans live in git history.

## Roadmap

| # | Slice | Status | Notes |
|---|---|---|---|
| 0 | Join a wedding UI (`/join-wedding`) | ✅ Committed (`e77201e`) | Manual testing in progress, below. |
| 1 | ORG: preview and accept invitation APIs | ✅ Committed (`771c96f`) | Manual testing in progress, below. |
| 2 | ORG: leave wedding and remove (archive) wedding APIs | ✅ Committed (`e65d0db`) | `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`. Backend only: no departure screen designs yet. Manual testing passed on 11 December. |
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

**Tier L** (membership invariants, concurrency, destructive action). Built by Claude, backend only: there are no departure or removal screen designs, so no UI is built and the join page's "Manage current membership" link is unchanged. Sources: PRD-V0.1 FR-WED-005, FR-ORG-004/005, the membership table under ORG, AC-10-06/07/10/16; API-DESIGN §1.3, §3; DATABASE-DESIGN §3.4–3.6, §5; Master PRD §3.1, D-07a.

**Status: built and committed on 11 December 2026.** The plan and the four decisions at the end were approved as written. All checks pass with the flag `false`. On 11 December Claude ran the five manual cases below and 77 further negative checks over HTTP against the dev server (throwaway database, email off): no bugs found. The same day all five cases passed again in Chrome on localhost:3000 with two real accounts. Open: the "invalid link" screen tells a former member their used link "may be incomplete"; reword when that page is next touched. This section now gives way to slice 3.

### Contract

All three resolve the wedding from the caller's current membership (`requireOrganizer`), never from the request. Each responds with `Cache-Control: no-store`.

| Method and path | Access | Body | Success |
|---|---|---|---|
| `POST /api/wedding/leave` | O (admin or manager) | `{ "confirm": true, "membershipId": "<24-hex>" }` | `204` |
| `GET /api/wedding/removal-impact` | A | none | `200 { "data": { "memberCount": 3, "eventCount": 0, "revision": "<opaque>" } }` |
| `POST /api/wedding/archive` | A | `{ "confirm": true, "revision": "<opaque>" }` | `204` |

- **`membershipId`** is the caller's current `weddingMembers._id`. It proves the caller is leaving the membership they reviewed. A rejoin creates a new row, so an old ID is stale. The client gets it from a new `membership.id` on `GET /api/auth/me` and login (decision 3); server-rendered pages read it from the membership directly.
- **`revision`** is base64url of `<callerMembershipId>.<weddings.removalImpactRevision>`. It ties the review to the wedding (a membership row never moves between weddings) and to the admin who reviewed it. It is a staleness guard, not a secret: only a current admin of that wedding can use it, and that admin may remove the wedding anyway, so it is not signed.
- **`eventCount`** is `0` until EVT adds the events collection, which then counts non-archived events in the same snapshot. No other planning record types exist in V0.1.
- **`memberCount`** counts every current membership of the wedding, including the caller.

### `removalImpactRevision` bumps

The revision only works if every change to the reviewed set bumps it in the same transaction:

| Write | Bumps `membershipRevision` | Bumps `removalImpactRevision` |
|---|:---:|:---:|
| Accept invitation (existing, changed here) | ✓ (already) | ✓ (new) |
| Leave | ✓ | ✓ |
| Archive | ✓ | ✓ |
| Event create or archive (EVT, later) | — | ✓ |
| Organizer remove or role change (later) | ✓ | ✓ |

Creating a wedding starts at 0. Updating wedding details and sending invitations don't change the removal impact, so they don't bump.

### Write rules

**Leave**, in one `connection.transaction` (the driver's `withTransaction`, which retries the whole callback on a write conflict):

1. `Wedding.updateOne({ _id, status: "active" }, { $inc: { membershipRevision: 1, removalImpactRevision: 1 } })`. If nothing matches, the wedding was archived meanwhile: `404 NO_WEDDING`. This write comes first so concurrent leaves, accepts and archives on the same wedding conflict and run one after another.
2. Re-read `WeddingMember.findOne({ _id: membershipId, userId, weddingId })` inside the transaction. If it's missing: `409 MEMBERSHIP_CHANGED`.
3. If the caller is an admin, count the *other* admins inside the transaction. If there are none: `409 LAST_ADMIN`. This one rule covers the sole organizer, the only admin with managers, and two admins leaving at once (the second retries, sees no other admin and is refused).
4. Delete only the caller's membership.
5. Record activity `organizers` / `left`, entity `weddingMember` / the membership ID, actor role as it was.

**Removal impact:** read the wedding, the member count and (later) the event count in one read-only transaction with `readConcern: snapshot`, so the counts and the revision match.

**Archive**, in one transaction:

1. Decode `revision`. If it can't be decoded, or its membership ID isn't the caller's current membership: `409 REMOVAL_REVIEW_STALE`.
2. `Wedding.updateOne({ _id, status: "active", removalImpactRevision: R }, { $set: { status: "archived", archivedAt: now }, $inc: { membershipRevision: 1, removalImpactRevision: 1 } })`. If nothing matches, re-read the wedding: no longer active is `404 NO_WEDDING`, otherwise `409 REMOVAL_REVIEW_STALE`.
3. Re-check inside the transaction that the caller is still an admin member: `WeddingMember.exists({ _id, userId, weddingId, role: "admin" })`. If not, abort with `403 FORBIDDEN`.
4. `WeddingMember.deleteMany({ weddingId })`, which releases everyone, the caller included.
5. Record activity `wedding` / `archived`, entity `wedding`.

Nothing else is deleted or changed: activity logs, invitations and (later) planning records stay. `archivedAt` is added to the wedding model (already in DATABASE-DESIGN §3.4).

### Errors

Checked in this order. Bodies follow API-DESIGN §1.2.

| Case | Leave | Impact | Archive |
|---|---|---|---|
| Wrong or missing `Origin` | 403 `ORIGIN_REJECTED` | — (GET) | 403 `ORIGIN_REJECTED` |
| Not JSON | 415 | — | 415 |
| No session | 401 | 401 | 401 |
| No current membership, or wedding archived | 404 `NO_WEDDING` | 404 `NO_WEDDING` | 404 `NO_WEDDING` |
| Manager | allowed | 403 `FORBIDDEN` | 403 `FORBIDDEN` |
| Body not `confirm: true` with a valid ID or revision; unknown fields | 422 `VALIDATION_ERROR` | — | 422 `VALIDATION_ERROR` |
| Stale `membershipId` | 409 `MEMBERSHIP_CHANGED` (new) | — | — |
| No other admin would remain | 409 `LAST_ADMIN` (new) | — | — |
| Stale, tampered or another admin's `revision` | — | — | 409 `REMOVAL_REVIEW_STALE` (new) |

The `LAST_ADMIN` message says another organizer must become an admin first or the wedding can be removed. Role changes aren't built yet, so removal is the only path in V0.1 for now.

### Security rules

- No `weddingId`, role or user ID is accepted from the request. Scope comes only from the session's current membership, read fresh.
- Leave and archive are cookie-authenticated mutations behind `assertSameOriginJson`, and both need an explicit `confirm: true`.
- Admin authority and membership are rechecked inside the write transaction, not only at the route.
- After leave, the leaver's next request finds no membership: dashboard → onboarding, wedding APIs → 404. After archive, the same applies to every former member, and the existing code already refuses an archived wedding everywhere: invitation preview and accept return 404, the account list skips it, and sending requires an active membership.
- Neither operation consumes, revokes or accepts an invitation. Accepted invitations still never readmit a former member (`resolveInvitation` already returns 404).
- No transaction spans two weddings. A failed later acceptance never restores the old membership.
- Errors reveal nothing beyond the caller's own wedding state.
- No rate limit: each action affects only the caller's own membership or wedding and ends their access on success. Revisit if abuse appears.

### Files

| File | Change | Why |
|---|---|---|
| `src/features/wedding/models/wedding.ts` | edit | add `archivedAt` |
| `src/features/wedding/api-schemas.ts` | edit | `leaveWeddingSchema`, `archiveWeddingSchema` |
| `src/features/wedding/services/accept-invitation.ts` | edit | bump `removalImpactRevision` |
| `src/features/wedding/services/leave-wedding.ts` | new | leave transaction |
| `src/features/wedding/services/removal-impact.ts` | new | snapshot read, plus revision encode and decode shared with archive |
| `src/features/wedding/services/archive-wedding.ts` | new | archive transaction |
| `src/app/api/wedding/leave/route.ts` | new | thin route |
| `src/app/api/wedding/removal-impact/route.ts` | new | thin route |
| `src/app/api/wedding/archive/route.ts` | new | thin route |
| `src/features/auth/services/account-context.ts` | edit | `membership.id` (decision 3), plus the client type that mirrors it if any |
| `tests/integration/helpers/weddings.ts` | edit | `leave`, `removalImpact`, `archive` helpers |
| `tests/integration/wedding-leave.test.ts` | new | below |
| `tests/integration/wedding-archive.test.ts` | new | impact and archive, below |
| `tests/integration/organizer-invitation-accept.test.ts` | edit | assert the new bump |
| `docs/API-DESIGN.md` | edit | §3 leave input, §3.1 implemented behavior and the three error codes, §2 `membership.id` |
| `docs/DATABASE-DESIGN.md` | edit | §3.4 bump table |

That's 8 new files.

### Tests (integration, in-memory replica set)

- **Leave:** a manager leaves (204, row gone, wedding intact, activity recorded, both revisions bumped). An admin with another admin leaves, including the creator. The sole organizer is 409 `LAST_ADMIN`. The only admin with managers is 409 `LAST_ADMIN`. Two admins leaving concurrently: exactly one succeeds and one admin remains. Stale `membershipId` (left and rejoined) is 409. `confirm` missing or false, a bad ID or extra fields are 422. Signed out is 401, no wedding is 404, a bad origin is 403. After leaving: `/auth/me` shows no membership, `PATCH /wedding` is 404, the old invitation can't be reused (404), and a fresh invitation can be accepted.
- **Removal impact:** admin gets counts and a revision. Manager 403. No wedding 404. Signed out 401. It is read-only: no revision change.
- **Archive:** happy path (204, `status: archived`, `archivedAt` set, every membership released, activity recorded, invitations and logs retained). Manager 403. A revision gone stale because someone joined, left, or (a mock) was otherwise bumped after review is 409 and changes nothing. Another admin's revision is 409. A tampered revision is 409. `confirm` missing is 422. Concurrent archive by two admins: one 204, the other 404 or 409, archived once, one activity record. Concurrent archive and accept: either the accept loses (409 or 404 for the invitee) or the archive goes stale (409). Never a membership in an archived wedding. After archive: every former member gets 404 on wedding APIs, pending invitations to the wedding return 404 on preview and accept and are left out of the list, and each former member can create a new wedding.

No e2e: there is no UI in this slice.

### Owner's manual negative cases (after the build, flag on locally)

Through the browser console or a REST client, signed in:

1. As the sole admin, leave → refused (`LAST_ADMIN`).
2. Invite a manager, then as the manager read removal impact and archive → both 403.
3. As the admin, read the impact; have someone accept an invitation; archive with the old revision → 409 and the wedding is intact. Read again and archive → done, and the manager's dashboard now goes to onboarding.
4. Replay the archive and leave requests from another origin → 403.
5. After leaving, reopen the original invitation link → can't be used.

### Decisions for the owner

1. **Error codes:** `MEMBERSHIP_CHANGED`, `LAST_ADMIN` and `REMOVAL_REVIEW_STALE` (all 409) are new. Approve the names.
2. **Revision format:** an unsigned, opaque value binding the caller's membership and `removalImpactRevision` (reasoning above). The alternative is HMAC-signing it, which I don't recommend because it adds a secret dependency for no security gain.
3. **`membership.id` on `/auth/me` and login:** a small addition to API-DESIGN §2 so a client can send `membershipId`. The alternative is dropping the `membershipId` input and relying only on the transaction rechecks, but the API table asks for it.
4. **Pending invitations on archive:** left `pending` (they're already unusable because the wedding is archived) rather than marked `revoked`. Marking them would also touch the invite list for no visible gain.

Also noted, not changed: former members currently land on onboarding, not the no-access page (`loadDashboard` only knows "no membership"). The PRD allows either. Showing "your wedding was removed" would need a design.

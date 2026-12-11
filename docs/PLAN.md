# Development plan

| Field | Value |
|---|---|
| Last updated | 10 December 2026 |
| Branch | `feat/wedding-onboarding`, not pushed |
| Current slice | 1: organizer invitation preview and accept APIs |

This is the working plan for the slices still to build. [PROJECT-STATUS.md](PROJECT-STATUS.md) records what is finished, and [HANDOFF.md](HANDOFF.md) records the state of work in progress.

## How we work

1. **Plan:** Claude writes the current slice below: scope, contract, files, tests and checks.
2. **Build:** Nemotron reads `AGENTS.md`, `docs/HANDOFF.md` and this file, then implements the current slice exactly. If the plan conflicts with the code or the docs, it stops and asks. It does not commit, and it keeps every feature flag at its committed value.
3. **Hand back:** Nemotron lists the files it changed and pastes the output of every check (Definition of done, item 4). It ends with its assumptions, naming the file each one lives in.
4. **Review and fix:** Claude reviews the change against this plan, the docs, security and the Definition of done, then fixes what it finds and re-runs the checks.
5. **Manual test:** the project owner tests forms, flows and negative cases.
6. **Commit:** only with the project owner's explicit approval. Nothing is pushed until it has been manually tested.
7. **Next slice:** mark the slice done in the roadmap, then replace the **Current slice** section with the next one. Don't keep finished slice plans here; git history has them.

**Slice size:** about 20–30 changed files, so each one can be reviewed and committed before the next one starts.

## Roadmap

| # | Slice | Status | Notes |
|---|---|---|---|
| 0 | Join a wedding UI (`/join-wedding`) | ✅ Committed (`e77201e`) | Manual testing in progress. See HANDOFF. |
| 1 | ORG: preview and accept invitation APIs | 🔍 Reviewed, awaiting manual test and commit | Built by Nemotron; review fixed the transaction, readmission and preview shape. Contract below. |
| 2 | ORG: leave wedding and remove (archive) wedding APIs | ⬜ | `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`. Backend only: no departure screen designs yet. |
| 3 | Turn on organizer invitations | ⬜ | Set `ORGANIZER_INVITATIONS_AVAILABLE = true`, run the 4 flag-gated onboarding e2e tests and add a real end-to-end invite → accept test. |
| 4 | Shared refactor | ⬜ | Promote `OnboardingHeader`, `FormNote` and `RoleChip` to `src/components`. The UI must not change: e2e plus before-and-after screenshots. |
| 5 | Media uploads and cover photos | ⬜ | Storage decision first. Approval needed before any cloud resource. |
| 6 | EVT: event models, API and `/events` screens | ⬜ | Then the dashboard's event count and next ceremony. |
| 7 | Account Settings, Wedding Settings and Organizers pages | ⬜ | Designs exist for Account Settings only. Ask for the others. |
| 8 | Merge `feat/wedding-onboarding` and run the V0.1 acceptance criteria (AC-10-xx) | ⬜ | |

Slices 2 onward are outlines. Each one gets a full plan when it becomes current.

## Current slice: organizer invitation preview and accept APIs

### Context

The `/join-wedding` UI is built and committed (e77201e). It calls two APIs that don't exist yet: `POST /api/organizer-invitations/preview` and `POST /api/organizer-invitations/accept`. This slice builds both, matching the contract the client already assumes, with one rename (`accept` → `confirm`). It also adds the wedding date, place and sent time to the invitation list, which settles HANDOFF open decision #1.

**Out of scope:** leave, remove or archive, revoke, the organizer list, any new UI and turning the flag on in a commit. Leave and remove are the next slice; their screens have no designs yet.

**Read first:** `AGENTS.md` (Definition of done), `docs/HANDOFF.md`, the `docs/API-DESIGN.md` §3 table and the two paragraphs after "Business rules", `docs/DATABASE-DESIGN.md` §3.5–3.6, and `docs/PRD-V0.1-Foundation.md` lines 100–108.

**Rules:**
- Stay on `feat/wedding-onboarding`.
- Do not commit.
- Keep `ORGANIZER_INVITATIONS_AVAILABLE = false` in every file you hand back.

### Contract (final, implement exactly)

#### Request bodies (zod `strictObject`, in `src/features/wedding/api-schemas.ts`)
- **Preview:** exactly one of `{ token: string }` (1–200 chars) or `{ inviteId: ObjectId string }`.
- **Accept:** the same reference, plus `confirm: true` (a literal).
- Use a zod union of two strict objects, so a body with both fields, or with neither, gets a 422 `VALIDATION_ERROR` from `parseJsonBody`.

#### Invitation DTO: one shape for the list and the preview
```ts
{
  id, role, expiresAt, createdAt,          // ISO strings
  invitedBy: { fullName },
  wedding: { coupleLabel, weddingDate, location? }  // location omitted when empty
}
```
- The client's `toInvitation` already reads exactly these fields, so no client change is needed for them.

#### Preview `200`
- Body: `{ data: { eligibility, invitation } }`.
- `eligibility` is `canAccept`, `mustDepart` or `alreadyJoined`.
- **No** `currentMembership`: the page already loads it on the server.

#### Accept `200`
- Body: `{ data: { membership: { weddingId, role }, nextPath: ROUTES.dashboard } }`.

#### Errors (`ApiError`, codes are strings, no new constants file)

| Case | Status | Code | details |
|---|---|---|---|
| No session | 401 | `UNAUTHENTICATED` (from `requireSession`) | — |
| Mailbox not verified (`!hasVerifiedMailbox(user)`) | 403 | `EMAIL_NOT_VERIFIED` | — |
| Token or id unknown; `inviteId` not addressed to the caller's email; wedding not active; self-invite; invitation consumed by someone else | 404 | `INVITATION_NOT_FOUND` | — |
| Pending invitation and `now >= expiresAt`, or status `expired` | 410 | `INVITATION_EXPIRED` | — |
| Status `revoked` | 410 | `INVITATION_REVOKED` | — |
| **Token** lookup whose `emailNormalized` ≠ the caller's | 403 | `INVITATION_EMAIL_MISMATCH` | `{ invitedEmailHint: maskEmail(invite.email) }` only |
| Accept while a member of a **different** wedding | 409 | `ALREADY_WEDDING_MEMBER` (same code and message as `create-wedding.ts`) | — |
| Too many requests | 429 | `RATE_LIMITED` (from `consumeRateLimit`) | — |

**Security rules:**
- No error response may contain the couple, date, place or inviter.
- The `inviteId` path never gives an email hint. An id not addressed to the caller is simply `NOT_FOUND`, so ids cannot be probed.
- Check the email **before** expiry and revocation, so a stranger holding a token learns only the masked hint.

#### Eligibility
- **`alreadyJoined`:** the caller's current membership (via `getCurrentMembership`) is in the invitation's wedding. This also applies to an invitation with status `accepted` whose `acceptedByUserId` is the caller.
- **`mustDepart`:** the caller has an active membership in a different wedding.
- **`canAccept`:** anything else.
- An `accepted` invitation that doesn't belong to the caller is `NOT_FOUND`: a consumed invite cannot readmit anyone.

### Files

#### New
1. **`src/features/wedding/services/invitation-dto.ts`**
   - `toInvitationDto(invite, wedding, inviterName)` builds the DTO above.
   - Use `coupleLabel()` from `../title`.
2. **`src/features/wedding/services/resolve-invitation.ts`**
   - Shared by preview and accept. `resolveInvitation(user, ref)` returns `{ invite, wedding, inviterName, eligibility, current }` or throws the errors above.
   - Steps, in order:
     1. Check `hasVerifiedMailbox`.
     2. Look the invitation up by `tokenHash: hashToken(token)` (from `@/lib/auth/tokens`) or by `_id`, **with no status or expiry filter**.
     3. For an `inviteId` lookup, require `emailNormalized === user.emailNormalized`, otherwise `NOT_FOUND`.
     4. For a token lookup with a different email, return `EMAIL_MISMATCH`.
     5. If `invitedByUserId` is the caller, return `NOT_FOUND`.
     6. Classify the status as revoked, expired or accepted, applying the accepted-by-caller rule above.
     7. If `now >= expiresAt`, return `EXPIRED`. Don't write to the database here: the send service already marks stale invitations.
     8. Load the wedding with `status: "active"`, otherwise `NOT_FOUND`.
     9. Load the inviter's `fullName` from `User`.
     10. Use `getCurrentMembership(user._id)` (from `./membership`) for eligibility.
3. **`src/features/wedding/services/preview-invitation.ts`**
   - Calls `resolveInvitation` and returns `{ eligibility, invitation: toInvitationDto(...) }`.
4. **`src/features/wedding/services/accept-invitation.ts`**
   - Calls `resolveInvitation`.
   - If the result is `alreadyJoined`, return 200 with the existing membership's role. Change nothing.
   - If the result is `mustDepart`, throw 409 `ALREADY_WEDDING_MEMBER`.
   - Otherwise call `ensureWeddingIndexes()`, then run `mongoose.connection.transaction`, following `create-wedding.ts`:
     1. `Wedding.findOneAndUpdate({ _id, status: "active" }, { $inc: { membershipRevision: 1 } }, { session })`. If null, throw `NOT_FOUND`.
     2. `WeddingMember.create([{ userId, weddingId, role: invite.role, joinedAt: now, invitedByUserId }], { session })`.
     3. `OrganizerInvite.findOneAndUpdate({ _id, status: "pending", expiresAt: { $gt: now }, emailNormalized: user.emailNormalized }, { $set: { status: "accepted", acceptedByUserId, acceptedAt: now } }, { session })`.
        - If null, throw, so the whole transaction rolls back. Re-run `resolveInvitation` outside the transaction to report the real reason: it was revoked or expired meanwhile.
     4. `recordActivity({ module: "organizers", action: "joined", entityType: "organizerInvite", entityId: invite._id, actor: { id, name: user.fullName, role: invite.role }, description: \`Joined as ${role}\` }, session)`.
   - Catch `isDuplicateKeyError`:
     - If the caller is now a member of this same wedding, return 200 with the existing membership. This covers two tabs accepting at once.
     - Otherwise throw 409 `ALREADY_WEDDING_MEMBER`.
5. **`src/app/api/organizer-invitations/preview/route.ts`** and **`accept/route.ts`**
   - Thin, copying the shape of `src/app/api/organizer-invitations/route.ts`:
     - `export const runtime = "nodejs"`, `handleRoute`, `assertSameOriginJson(request)` and `requireSession(request)`.
     - `consumeRateLimit(WEDDING_RATE_LIMITS.previewPerUser | acceptPerUser, user._id.toString())`.
     - `parseJsonBody(request, schema)`, then the service, then `jsonData(result)`.
   - **Not gated by the flag.** No invitations can exist while sending is gated, so these routes have nothing to act on until then. Say this in a comment.
6. **`tests/integration/organizer-invitation-preview.test.ts`** and **`organizer-invitation-accept.test.ts`**
   - Use the helpers in `tests/integration/helpers/`: `signedInAdmin`, `signedInAccount`, `invite`, `latestTokenFor`, `body`, `setupTestDatabase`, the flag mock pattern from `organizer-invitations.test.ts`, and `vi.useFakeTimers({ toFake: ["Date"] })` for expiry.
   - Add `preview(cookie, body)` and `accept(cookie, body)` to `helpers/weddings.ts`.

#### Modified
- **`src/features/wedding/api-schemas.ts`:** `previewInvitationSchema`, `acceptInvitationSchema` and their types.
- **`src/features/wedding/rate-limits.ts`:**
  - `previewPerUser: { bucket: "invite-preview:user", limit: 60, windowSeconds: HOUR }`.
  - `acceptPerUser: { bucket: "invite-accept:user", limit: 20, windowSeconds: HOUR }`.
- **`src/features/wedding/services/list-my-invitations.ts`:**
  - Project `weddingDate`, `location` and `createdAt` in the `$lookup` and the `$project`.
  - Build the items with `toInvitationDto`.
- **`src/features/join-wedding/client/join-wedding-client.ts`:**
  - In `acceptInvitation`, send `{ ...ref, confirm: true }` instead of `accept: true`.
  - Update the header comment: the contract is now built, not proposed.
- **`tests/e2e/join-wedding.spec.ts`:** if it asserts the accept body, change `accept` to `confirm`. Keep the `page.route` mocks.
- **Docs:**
  - `docs/API-DESIGN.md` §3.1: add a "Preview and accept" bullet with the table above, and move both out of "not built yet".
  - `docs/PROJECT-STATUS.md`: in the ORG row, mark accept as built, with leave and remove still to do.
  - `docs/HANDOFF.md`: the contract is no longer an assumption, decision #1 is settled, and the next slice is leave and remove.

About 17 files.

### Required integration tests

**Preview:**
- Token → `canAccept` with the full DTO, including date, place, `createdAt` and inviter.
- `inviteId` → the same.
- Neither field, or both → 422.
- A signed-out request → 401.
- An unverified account → 403 `EMAIL_NOT_VERIFIED`.
- An unknown token → 404.
- A token for another email → 403 with only `invitedEmailHint`. Assert there's no `coupleLabel` or names anywhere in the body.
- An `inviteId` for another email → 404 with no details.
- Expired at exactly `expiresAt` → 410.
- Revoked (set the status directly in the database) → 410 `INVITATION_REVOKED`.
- Archived wedding → 404.
- Caller in another wedding → `mustDepart`.
- Caller already in that wedding → `alreadyJoined`.

**Accept:**
- Success: a membership with the invited role, the invitation `accepted` with `acceptedByUserId` and `acceptedAt`, `membershipRevision` +1, and one activity record.
- The list no longer shows the invitation afterwards.
- Missing `confirm`, or `confirm: false` → 422.
- Accepting a second time → 200 with no second membership and no second activity record.
- In another wedding → 409 `ALREADY_WEDDING_MEMBER`, and both weddings and the invitation are unchanged.
- Expired, revoked or mismatched → the same codes as preview, and nothing written.
- Revoked between preview and accept → 410, nothing written.
- Two accepts in parallel (`Promise.all`) → both 200 and exactly one membership.
- The accepted invitation used by another account → 404.

**List:** the existing tests still pass, plus one that asserts the new `weddingDate`, `location` and `createdAt` fields.

### Verification (Definition of done item 4, paste the output)

1. Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run test:e2e` and `npm run build`. All must pass, with the flag `false`.
2. Manual check with the flag set to `true` locally only, then reverted:
   1. Admin A creates a wedding and invites B's email.
   2. B opens the emailed link, and also `/join-wedding?invite=<id>`, sees the date and place, and accepts. B lands on the dashboard.
   3. Repeat with B already in another wedding: B sees the membership alert, and accept is refused.
   4. Open A's link while signed in as a third account: the wrong-email screen shows only the masked email.
3. Hand-off message: list the files changed, the check output, and any assumptions with the file each one lives in.

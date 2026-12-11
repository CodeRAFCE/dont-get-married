# Make My Marriage — API Design

| Document | Value |
|---|---|
| Revision | 1.0 — proposed API contract for review |
| Scope | Complete MVP (16 functional areas) |
| Architecture | Next.js App Router modular monolith, TypeScript, MongoDB Atlas/Mongoose, Zod |
| API style | REST-style JSON Route Handlers; browser redirects and file transfer where appropriate |
| Related documents | `MASTER-PRD.md`, `SYSTEM-ARCHITECTURE.md`, `DATABASE-DESIGN.md`, release PRDs |

## 1. Purpose and conventions

This document specifies the API surface of Make My Marriage (MMM). It is organized by functionality, not release phase. Implement only the operations required for the feature being delivered. Routes, payloads, status codes and defaults labelled proposed are engineering choices for review, not new approved product functionality. No implementation code, separate backend, API gateway or OpenAPI generator is required.

The public product landing page (`/`) provides product information and registration/login links. It needs no database API. The organizer dashboard (`/dashboard`) and personalized wedding website (`/w/:slug`) are separate experiences in the same application. A guest opens `/invite/:token`, not the landing page. The domain is not finalized.

```mermaid
flowchart LR
    O[Organizer dashboard] --> R[Next.js Route Handlers]
    G[Published guest site] --> R
    Q[Shared album QR] --> R
    R --> A[Authentication and resource authorization]
    A --> V[Zod validation]
    V --> S[Feature services]
    S --> M[(MongoDB Atlas via Mongoose)]
    S --> P[Resend / Google Places / S3]
```

Server Components may call the same authorized service functions directly instead of making HTTP requests to their own application. The API contract describes the boundaries for interactive requests; it does not mandate HTTP calls for all rendering.

### 1.1 Request rules

| Item | Convention |
|---|---|
| Base path | `/api` (no API version prefix needed for this first-party MVP) |
| Content | `application/json` except OAuth redirects, CSV, provider webhooks and file transfer |
| Identifiers | MongoDB ObjectIds serialized as 24-character hex strings; `slug` is a routing identifier, not authorization |
| Field naming | camelCase; use `id` in responses, not `_id` or Mongoose metadata |
| PATCH | Only supplied fields change; explicit `null` clears supported optional fields; reject unknown or server-managed fields |
| Calendar date | `YYYY-MM-DD`; e.g. task due date, expense date, primary wedding date |
| Event time | ISO 8601 with offset or UTC plus IANA `timezone`; server stores UTC, displays event-local time |
| Money | Integer INR minor units (paise); `125000` = ₹1,250.00 |
| Lists | `limit` (proposed default 25, max 100), opaque `cursor`; deterministic sort including ID tie-breaker |
| Mutations | Validate input and current authorization; record meaningful activity after successful operation |
| Cookie auth | HttpOnly, Secure, suitable SameSite cookies; CSRF/origin checks for authenticated mutations |
| Caching | Public landing only may be publicly cached. Private HTML, JSON, redirects and media authorization are non-public/non-cacheable |

IDs in this document are fictional examples. `:eventId`, `:taskId`, etc. identify route parameters. Optional inputs are indicated by `?` in the endpoint tables, not by a literal question mark in JSON keys. Auth and guest cookies are never included in JSON responses.

### 1.2 Response formats

Single resource, `200 OK` or `201 Created`:

```json
{
  "data": {
    "id": "000000000000000000000004",
    "name": "Haldi",
    "status": "active"
  }
}
```

Paginated list, `200 OK`:

```json
{
  "data": [],
  "meta": {
    "limit": 25,
    "nextCursor": null,
    "hasMore": false
  }
}
```

Error (example, `409 Conflict`):

```json
{
  "error": {
    "code": "EVENT_ARCHIVED",
    "message": "This event has been archived. Tasks can no longer be changed."
  }
}
```

Validation error (example, `422 Unprocessable Content`):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "fields": { "title": "A task title is required." }
  }
}
```

`204 No Content` has no response body. A successful batch request may return a mixed result, never a false claim that every recipient/file succeeded. Use safe, user-readable errors; logs may have a server-generated request ID, not secrets or full personal payloads.

| HTTP status | Use |
|---|---|
| 200 / 201 | Successful read/update/action / resource creation |
| 202 | Request accepted but outcome not known yet (e.g. provider submission); never means email delivered |
| 204 | Successful no-content action |
| 400 | Malformed request, invalid JSON or malformed cursor |
| 401 | Organizer authentication missing/invalid |
| 403 | Authenticated caller lacks role for an otherwise accessible operation |
| 404 | Missing or inaccessible resource, including cross-wedding IDs; generic denial for unauthorized guest/QR access |
| 409 | Conflict: already a wedding member, slug taken, archived event mutation, stale write, incompatible state |
| 413 / 415 | Payload too large / unsupported media type |
| 422 | Valid syntax but invalid field values, dates, assignments, headcount or request combinations |
| 429 | Rate or provider quota limit; retry guidance if known |
| 502 / 503 | External service failure / temporary unavailability; do not expose provider secrets |

### 1.3 Access levels

| Code | Caller |
|---|---|
| P | Public or unauthenticated account flow; tightly limited |
| U | Authenticated organizer account, potentially not yet a member |
| A | Current admin of an active wedding |
| O | Current admin or manager of an active wedding |
| G | Guest session with a valid personalized link, current assignments and published website |
| Q | Valid shared album capability: only its enabled album; no invitation or account required |
| W | Verified provider webhook; signature checked, not a browser session |

Every organizer resource is resolved from the authenticated user's current membership; do not accept `weddingId`, actor ID or role from a request body. Admins and managers may collaborate on ordinary planning, irrespective of bride/groom side. Only admins manage organizers and wedding-level settings, publish the website and remove the wedding. Guests cannot access organizer APIs. Guest/QR requests derive scope from verified context, never from a supplied guest ID or album ID alone. Current membership, active wedding, target scope, event/album state and feature toggles must be rechecked at the protected operation, including write completion. Repeated or concurrent requests must not bypass these guards.

### 1.4 Duplicate requests and concurrent changes

Use database uniqueness/atomic guards for registration, wedding membership, slug reservation, starter checklist additions, RSVP, external vendor saves, media completion and email delivery. For retry-prone creates/actions, accept an `Idempotency-Key` header where the existing model supports it (email uses stable operation IDs; upload completion uses asset ID; starter tasks and RSVP have unique keys). For other create operations, disable duplicate UI submissions and use an approved bounded persistence strategy before promising general idempotency; do not claim a header alone ensures it. Same operation key with a different payload is a conflict. Use transactional guards for event archive vs dependent writes and current permission checks for revocation vs submission. Ordinary independent edits may use last-write-wins; optionally require an `updatedAt` precondition for conflicting destructive/settings edits. No new collection is implied by these conventions.

## 2. Authentication and account lifecycle

Collections: `users`, `authLogins`, `authTokens`. JWT in a secure cookie; `authLogins` supports individual-session revocation, `authTokens` supports single-use email verification and recovery. Password hashing with vetted library. Direct Google OAuth server-side; no external auth framework or Google contact access.

| Method and path (under `/api`) | Access | Input | Result |
|---|---|---|---|
| `POST /auth/register` | P | `fullName`, `email`, `password` | 201 safe user + `verificationEmail` (`sent`/`failed`); 409 `ACCOUNT_CONFLICT` for an existing email; no cookie, no wedding membership |
| `POST /auth/verify-email` | P | `token` | 200 `{status:"verified", nextPath:"/login"}`; single-use; 404 `TOKEN_INVALID`, 410 `TOKEN_EXPIRED`; does not sign in |
| `POST /auth/resend-verification` | P | `email` | 202 generic acknowledgement, rate-limited; 503 `EMAIL_UNAVAILABLE` if a send to an unverified account fails |
| `POST /auth/login` | P | `email`, `password` | 200 account context + secure session cookie; 401 `INVALID_CREDENTIALS`; 403 `EMAIL_NOT_VERIFIED` (no cookie) |
| `GET /auth/google/start` | P | Optional safe return intent | 302/303 to Google, signed state/PKCE |
| `GET /auth/google/callback` | P | Provider `code`, `state` or error | Validate identity, set cookie and redirect to local destination |
| `GET /auth/me` | U | — | 200 safe user + membership/next action; renews a login older than one day |
| `POST /auth/logout` | U | — | 204 revoke current login and clear cookie; repeat safely |
| `POST /auth/forgot-password` | P | `email` | 202 generic acknowledgement |
| `POST /auth/reset-password/check` | P | `token` | 200 `{status:"valid", email}` without consuming; 404 / 410 |
| `POST /auth/reset-password` | P | `token`, `password` | 200 `{status:"passwordUpdated", nextPath:"/login"}`; consume token, update password, invalidate all logins; 404 / 410 / 422 |

Login request:

```json
{
  "email": "rahul@example.com",
  "password": "<user-entered password>"
}
```

Login / `/auth/me` response:

```json
{
  "data": {
    "user": { "id": "000000000000000000000002", "fullName": "Rahul Sharma", "email": "rahul@example.com", "emailVerified": true },
    "membership": {
      "id": "000000000000000000000003",
      "weddingId": "000000000000000000000001",
      "role": "admin"
    },
    "nextPath": "/dashboard"
  }
}
```

If no membership, `membership:null`, `nextPath` is safe organizer-invitation acceptance or `/onboarding` when eligible. Unverified users must verify before wedding management. Never accept arbitrary external redirect URLs. Registration or a Google account alone does not grant access to a wedding. Password-reset and verification pages present a user action rather than consuming the token on an email scanner's GET. Store only hashes of email action secrets. Revoked/expired tokens fail even if TTL cleanup has not occurred. Verify JWT claims, `authVersion`, login validity and current membership for protected requests. Section 2.1 specifies the implemented Google linking safeguards, token lifetimes and sliding session renewal. Do not expose raw JWT, password hash, token hash or OAuth provider credentials.

### 2.1 Implemented behavior (V0.1, December 2026)

These choices were confirmed while building the auth backend. They follow the auth mockups where they differed from the earlier proposal above.

- **Duplicate sign-up:** 409 `ACCOUNT_CONFLICT` with neutral wording ("We couldn't create an account with these details"), matching the PRD's AC-10-02. This reveals that an email is registered, so the route is rate-limited. Forgot-password stays neutral.
- **Sessions:** HS256 JWT in the `mmm_session` cookie (HttpOnly, `SameSite=Lax`, `Secure` over HTTPS). Claims are `sub`, `jti`, `ver`, `iss`, `aud`, `iat` and `exp`. Lifetime is 30 days and slides: `/auth/me` and other authenticated route handlers reissue the token once it is a day old. A session is valid only while its `authLogins` record is unrevoked and unexpired and `ver` matches the user's `authVersion`.
- **Email links:** 24 hours for verification, 1 hour for reset. Each is single-use, consumed atomically in the same transaction as its effect. Issuing a new link retires older unused links of the same purpose. The reset link is consumed on submit, never on open; `reset-password/check` lets the page validate it first. A successful reset also marks the email verified.
- **Unverified sign-in:** 403 `EMAIL_NOT_VERIFIED` with no cookie; the screen offers a resend.
- **CSRF:** every auth POST requires an `Origin` header matching `APP_BASE_URL`, and every POST with a body requires `Content-Type: application/json`. Dedicated CSRF tokens are deferred.
- **Rate limits** (MongoDB fixed window, `rateLimits` collection): login 10 failures per 15 minutes per email and address, plus 50 attempts per 15 minutes per address; register 10 per hour per address; verification and reset emails 3 per 15 minutes per email and 20 per hour per address; token routes 20 per 15 minutes per address. A 429 carries `Retry-After`.
- **Verify email (`/verify-email`):** the page sends `POST /auth/verify-email` from script after it opens, so an email scanner that only fetches the link cannot use it up. A 200 carries `status` (`verified`, or `alreadyVerified` for a used link whose account is confirmed) and `maskedEmail`. An expired link's 410 carries `error.details.maskedEmail`. A replaced link on an unverified account is 404. Verifying does not sign in.
- **Waiting for verification:** register (201, when an email was due) and login (403 `EMAIL_NOT_VERIFIED`) set `mmm_verify_pending`, a signed HttpOnly JWT (24 hours) naming the account. `GET /auth/verification-status` returns `{verified, maskedEmail}` for it, or 401 `UNAUTHENTICATED` without it. `POST /auth/resend-verification` accepts `{email}`, `{token}` (any genuine verification link, even expired or replaced) or `{}` (the waiting account); it still answers 202 either way. A successful login clears the cookie.
- **Google sign-in** (decided 8 December 2026): `GET /auth/google/start?intent=login|register&mode=popup|redirect&next=…` stores state, nonce and PKCE verifier in an encrypted HttpOnly cookie (`mmm_oauth`, 10 minutes, path `/api/auth/google`) and redirects to Google with `scope=openid email profile`. The callback checks the state, exchanges the code, verifies the ID token (issuer, audience, nonce, `email_verified`) and resolves the account by Google subject. A new identity creates a verified account without a password, from either button. An existing account with the same email is linked to the Google identity (changed 8 December 2026, D-12 linking settled). If that account's email was never verified, linking drops its password and revokes its logins, so a stranger who registered the address first cannot keep access. An email already linked to a different Google account is refused with `account-exists`. Failures return `cancelled` or `failed`. In popup mode the callback answers with a small page that reports the outcome on the `mmm:google-sign-in` BroadcastChannel and closes; otherwise it redirects to the next page or to the starting screen with `?google=<result>`. Google access and refresh tokens are not kept. Rate limit: 30 per 15 minutes per address. A Google-only account can add a password through forgot-password, since that proves ownership of the email.
- **Other error codes:** 400 `INVALID_JSON`, 413 `PAYLOAD_TOO_LARGE`, 415 `UNSUPPORTED_MEDIA_TYPE`, 403 `ORIGIN_REJECTED`, 401 `UNAUTHENTICATED`, 500 `SERVER_ERROR`.

## 3. Wedding and organizer management

Collections: `weddings`, `weddingMembers`, `organizerInvites`, `activityLogs`. The singular `/wedding` refers to the caller's current wedding, not a client-chosen wedding.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `POST /wedding` | U | `partnerOneName`, `partnerTwoName`, `weddingDate`, `title?`, `timezone?`, `location?`, `description?`, `coverAssetId?` | 201 wedding + creator membership |
| `GET /wedding` | O | — | 200 authorized wedding details |
| `PATCH /wedding` | A | Editable fields above; not IDs, status, slug or member role | 200 updated details |
| `POST /wedding/leave` | O | `confirm:true`, `membershipId` (the caller's current membership ID, as `/auth/me` returns it) | 204 release caller membership and access. Return 409 `MEMBERSHIP_CHANGED` for stale membership or 409 `LAST_ADMIN` if no eligible Admin would remain. |
| `GET /wedding/removal-impact` | A | — | 200 current wedding’s `memberCount`, `eventCount`, counts by other affected planning record type as released, and opaque `revision`. Read-only. |
| `POST /wedding/archive` | A | `confirm:true`, `revision` from the reviewed impact | 204 logical removal and release of all memberships. A stale or mismatched revision returns 409 `REMOVAL_REVIEW_STALE` with no changes. Fetch and confirm a fresh review. |
| `GET /organizers` | O | `cursor?`, `limit?` | 200 current safe member list; management details only for A |
| `GET /organizer-invitations` | A | `status?`, pagination | 200 invite status list, never raw token |
| `POST /organizer-invitations` | A | `email`, `role` | 201 pending invitation + truthful email outcome |
| `GET /account/organizer-invitations` | U | Pagination | 200 pending, unexpired invitations for the verified email, with safe wedding label and invited role |
| `POST /organizer-invitations/preview` | U | Email-link `token` or inbox `inviteId` | 200 verified invite summary and eligibility: may accept, already joined, or must depart first |
| `POST /organizer-invitations/accept` | U | Invite reference and explicit acceptance | 200 membership and dashboard path. Another active membership returns 409. Existing destination membership remains unchanged. |
| `POST /organizer-invitations/:inviteId/revoke` | A | — | 204 revoke pending invite |
| `PATCH /organizers/:memberId` | A | `role` | 200 changed member if permitted by role policy |
| `DELETE /organizers/:memberId` | A | — | 204 remove permitted member (not unilateral equal partner removal) |

Create wedding:

```json
{
  "partnerOneName": "Rahul",
  "partnerTwoName": "Priya",
  "weddingDate": "2027-02-22",
  "title": "Rahul & Priya",
  "timezone": "Asia/Kolkata",
  "location": "Bengaluru, Karnataka"
}
```

Return the created wedding DTO (`id`, names, title, date, timezone, location, status), caller membership and `nextPath:"/dashboard"`. Optional onboarding steps use the existing wedding/member/media operations; no separate onboarding collection. A new wedding may start without a cover and attach a verified cover after creation.

**Business rules:** one current wedding per registered account, enforced atomically with creation/join. Independent weddings for other families are supported. Under D-01 any verified account without an active membership may create a wedding. On wedding creation by an existing member, return `409 ALREADY_WEDDING_MEMBER`; do not auto-transfer. Duplicate invite acceptance for the same already joined membership may return current success, never create another role/membership. Invite email failure is reported without making a second invitation automatically. Revoke manager access on subsequent requests; retain former task assignee and activity references. No zero-admin wedding and no unilateral equal-partner removal; exact protected role-change rules must be settled before enabling such changes. Any admin may logically remove the wedding after explicit confirmation, without second-admin approval. Archived wedding denies organizer, guest, QR access and sending; underlying records remain. Release all current memberships and retain history. Removed data cannot be accessed or restored through the app. Permanent purge remains open. Changing the wedding date never reschedules events or changes a locked slug.

Preview validates the invitation for the caller’s verified email before offering departure guidance. Accept independently rechecks email, pending status, seven-day expiry from issuance, destination status, invited role and absence of a different active membership. Reject self-invitation. An unavailable or mismatched invite reveals no wedding details. A consumed invite cannot readmit a former member.

Leave and archive require their own confirmations and operate only on the reviewed current wedding. Recheck the reviewed membership and admin safeguards at write time. Archive also verifies the reviewed removal impact, revokes everyone’s access and releases all active memberships. Neither operation consumes an invitation. After departure the client may return to the invite for separate acceptance. Failure there leaves the account without a membership.

### 3.1 Implemented behavior (onboarding backend, December 2026)

Built so far: `POST /wedding`, `PATCH /wedding`, `POST /wedding/leave`, `GET /wedding/removal-impact`, `POST /wedding/archive`, `POST /organizer-invitations`, `GET /account/organizer-invitations`, and `POST /organizer-invitations/preview` and `/accept`. Everything else in this section, including `GET /wedding`, revoke, role changes and the organizer list, is not built yet.

- **Create:** the response is the wedding DTO with `membership` and `nextPath: "/dashboard"` at the top level, so the client reads `data.id`. `location` is a free-text string (max 120). A blank title becomes "Name & Name’s Wedding". `timezone` defaults to `Asia/Kolkata` and must be a valid IANA zone. The date must be a real calendar date from today, in the wedding's time zone, to five years ahead; otherwise 422 on `weddingDate`. The wedding, the admin membership and its activity record commit in one transaction, and the unique index on `weddingMembers.userId` decides repeated or concurrent requests (409 `ALREADY_WEDDING_MEMBER`). Organizer sessions require confirmed mailbox ownership. Password login returns `EMAIL_NOT_VERIFIED` for a new unverified account and `PASSWORD_RESET_REQUIRED` for a legacy timestamp without proof.
- **Update:** admin only (403 `FORBIDDEN` for a manager, 404 `NO_WEDDING` without a wedding). Unknown or server-managed fields are 422. `null` or an empty string clears `location` and `description`; an empty `title` returns to the default from the couple's names. The date range is re-checked only when the date changes. Saving identical values changes and records nothing. `coverAssetId` is rejected with 422 until the media upload API exists.
- **Invite:** sending is gated until the join page and acceptance API ship. The admin endpoint currently returns 503 `INVITATIONS_UNAVAILABLE` before creating an invitation or sending email. When enabled, it is admin only, rate-limited to 50 per day per admin. The invitation lasts exactly seven days and is saved before the email is sent; `emailDelivery` is `sent` or `failed` and the invitation exists either way. Your own address is 422 on `email`; an address that is already an organizer of the wedding is 409 `ALREADY_ORGANIZER`; a pending invitation is 409 `INVITATION_PENDING`. If the pending invitation's email failed, inviting again resends it with a new link and expiry (200) and the old link stops working. An expired pending invitation is marked `expired` and replaced.
- **List mine:** pending, unexpired invitations for the signed-in account's email, newest first, skipping archived weddings and the caller's own wedding. Each item has `id`, `role`, `expiresAt`, `createdAt`, `invitedBy.fullName` and `wedding.{coupleLabel, weddingDate, location?}`, the same invitation shape preview returns. Paged with `limit` (default 25, max 100) and an opaque `cursor`; a bad value is 400 `INVALID_QUERY` or `INVALID_CURSOR`. An unverified account cannot establish an organizer session.
- **Preview and accept:** both take exactly one of `token` (from the email link) or `inviteId` (from the list); accept also needs `confirm: true`. Anything else is 422. Both require a session (401) and a verified mailbox (403 `EMAIL_NOT_VERIFIED`), are rate-limited per account (preview 60 an hour, accept 20 an hour) and are not gated by `ORGANIZER_INVITATIONS_AVAILABLE`, because no invitation can exist while sending is.
  - **Preview** returns `{ eligibility, invitation }`: `canAccept`, `mustDepart` (the caller belongs to another wedding) or `alreadyJoined`. The current membership is not repeated; the page reads it on the server.
  - **Accept** returns `{ membership: { weddingId, role }, nextPath: "/dashboard" }`. In one transaction it accepts the invitation only if it is still pending, unexpired and addressed to the caller, bumps `membershipRevision` and `removalImpactRevision`, inserts the membership and records `organizers`/`joined`. A wedding the caller already belongs to returns 200 unchanged; another wedding is 409 `ALREADY_WEDDING_MEMBER` and nothing changes. Concurrent accepts produce one membership.
  - **Errors**, checked in this order so that no error reveals the wedding: an unknown token or id, or an id addressed to another email, is 404 `INVITATION_NOT_FOUND`; a token addressed to another email is 403 `INVITATION_EMAIL_MISMATCH` with only `details.invitedEmailHint` (masked, for example `p•••a@example.com`); a self-invite, an archived wedding or an invitation accepted by someone else is 404; revoked is 410 `INVITATION_REVOKED`; expired (`now >= expiresAt`) is 410 `INVITATION_EXPIRED`. An accepted invitation never readmits a former member: once they are no longer in that wedding it is 404.
- **Leave:** body `{ confirm: true, membershipId }`, both required; anything else is 422. Any organizer (401 without a session, 404 `NO_WEDDING` without a wedding, 403 `ORIGIN_REJECTED` cross-site). In one transaction it bumps the wedding's `membershipRevision` and `removalImpactRevision` first, so leaves, accepts and removals of one wedding are serialized, then rechecks that `membershipId` is still the caller's membership (409 `MEMBERSHIP_CHANGED`) and, for an admin, that another admin remains (409 `LAST_ADMIN`, which also covers the sole organizer and two admins leaving at once). It deletes only the caller's membership, records `organizers`/`left` and answers 204. The wedding, invitations and history are unchanged.
- **Removal impact:** admin only (403 `FORBIDDEN` for a manager). Returns `{ memberCount, eventCount, revision }`, read in one snapshot transaction. `eventCount` is 0 until events exist. `revision` is opaque: it binds the review to the caller's membership and the wedding's `removalImpactRevision`. It only detects a stale review and is not signed, because the only caller who can use it is an admin who may remove the wedding anyway.
- **Archive:** admin only, body `{ confirm: true, revision }`; anything else is 422. A revision that is malformed, belongs to another admin's review or no longer matches `removalImpactRevision` is 409 `REMOVAL_REVIEW_STALE` with no changes; a wedding archived meanwhile is 404 `NO_WEDDING`. In one transaction it sets `status: archived` and `archivedAt`, bumps both revisions, rechecks that the caller is still an admin, deletes every membership of the wedding and records `wedding`/`archived`, then answers 204. Invitations, activity and other records stay; pending invitations to an archived wedding already answer 404 and are left out of the account list.
- **Dashboard and sign-in:** `/auth/me` and login now return the real membership (`id`, `weddingId`, `role`) and `nextPath: "/dashboard"` for a member. `/onboarding` redirects a member to `/dashboard`, except an admin opening `?step=2`, `3` or `4`, who resumes with the saved details filled in.
- **Not restored on resume:** invitations already sent are not listed back into steps 3 and 4 until an organizer list endpoint exists, so re-sending to the same address shows as already invited.

## 4. Events and dashboard

Collections: `events`, `weddings`, `activityLogs`; dependent records remain linked on archival.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /events` | O | `status?` (`active` default, `upcoming`, `ongoing`, `completed`, `archived`), `from?`, `to?`, pagination | 200 chronological events |
| `POST /events` | O | `name`, `startAt`, `timezone?`, `endAt?`, `venueName?`, `venueAddress?`, `mapsUrl?`, `description?`, `dressCode?`, `coverAssetId?` | 201 event |
| `GET /events/:eventId` | O | — | 200 event, including archived history |
| `PATCH /events/:eventId` | O | Editable event fields | 200 active event updated |
| `POST /events/:eventId/end` | O | — | 200 Completed event, requires Ongoing |
| `POST /events/:eventId/reopen` | O | — | 200 time-derived state, requires Completed and non-archived |
| `POST /events/:eventId/archive` | O | `confirm:true` | 200 archived event; preserve linked records |
| `GET /dashboard` | O | — | 200 available wedding summary and upcoming items |

Create event:

```json
{
  "name": "Sangeet",
  "startAt": "2027-02-21T19:00:00+05:30",
  "endAt": "2027-02-22T01:00:00+05:30",
  "timezone": "Asia/Kolkata",
  "venueName": "Celebration Hall",
  "dressCode": "Festive traditional"
}
```

End time/date is optional; if supplied it must follow the start. Overnight and multi-day events are valid, no maximum-duration restriction. Venue may be absent. Same-day events and events after the main wedding date are valid. New events never automatically invite existing guests. Once gallery is available, create the default event album idempotently. Cover uploads for newly created events use their assigned ID after creation.

Event DTOs expose `lifecycleState`, `isToday` (starts later today in the event timezone) and organizer-only `showCompletionReminder` (Ongoing for strictly over 24 hours since start). `active` includes all non-archived events. Dashboard `eventCount` counts those events and `upcomingEvents` selects only Upcoming, ordered by start. Return 409 for incompatible lifecycle actions. End/reopen leave task states, guest visibility and photo permissions intact.

Archive is not hard deletion and is allowed even when tasks exist. The service returns the archived event and, where implemented, linked-record counts in the organizer view before confirmation. Retain tasks, expenses, vendors, RSVP, photos and logs. Archived events are excluded from guest schedules and streams, future reminders, active RSVP and task progress; expenses remain in wedding expenditure. No new tasks/active event mutations. Direct archived resource organizer history reads are permitted. Repeated archive is safe. Serialize archive with dependent writes; never silently detach children. No event restore API is required.

Dashboard response example (fields present only once their modules exist):

```json
{
  "data": {
    "wedding": { "title": "Rahul & Priya", "weddingDate": "2027-02-22" },
    "countdownDays": 12,
    "eventCount": 4,
    "upcomingEvents": [],
    "tasks": { "total": 12, "completed": 5, "upcoming": [] },
    "expenses": { "totalMinor": 5500000, "budgetMinor": 10000000, "remainingMinor": 4500000 },
    "guestCount": 80,
    "rsvp": { "enabled": true, "events": [] },
    "vendorCount": 3,
    "photoCount": 0
  }
}
```

Counts are calculated from current records, not stored counters. Wedding today/past uses an appropriate UI state, not a negative countdown. RSVP metrics hidden when disabled; archived events excluded from active figures. Empty list is not an error. No fake future metrics.

## 5. Event-specific tasks

Collection: `tasks`; activity and notifications as available. Every task belongs to exactly one event. The consolidated planner is a view across event tasks, not a separate task store.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /events/:eventId/tasks` | O | `status?`, `priority?`, `assigneeUserId?`, pagination | 200 tasks in this event; archived history read-only |
| `POST /events/:eventId/tasks` | O | `title`, `description?`, `assigneeUserId?`, `dueDate?`, `priority?`, `status?` | 201 task; active event required |
| `GET /events/:eventId/tasks/:taskId` | O | — | 200 task |
| `PATCH /events/:eventId/tasks/:taskId` | O | Editable task fields, never `eventId` | 200 updated task |
| `DELETE /events/:eventId/tasks/:taskId` | O | — | 204 explicit task removal in active event; log retained |
| `GET /tasks` | O | `eventId?`, `status?`, `priority?`, `assigneeUserId?`, `mine?`, pagination | 200 consolidated active tasks |
| `GET /events/:eventId/task-suggestions` | O | — | 200 event-relevant starter suggestions + already-added indication |
| `POST /events/:eventId/task-suggestions` | O | `starterKeys` (selected stable keys) | 200 added/existing tasks; no duplicates |

Create task request (event ID is in the path):

```json
{
  "title": "Confirm caterer",
  "assigneeUserId": "000000000000000000000002",
  "dueDate": "2027-02-01",
  "priority": "high",
  "status": "todo"
}
```

Response (201):

```json
{
  "data": {
    "id": "00000000000000000000000b",
    "eventId": "000000000000000000000004",
    "title": "Confirm caterer",
    "assigneeUserId": "000000000000000000000002",
    "assigneeName": "Rahul Sharma",
    "assigneeIsFormerMember": false,
    "dueDate": "2027-02-01",
    "priority": "high",
    "status": "todo"
  }
}
```

Statuses `todo`, `inProgress`, `completed`; priorities `low`, `medium`, `high`. Proposed defaults: `todo`, `medium`. No root-level task creation, move/copy API or reassignment of event. Recreate manually in the desired active event. New assignee must be an active member; removing a member preserves existing assignee reference/name and task status; updating status does not require clearing former assignee. No automatic deadline change when event date changes. Archive parent preserves every task and prevents task writes, including deletion; active dashboard excludes those tasks. Suggestions deduplicate per event, not per wedding. Explicit task removal is permitted by the current Planning PRD; no cascade from event archival. Intentional re-add of a deleted starter is a small UI/data lifecycle decision, not automatic.

## 6. Expenses and budget

Collections: `expenses`, embedded wedding budget/categories, activity logs.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /expenses` | O | `category?`, `eventId?`, `vendorId?`, `from?`, `to?`, pagination | 200 expenses |
| `POST /expenses` | O | `title`, `amountMinor`, `category`, `expenseDate`, `eventId?`, `vendorId?`, `notes?` | 201 expense |
| `GET /expenses/:expenseId` | O | — | 200 expense |
| `PATCH /expenses/:expenseId` | O | Editable fields | 200 expense |
| `DELETE /expenses/:expenseId` | O | — | 204 explicit removal; activity retained |
| `GET /expenses/summary` | O | `from?`, `to?`, `category?`, `eventId?` | 200 total and breakdown for scope; separate overall budget usage |
| `GET /budget` | O | — | 200 optional budget and overall totals |
| `PATCH /budget` | A | `budgetMinor` (positive integer or null to unset) | 200 budget and totals |
| `GET /expense-categories` | O | — | 200 predefined/custom labels |
| `POST /expense-categories` | O | `name` | 201 category (proposal: dedupe normalized label) |

Create expense:

```json
{
  "title": "Catering advance",
  "amountMinor": 5000000,
  "category": "Catering",
  "expenseDate": "2027-01-15",
  "eventId": "000000000000000000000004",
  "notes": "Advance recorded against final invoice"
}
```

`5000000` paise = ₹50,000. Amount must be positive and within safe integer limits. Reject foreign event/vendor references. Expense may have neither reference. A vendor's agreed cost is informational; it never automatically creates an expense. Archive event retains its expense references and all wedding-wide totals. Removing vendor must preserve expense history; retain safe historical label/reference or unlink as the approved lifecycle permits. Proposed: do not create a new active association to an archived event; existing expenses remain editable and linked. Explicit expense removal remains permitted by PRD, distinct from event archival. Budget is optional; remaining = budget − actual total, negative if overspent. No payer or contribution fields, payment scheduling or per-event budgets. Budget setting follows the admin-only settings boundary; ordinary expense recording is shared. CSV export is D-02 pending; no committed route until approved.

## 7. Vendors and discovery

Collection: `vendors`. Google Places API (New) is called server-side; no persistent raw search-result collection.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /vendors` | O | `q?`, `category?`, `bookingStatus?`, `eventId?`, pagination | 200 saved vendors |
| `POST /vendors` | O | `name`, `category`, optional contact fields, `eventIds?`, `agreedCostMinor?`, `bookingStatus?`, `notes?` | 201 manual vendor |
| `GET /vendors/:vendorId` | O | — | 200 saved vendor |
| `PATCH /vendors/:vendorId` | O | Editable contact/status/event fields | 200 vendor |
| `DELETE /vendors/:vendorId` | O | — | 204 remove vendor, preserve financial history |
| `POST /vendors/discover` | O | `location`, `category?`, `query?`, `pageToken?` | 200 available provider results and attribution, saved indicator |
| `POST /vendors/discover/save` | O | `googlePlaceId`, permitted/organizer-entered vendor fields | 201 saved vendor; existing save returns existing record |

Example manual vendor:

```json
{
  "name": "Example Caterers",
  "category": "Catering",
  "eventIds": ["000000000000000000000004"],
  "agreedCostMinor": 15000000,
  "bookingStatus": "considering"
}
```

`bookingStatus` proposed enum `considering`, `booked` from database design (labels pending). Validate all event references within wedding; do not erase history on event archive. Save provider ID at most once per wedding. Search on explicit submission, with bounded results, rate/quota controls and required attribution. Return only available/authorized provider fields; do not invent ratings, phone or address. Do not persist raw results or restricted fields; provider-specific storage terms to be checked before implementation. Provider outage/quotas do not block manual contacts. No bookings/payments through MMM.

## 8. Activity history

Collection: `activityLogs`. Capture meaningful successful changes even before history UI ships. Only organizer reads are exposed.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /activity` | O | `module?`, `actorUserId?`, `from?`, `to?`, pagination | 200 newest-first safe log entries |

Example result item: `id`, `actorName`, `actorRole`, `action`, `module`, `entityId`, `description`, `createdAt`. Actor identity/role at action time, not current role. Never expose raw tokens, hashes, personal contact dumps or arbitrary request bodies. No create/edit/delete/undo endpoint. Preserve history on explicit task/vendor/expense removal and event archival; a removed actor is still recognizable. An archived wedding is inaccessible under current logical removal policy.

## 9. Guests and standard CSV import

Collections: `guests`, `guestInvitations`, `guestSessions`, `rsvpResponses`; activity. One named primary guest may represent a family. Maximum attendance = `1 + allowedCompanions`.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /guests` | O | `q?`, `side?`, `group?`, `eventId?`, `rsvpStatus?`, pagination | 200 filtered guests |
| `POST /guests` | O | `primaryName`, `allowedCompanions?`, `email?`, `phone?`, `side?`, `group?`, `eventIds?`, `notes?` | 201 guest; draft allowed |
| `GET /guests/:guestId` | O | — | 200 organizer-safe guest detail |
| `PATCH /guests/:guestId` | O | Editable fields including allowed companions and explicit `eventIds` | 200 updated guest |
| `DELETE /guests/:guestId` | O | — | 204 remove/restrict guest, revoke access and exclude active attendance |
| `POST /guests/event-assignments` | O | `guestIds`, `eventIds`, proposed `mode` (`add`/`remove`) | 200 bounded per-guest outcome |
| `GET /guests/import/template` | O | — | 200 CSV template |
| `POST /guests/import/preview` | O | Multipart CSV upload | 200 normalized preview, errors, duplicate warnings |
| `POST /guests/import/confirm` | O | Selected normalized valid rows + proposed signed preview proof | 200 created row outcomes; no invitations sent |

Create family:

```json
{
  "primaryName": "Sharma Family",
  "allowedCompanions": 3,
  "side": "groom",
  "group": "Relatives",
  "eventIds": ["000000000000000000000004"]
}
```

Return safe guest fields and `allowedHeadcount:4` (derived). Contact values optional and not unique. `side`: `bride`, `groom`, `sharedOther`. Group never grants event access. An empty event assignment is a draft, not invite eligible. Select all resolves to an explicit list of current active event IDs; future events not automatically included. Scope removal immediately revokes related guest-site access and invalidates affected RSVP in active totals. Guest removal must also revoke invitation/session access; historical retention remains governed by D-07. Decreasing companion limit flags out-of-range existing responses for organizer resolution; do not silently change counts. Reassignment of a removed event scope does not automatically revive invalidated response history.

### CSV example and safeguards

Proposed standard template (final header labels to confirm):

```csv
primaryName,allowedCompanions,email,phone,side,group,notes
Sharma Family,3,sharma@example.com,,groom,Relatives,
Anita Rao,0,,,bride,Friends,
```

Preview response example:

```json
{
  "data": {
    "previewProof": "<short-lived signed proof of normalized rows and wedding scope>",
    "rows": [
      { "rowNumber": 2, "guest": { "primaryName": "Sharma Family", "allowedCompanions": 3, "email": "sharma@example.com", "side": "groom", "group": "Relatives" }, "errors": [], "warnings": ["POSSIBLE_DUPLICATE"] }
    ],
    "validCount": 1,
    "invalidCount": 0
  }
}
```

Confirm sends selected normalized rows and their row numbers plus `previewProof`. Server checks current wedding and signature/expiry, revalidates fields and checks potential matches against current records before explicit confirmation. Proposed bounded preview proof binds row digests and organizer scope without storing raw CSV or unselected rows. If duplicate state changes, return conflict/updated preview rather than merge/overwrite. Repeated confirm must not silently duplicate accepted rows: client keeps stable confirmation intent; exact durable idempotency strategy to finalize without assuming a new collection (can use bounded import identifiers on created guests if approved). Do not issue link or email on import. Cancel saves nothing. No Google Contacts-specific formats or address-book integration. Missing phone/email does not block valid guest creation. Guest CSV export remains pending D-02.

## 10. Unified wedding website and digital invitations

The wedding website IS the invitation. No separate card, PDF/image generator, card upload or `invitationCards` API/collection. Website configuration embedded in `weddings`; `weddingSlugs`, `guestInvitations` and `guestSessions` support personalized access.

### 10.1 Organizer website configuration

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /website` | O | — | 200 current draft/published configuration, slug and state |
| `GET /website/themes` | O | — | 200 available predefined theme keys/labels for delivered features |
| `GET /website/slug-suggestions` | O | `candidate?` | 200 suggested alternatives and availability |
| `PUT /website/slug` | A | `slug` | 200 reserved slug if not locked |
| `PATCH /website/draft` | A | `themeKey?`, `welcomeMessage?`, `loveStory?`, `accentColor?`, `coverAssetId?`, `imageAssetIds?` | 200 validated draft |
| `GET /website/preview` | O | `guestId?`, `mode?` (`draft`/`published`) | 200 organizer-only authorized preview; guest projection when selected |
| `POST /website/publish` | A | — | 200 publish draft and lock slug atomically |
| `POST /website/unpublish` | A | — | 200 site unavailable to guests; preserve valid invitations |

Suggested slug example `rahul-weds-priya-22feb2027`. Lowercase ASCII letters, numbers and separating hyphens, 3–60 chars; neutral custom option; reserved names denied. UI availability is advisory: reserve uniquely in database, conflict `409 SLUG_TAKEN` with safe alternatives. Lock at first publish or issue, whichever first (publishing is required before new issue); published/shared slugs never reused for another wedding. Date/name/theme changes do not alter locked URL. Only admin configures/publishes. Managers may preview and change their permitted underlying events. Draft changes not guest visible until publish; event data, assignments and RSVP settings remain live. Published site plus current invitation required; no unpublished fallback. Unpublish does not itself revoke tokens; republish restores access for still-valid links only.

### 10.2 Invitation management

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /invitations` | O | `guestId?`, `status?`, pagination | 200 invitation state and share eligibility (no raw token in lists) |
| `POST /guests/:guestId/invitation` | O | — | 201 issue or 200 return current active link; published website and active event assignment required |
| `GET /guests/:guestId/invitation/share` | O | — | 200 personalized link/message and WhatsApp share URL, no automatic send |
| `POST /guests/:guestId/invitation/revoke` | O | — | 204 revoke access immediately on subsequent requests |
| `POST /guests/:guestId/invitation/reissue` | O | — | 201 rotate: revoke old token and issue replacement atomically |

Share response (example; token is intentionally fictional):

```json
{
  "data": {
    "guestId": "00000000000000000000000d",
    "invitationUrl": "https://makemymarriage.com/invite/example-token",
    "message": "Dear Sharma Family, join our wedding celebrations! Please view your personalized invitation: https://makemymarriage.com/invite/example-token",
    "whatsappShareUrl": "https://wa.me/?text=Dear%20Sharma%20Family%2C%20join%20our%20wedding%20celebrations%21%20Please%20view%20your%20personalized%20invitation%3A%20https%3A%2F%2Fmakemymarriage.com%2Finvite%2Fexample-token"
  }
}
```

Only authorized organizer share/issue operations disclose that guest's link; never include other guest tokens in lists, activity logs or notifications. Hash for verification, protected recoverable value if needed to re-share. Block new issue/share/send while unpublished or with no active assigned event; revoke is allowed even while unpublished. Reissue invalidates old sessions; forwarding grants the same permissions/RSVP identity to the recipient. No proof of actual WhatsApp recipient or delivery; UI opens prefilled WhatsApp, user selects recipient, phone not required. No WhatsApp Business API.

### 10.3 Guest-facing access

Browser routes are intentionally distinct from JSON endpoints:

| Route | Behavior |
|---|---|
| `GET /invite/:token` | Validate token, wedding, active assigned events, publication; establish scoped guest session and redirect to clean `/w/:slug`; invalid returns generic message |
| `GET /w/:slug` | Render personalized published site only with matching current guest session (or controlled organizer preview) |
| `GET /api/guest/weddings/:slug` | G — current published guest DTO, only invited events and safe common content |
| `PUT /api/guest/weddings/:slug/events/:eventId/rsvp` | G — own response for assigned event; see next section |

Opaque guest session is separate from organizer JWT and supports multiple wedding contexts in one browser. Never treat a slug or a provided guest ID as identity. Valid link opening may set session but must not consume the link, record RSVP or prove recipient identity. Invalid/revoked/unpublished/unauthorized requests return generic denial without wedding name, private metadata or excluded-event hints. No public indexing or private social previews. Guest invitation expiry/reissue/session duration remains D-12; wedding date alone never expires access.

Guest projection example (no uninvited-event totals, organizer notes, guest list or admin URLs):

```json
{
  "data": {
    "slug": "rahul-weds-priya-22feb2027",
    "coupleNames": ["Rahul", "Priya"],
    "welcomeMessage": "Join our celebrations",
    "themeKey": "default",
    "guestName": "Sharma Family",
    "allowedHeadcount": 4,
    "rsvpEnabled": true,
    "events": [
      {
        "id": "000000000000000000000004",
        "name": "Sangeet",
        "startAt": "2027-02-21T13:30:00Z",
        "timezone": "Asia/Kolkata",
        "venueName": "Celebration Hall",
        "rsvp": { "state": "pending" }
      }
    ]
  }
}
```

`default` is an illustrative key, final themes D-10. Include cover/venue directions/livestream/album entry only when safe and available. Common wedding content must not disclose private events. Archived/removed assignments vanish from guest DTO and all related direct API/media access. A shared QR album is a narrow separate capability, not general site access.

## 11. RSVP and attendance

Collections: `rsvpResponses`, `guests`, embedded `guestSettings`, notifications. RSVP enabled by default. Pending means unanswered, not a submitted response.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /guest-settings` | O | — | 200 RSVP and reminder settings |
| `PATCH /guest-settings` | A | `rsvpEnabled?`, `eventRemindersEnabled?`, `rsvpRemindersEnabled?` | 200 settings/effective state |
| `GET /rsvp` | O | `eventId?`, `guestId?`, `state?`, pagination | 200 current responses/pending records, only enabled active view |
| `GET /rsvp/summary` | O | `eventId?` | 200 per-event response counts and estimated attendance when enabled |
| `PUT /guests/:guestId/events/:eventId/rsvp` | O | `response`, `attendeeCount` | 200 record/update verbal response |
| `PUT /guest/weddings/:slug/events/:eventId/rsvp` | G | `response`, `attendeeCount` | 200 own event response; identity from guest session |

Request:

```json
{
  "response": "attending",
  "attendeeCount": 3
}
```

For attending, integer count `1..allowedHeadcount`; `notAttending` requires count 0. Use one response per guest/event, updated on resubmission, not additive. Example response DTO: `{ "data": { "eventId": "000000000000000000000004", "response": "attending", "attendeeCount": 3, "source": "guest" } }`. Guest endpoint verifies published site; database design also calls for current publication check on new responses, so this baseline conservatively requires publication for organizer recording too (confirm if verbal RSVP should be allowed before publishing). Organizer records source `organizer` and actor from session. Decline/nonresponse does not remove invitation. When RSVP disabled, retain history privately, no new submissions, no RSVP reminders or active metrics; existing responses resume as applicable when re-enabled. Event reminders remain independent. Archive/unassignment removes response from active counts, keeps history. No guest visibility of other responses or group totals.

## 12. Email delivery, reminders and notifications

Collections: `emailDeliveries`, `notifications`, guest invitation/RSVP records. Resend handles email delivery; MMM tracks each recipient independently. All actions are manually initiated by authorized organizers except account/organizer lifecycle emails and in-app notification creation. No scheduled worker, message queue or automatic next-day send.

### 12.1 Email and reminders

| Method and path | Access | Input | Result |
|---|---|---|---|
| `POST /emails/preview` | O | `kind`, `guestIds`, `eventIds?` | 200 eligible/ineligible recipient preview and available quota indication |
| `POST /emails/send` | O | `operationId`, `kind`, `guestIds`, `eventIds?` | 200/202 bounded send operation results per recipient |
| `GET /email-deliveries` | O | `kind?`, `status?`, `guestId?`, `operationId?`, pagination | 200 delivery statuses |
| `POST /email-deliveries/retry` | O | `deliveryIds`, `operationId` | 200/202 eligible pending or safely retryable failed attempts |
| `POST /webhooks/resend` | W | Provider-signed raw payload | 200/204 processed or already processed; reject bad signatures |

For these organizer routes, `kind` is one of `guestInvite`, `eventReminder`, `rsvpReminder`. Auth verification/recovery and organizer invitations use their dedicated routes, not a generic send-any-email API. Recipients and addresses come from guest records, not arbitrary addresses in request. Explicit select-all in UI resolves to eligible guest IDs using the organizer's current filters; server revalidates a bounded batch. Preview never sends. Event reminders target current assignments for specified active events; RSVP reminders target unanswered event responses only if RSVP and RSVP reminders enabled. Wedding must be active and website published for guest sending/sharing; verify the guest has at least one relevant active event, current invitation, valid email and settings before submission. Render only eligible events per recipient. Missing email/invalid recipient is reported, never silently treated as sent.

Example send request:

```json
{
  "operationId": "example-send-01",
  "kind": "guestInvite",
  "guestIds": ["00000000000000000000000d", "000000000000000000000010"]
}
```

Example partial outcome:

```json
{
  "data": {
    "operationId": "example-send-01",
    "results": [
      { "guestId": "00000000000000000000000d", "deliveryId": "000000000000000000000020", "status": "sent" },
      { "guestId": "000000000000000000000010", "status": "ineligible", "reason": "MISSING_EMAIL" }
    ],
    "summary": { "sent": 1, "ineligible": 1 }
  }
}
```

`ineligible` is a preview/operation result, not a persisted `emailDeliveries.status`. Stored states: `pending`, `submitting`, `sent` (provider accepted), `delivered`, `failed`, `bounced`, `uncertain`. A 200 batch response can contain failures. Use stable operation/recipient dedupe keys and provider idempotency keys; reserve delivery records before sending. If provider times out after submission, mark uncertain and reconcile provider outcome or replay only with valid idempotency guarantees; never blindly retry uncertain or delivered messages. Repeating the same operation resumes/returns its existing status instead of sending duplicates. Explicit intentional resend is a new operation with UI confirmation, not retry of a previously successful attempt. For large lists, use manageable bounded batches and persist progress. Earlier discussion used up to 100 separate emails per Resend batch; exact current plan limits must be verified at implementation. Never promise sending 250 messages on insufficient quota. Quota exhaustion leaves unsent records pending, with manual retry only. Reserve account email capacity; all weddings share service limits. Before retry, recheck publication, settings, guest scope, email and eligibility; stale pending attempts must not send outdated information. Verify webhook signature against raw body, dedupe and tolerate replay/out-of-order events; do not downgrade confirmed state on an older submission event. No raw message bodies or secret links in delivery logs. Email acceptance is not proof of delivery, reading or RSVP. Previously delivered messages cannot be recalled.

### 12.2 Organizer notifications

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /notifications` | O | `unreadOnly?`, pagination | 200 current user's notifications + unread count |
| `POST /notifications/:notificationId/read` | O | — | 200 mark own notification read idempotently |

Event types: `taskAssigned`, `rsvpReceived`, `organizerJoined`, `eventUpdated`. Generate in relevant business services, not by public create-notification endpoints. Deduplicate logical action + recipient; do not retroactively notify historical changes unless D-14 approves it. Read scope includes current membership and recipient ID. On opening a target, recheck current authorization and resource state; removed/archived target shows neutral unavailable message. No guest internal-planning notifications, push, SMS, WebSocket or unnecessary per-photo notification. Normal page load/lightweight refresh suffices.

## 13. Livestreaming

Lives on the event document; no standalone streaming collection, service or video uploads.

| Method and path | Access | Input | Result |
|---|---|---|---|
| `PUT /events/:eventId/livestream` | O | `youtubeUrl` | 200 configured stream metadata |
| `DELETE /events/:eventId/livestream` | O | — | 204 remove stream configuration |

Accept only supported YouTube video/live URLs, parse and validate the video identifier, construct the embed server-side. No arbitrary iframe or HTML. Active same-wedding event required; archived history read-only. Guest DTO from §10 includes stream only for the invited active event; no separate public stream discovery endpoint. Replacement/removal updates guest content without rotating invitations. If private, ended, unavailable or embedding-disabled, show neutral fallback; link only when the viewer is authorized. MMM cannot enforce external YouTube visibility or prevent forwarding an external URL.

## 14. Media uploads and protected reads

Collection: `mediaAssets`. Private S3 objects; actual bytes stay outside MongoDB. These APIs apply to wedding covers, event covers, website images and gallery photographs. No invitation-card/PDF media purpose. For `eventCover`, verify JPEG/JPG or PNG input up to 5 MB. Convert to WebP within 1600 × 900 px preserving aspect ratio, verify stored size ≤1 MB and reject failures before attachment. PATCH the event with a verified same-event `coverAssetId` to replace, or `null` to remove. Guard against stale replacement, retain the prior cover on failure and clean up unreferenced assets after commit. The fallback is bundled ceremony-specific SVG artwork. Other media limits, original retention and bulk downloads remain under D-09.

### 14.1 Upload flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as MMM API
    participant S as Private S3
    B->>A: Initiate upload (scope + file metadata)
    A->>A: Validate permission and limits
    A-->>B: Asset ID + short-lived upload grant
    B->>S: Upload directly to staging key
    B->>A: Complete upload (asset ID)
    A->>A: Recheck current permission and verify actual bytes
    A->>S: Finalize verified immutable object
    A-->>B: Ready asset / visible gallery photo or safe failure
```

| Method and path | Access | Input | Result |
|---|---|---|---|
| `POST /media/uploads` | O (purpose-specific) | `purpose`, `scopeId?`, `files` metadata list | 201 per-file asset IDs and temporary upload grants |
| `POST /media/uploads/:assetId/complete` | Same authorized organizer | — | 200 verified ready asset or validation/conflict error |
| `GET /media/:assetId` | O | `variant?` | 200 protected content or authorized short-lived read access |
| `DELETE /media/:assetId` | O (purpose-specific) | — | 204 hide/remove unneeded asset, retain required metadata and references |

Guest and QR gallery uploads use scoped routes in §15, not general organizer media routes. Admin only for wedding/website image management; admin or manager for event cover and gallery. `scopeId` is an active event/album ID when applicable; wedding scope derived from membership. Attach verified cover/image via corresponding wedding/event/website update after upload. An asset referenced by published or retained content cannot be silently removed; reject incompatible removal until references are explicitly resolved. Moderated gallery photos use the photo action in §15 rather than deleting the object directly.

Initiate request example:

```json
{
  "purpose": "eventCover",
  "scopeId": "000000000000000000000004",
  "files": [
    { "clientFileId": "cover-1", "originalName": "sangeet.jpg", "contentType": "image/jpeg", "sizeBytes": 1450000 }
  ]
}
```

Example upload grant:

```json
{
  "data": [
    {
      "clientFileId": "cover-1",
      "assetId": "000000000000000000000023",
      "upload": {
        "method": "POST",
        "url": "https://example.invalid/private-upload",
        "fields": { "key": "<server-generated staging key>", "policy": "<temporary signed policy>" },
        "expiresAt": "2027-01-10T10:10:00Z"
      },
      "state": "pending"
    }
  ]
}
```

Presigned POST example is illustrative, not an actual upload URL; SDK details to finalize. Server assigns staging and final keys, binds expected file/size and verifies actual content (not MIME/extension alone). Finalize immutable verified bytes, never expose staging data or allow repeated staging upload to overwrite a ready object. Use current permission check before finalizing metadata; gallery completion creates at most one `photos` record per asset and makes verified upload immediately visible. Repeated completion returns existing authorized result, not another photo. If verification, quota or scope fails, reject/restrict and clean up pending bytes through approved maintenance/lifecycle policy. Do not mark ready on a client claim alone. Keep per-file progress/result; retry failed files without reuploading completed ones. Avoid leaking raw object keys, credentials or URLs in logs. Enforce bounded files and actual sizes before visibility.

### 14.2 Media authorization and revocation

For organizer media, check current role, wedding, asset state and scope. Guest/QR media reads use dedicated scopes and only ready/visible assets. Private reads requiring immediate revocation use authorization-checked streaming/proxy endpoints, not a reusable direct URL. A previously granted presigned read URL can remain usable until its expiry; where acceptable, use short-lived access only and document this limitation. Previously downloaded or saved pixels cannot be recalled. Never publicly cache private assets. Thumbnail/optimized view access is not an app download grant; users can still save displayed image pixels or screenshots. Full-resolution download and album archive endpoints have separate permission checks. No arbitrary URL or S3 key fetch endpoint.

## 15. Gallery, albums, QR links and photo permissions

Collections: `albums`, `photos`, `albumUploadLinks`, `mediaAssets`; embedded `gallerySettings`. An event's default album is created once for every active event, including existing events when gallery ships. Custom albums may be event-associated or general. Default albums inherit event access. Custom event albums still require event permission on normal invitation-site access. General albums are explicitly guest-scoped or organizer-only. A shared album QR is a deliberate separate capability granting view/upload to exactly one album, with no invitation identity or app download permission.

### 15.1 Organizer gallery APIs

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /gallery/settings` | O | — | 200 wedding gallery controls |
| `PATCH /gallery/settings` | O | `guestViewEnabled?`, `guestUploadEnabled?` | 200 controls (gallery-specific management, not wedding-wide admin settings) |
| `GET /albums` | O | `eventId?`, `status?`, pagination | 200 album list and scoped photo counts |
| `POST /albums` | O | `name`, `eventId?`, `accessScope`, `allowedGuestIds?`, `guestViewEnabled?`, `guestUploadEnabled?` | 201 custom album |
| `GET /albums/:albumId` | O | — | 200 album metadata/settings |
| `PATCH /albums/:albumId` | O | Editable album name, custom scope/guest list and view/upload flags | 200 updated album |
| `POST /albums/:albumId/archive` | O | `confirm:true` | 200 archived album, photos retained, all guest/QR access blocked |
| `GET /albums/:albumId/photos` | O | `cursor?`, `limit?` | 200 photo DTOs and scoped count |
| `POST /albums/:albumId/photos/:photoId/remove` | O | — | 204 hide/remove photo, retain approved metadata |
| `PUT /albums/:albumId/download-approvals` | O | `guestIds` (replacement list) | 200 explicit approved guest IDs |
| `GET /albums/:albumId/photos/:photoId/download` | O | — | 200 protected original/approved downloadable version |
| `GET /albums/:albumId/download` | O | — | 200 bounded authorized album archive, or clear size/availability failure |

Create album:

```json
{
  "name": "Family Memories",
  "accessScope": "explicitGuests",
  "allowedGuestIds": ["00000000000000000000000d"],
  "guestViewEnabled": true,
  "guestUploadEnabled": true
}
```

`accessScope`: `event`, `explicitGuests`, `organizersOnly`. Event scope requires event ID; explicit guest scope validates all guest IDs. Default albums cannot be duplicated or reassigned to another event; do not expose an organizer backfill endpoint. Update custom scope only with valid current references and recheck resulting access. Guest download approval is explicit per guest/album, never granted by mere view/upload permission. A guest who loses invitation or album scope loses download even if approval list still includes them. Proposed: gallery-specific controls remain admin/manager-managed per V0.5; general wedding settings remain admin-only. Archived event/album blocks guest reads, QR and new uploads. Organizer may inspect retained authorized history; exact recovery/purge workflow remains open. Gallery count reflects visible photos, not inaccessible albums or pending uploads. For full album downloads, avoid background jobs and enforce bounded archive size/runtime; if too large, provide individual downloads/clear error, exact policy D-09.

### 15.2 Shared album QR management

| Method and path | Access | Input | Result |
|---|---|---|---|
| `POST /albums/:albumId/share-link` | O | — | 201 active share link, or return existing active link |
| `GET /albums/:albumId/share-link` | O | — | 200 active link/state for printable QR; no token in general lists |
| `POST /albums/:albumId/share-link/revoke` | O | — | 204 disable token immediately on subsequent access |
| `POST /albums/:albumId/share-link/rotate` | O | — | 201 new token, old token revoked atomically |

Example URL `https://makemymarriage.com/upload/example-album-token`. Existing `/upload/:token` route name is retained; it now supports viewing as well as uploading. The QR image can be rendered client-side from this link; no QR image collection or public listing. Display clear warning to organizer: anyone holding/forwarding link can see the enabled album. One active link per album, hash for validation and protected recoverable value if re-sharing. Allow independently disabling view/upload subject to wedding and album flags. Do not issue link for archived album/event or removed wedding. Revoke/rotate invalidates old capability; recheck at every read/upload completion. QR expiry policy not finalized. Guest download approval still requires guest invitation identity; QR holder cannot claim a guest ID.

### 15.3 Guest and QR APIs

| Method and path | Access | Input | Result |
|---|---|---|---|
| `GET /guest/weddings/:slug/albums` | G | pagination | 200 only currently authorized albums |
| `GET /guest/weddings/:slug/albums/:albumId/photos` | G | pagination | 200 scoped visible photos |
| `GET /guest/weddings/:slug/albums/:albumId/photos/:photoId/view` | G | `variant?` | 200 protected display content |
| `POST /guest/weddings/:slug/albums/:albumId/uploads` | G | `files`, `contributorName?` | 201 bounded per-file upload grants |
| `POST /guest/weddings/:slug/albums/:albumId/uploads/:assetId/complete` | G | `contributorName?` | 200 verified photo, visible immediately |
| `GET /guest/weddings/:slug/albums/:albumId/photos/:photoId/download` | G + explicit approval | — | 200 protected downloadable photo |
| `GET /guest/weddings/:slug/albums/:albumId/download` | G + explicit approval | — | 200 bounded album archive |
| `GET /shared-album` | Q | pagination | 200 only shared album metadata and visible photos, if view enabled |
| `GET /shared-album/photos/:photoId/view` | Q | `variant?` | 200 protected display content |
| `POST /shared-album/uploads` | Q | `files`, `contributorName?` | 201 upload grants for the scoped album only |
| `POST /shared-album/uploads/:assetId/complete` | Q | `contributorName?` | 200 verified photo |

Browser `GET /upload/:token` validates capability, then establishes a scoped short-lived protected QR context and redirects to a clean album page (proposed `/shared-album`). QR context can use a protected cookie referring to the existing `albumUploadLinks` record; no new session collection assumed. Never trust the browser to provide album scope. If supporting multiple QR tabs in the same browser, use explicit non-secret context IDs and separate protected contexts rather than allowing one tab to overwrite another's authorization. Token/credentials must not leak into referer or provider requests. Every action rechecks current link, album, event, wedding and relevant flags. If view disabled but upload enabled, return only minimal safe upload capability, no photo list; if upload disabled, reject initiate and completion. Use generic denial for invalid or unavailable scope. Normal guest-site album APIs require a published website and current invitation. Independently shared QR access is treated separately from website publication in the current design, pending confirmation whether unpublishing also suspends those QR links. No whole-wedding access, other album listing, guest identity/RSVP, event schedule, global counts or download route for QR-only callers. Verified uploads appear immediately; organizers moderate/remove afterward, guests cannot remove. Contributor name is optional display text, not identity proof.

## 16. Error and edge-case checklist

The following is the minimum business behavior to exercise in integration and end-to-end tests. Include two independent weddings, two equal admins, a manager, guests with distinct event assignments and an anonymous QR holder.

| Scenario | Expected API outcome |
|---|---|
| Concurrent wedding create/join for same user | One membership succeeds; other conflicts; no orphan wedding |
| Removed manager uses old JWT | Current membership check denies wedding access |
| Manager tries wedding archive or website publish | 403; no changes |
| Any admin archives wedding with confirmation | Access/sends blocked for all parties; records retained; no dual approval |
| Event has no end time or spans two days | Valid; supplied end must be after start |
| Primary date changes | Existing event dates and locked slug unchanged |
| Event archive with active/completed tasks | Succeeds; task history retained; active task/RSVP counts exclude archived event; expense totals unchanged |
| Task create races event archive | No new active task on archived parent; serialized write guard |
| Task references missing or another wedding's event | Generic 404 or safe validation denial; no data disclosed |
| Task assignee removed | Reference/name and task status preserved; new assignments require current member |
| Starter checklist clicked twice | At most one starter task per event/key; different events allowed |
| Expense lacks event/vendor or exceeds budget | Valid; exact totals, negative remaining shown if overspent |
| Vendor removed | Expenses preserved; manual vendor directory works when Places unavailable |
| Duplicate guest phone/email or CSV rows | Warning, not automatic merge; import only explicitly selected valid rows |
| CSV preview cancelled | No guest records saved, no invitations |
| No invited events | Guest draft allowed, issue/share/send blocked |
| Guest opens guessed slug or another guest's event URL | Generic denial; no names, excluded counts or metadata leakage |
| Guest assignment removed/link revoked | Later protected site/media/RSVP requests denied for affected scope; emailed copies cannot be recalled |
| Site unpublished/republished | All guest-site access and sharing blocked while unpublished; valid links resume on republish |
| Identical slug reserved concurrently | Only one wins; alternatives offered |
| Email scanner opens invitation | No RSVP or token consumption |
| Provider quota/partial delivery failure | Accurate per-recipient state, pending manual continuation, no false success |
| Duplicate or delayed email webhook | Idempotent handling; no downgrade from stale event |
| WhatsApp window opened but not sent | No delivery claim |
| RSVP disabled/re-enabled | No new writes or RSVP reminders while off; prior responses retained privately |
| RSVP repeated or exceeds headcount | Upsert same guest/event or reject invalid count; no duplicate totals |
| Guest declines or never responds | Invitation stays valid |
| Uninvited livestream | URL/embed omitted from every unauthorized payload |
| QR holder attempts another album or app download | Generic denial; QR is album-only, not guest identity |
| Approved guest later loses album/event scope | Download denied on next protected request |
| Upload fails verification or permission revoked mid-flight | No visible photo; safe retry only where still authorized |
| Upload completion repeated | Same photo, not another record |
| Archive event/album with photos | Media retained, guest and QR access blocked |
| Malformed/foreign IDs, oversized request or provider outage | Correct safe status, unrelated functions remain usable |

Additional verification: account token reuse/expiry, OAuth cancellation and account linking, CSRF, webhook authenticity, no JWT or bearer-token logging, private caching/referrer behavior, responsive UI and regression coverage from each PRD. Vitest for validation/service/API integration and Playwright for full organizer and guest journeys.

## 17. Remaining decisions and scope boundaries

These do not change the approved architecture, but must be resolved before the corresponding implementation is released.

| Decision | Current status |
|---|---|
| D-01 creator eligibility | Settled. Any verified account without active membership may create. |
| D-07 wedding lifecycle | Any admin can remove after confirmation; logical archive selected; memberships released, application restoration excluded, permanent purge open |
| D-07 member role safeguards | No zero admins or unilateral partner removal; exact allowed role changes pending |
| D-12 authentication/invitation lifecycle | Organizer sessions and Google linking follow §2.1. Organizer invites expire seven days after issuance. Guest link/session policy remains open. |
| D-02 export | Standard guest CSV import confirmed; guest and expense export not approved |
| D-06 provider limits | Google Places selected; terms, allowed storage, attribution and quota verification pending |
| D-14 email/notifications | Manual sends and honest outcomes confirmed; exact provider quota, retry window and retroactive alerts pending |
| D-09 media | Gallery formats/quotas, originals, archive size and retention pending. Event cover limits are defined in §14 |
| D-10 website | Unified experience, publish-only access confirmed; final themes and customization details pending |
| D-08 QR | Album-only view/upload confirmed; independent QR behavior on website unpublish and expiry policy pending |
| API choices for review | Routes, response conventions, proposed pagination defaults, preview proof/idempotency implementation, vendor status labels, pre-publication organizer RSVP policy and archive read UX |

No root-level task creation, hard-delete event endpoint, invitation card uploads, Google Contacts import, multi-wedding switcher, automatic scheduling, background worker, payments or separate API infrastructure. No new database collection is introduced by this specification. The landing page is acknowledged as the lightweight public entry point; no source document is edited here. API endpoints should be introduced when the corresponding functionality is implemented, not as empty stubs for future features.

### Source alignment

Reviewed the latest available documents in `mmm-business-decisions`: Master PRD 1.6, Foundation 1.4, Planning 1.4, Guests 1.5, Experience 1.3, Memories 1.3, System Architecture 1.2 and Database Design 1.3 (22 collections). The API design uses their current functional requirements, decision register and collection fields, not superseded historical notes. Also incorporates the subsequent landing-page discussion. The endpoint names, request/response envelopes and DTO projections are proposed contracts for review, not copied from existing implementation. Relevant requirement groups: AUTH/WED/ORG/EVT/DASH (sections 2–4), TASK/EXP/VND/DISC/LOG (5–8), GST (9), INV/WEB (10), RSVP (11), NOT (12), LIVE (13), GAL (14–15). No PRD, architecture or database file is modified. Provider limits have not been independently re-verified in this design; do so before enabling live integrations. No API or application code has been generated.

# Make My Marriage — PRD V0.1: Platform Foundation

| Field | Value |
|---|---|
| Product release | V0.1 |
| Document revision | 1.4 — business decision alignment |
| Status | Draft for product-owner review |
| Updated | 5 December 2026 |
| Parent | [Master PRD](MASTER-PRD.md) |
| Dependencies | None; shared architecture must anticipate V0.2–V0.5 |

## Contents

[Release objective and scope](#1-release-objective-and-scope) · [Key user flows](#2-key-user-flows) · [Functional requirements](#3-functional-requirements) · [Permissions and business rules](#4-permissions-and-business-rules) · [Edge cases](#5-edge-cases) · [Acceptance criteria](#6-acceptance-criteria) · [Decisions to review](#7-decisions-to-review) · [Quality and release gate](#8-quality-and-release-gate)

**Decision baseline:** See [Master PRD](MASTER-PRD.md#11-decision-register) for confirmed December 2026 rules. Prior proposed rules are superseded by this revision; historical revision notes are retained for traceability.

## 1. Release objective and scope

Enable couples and family members to securely create or join one wedding, collaborate with fixed organizer roles, create ceremonies and see a basic planning overview.

**In scope:** Authentication, wedding management (creation, joining, guided onboarding and settings), organizer management, dashboard, event management. Establish meaningful activity recording now; its dedicated interface ships in V0.2. Create stable event identities for mandatory event-specific tasks in V0.2 and later guest-specific authorization, but no guest portal or invitation delivery yet.

**Out of scope:** Multi-wedding membership, wedding selection/switching and multi-wedding dashboards for a single account. Tasks, expenses, vendors, guest records/invitations/RSVP, notification center, themed website, livestreams, gallery and activity history UI. Organizer invitation and recovery emails are required for foundation workflows.

**Actors:** Account applicant, authenticated user, wedding admin, wedding manager. Guests have no foundation dashboard access. All listed functional requirements are Must unless marked proposed.

## 2. Key user flows

- **Create wedding:** Register without an existing wedding → create wedding → enter details → skip or complete optional steps → dashboard

  If something goes wrong: Invalid data keeps the form open with feedback; an existing wedding membership prevents creating a second wedding.
- **Join as organizer:** Open emailed invite → sign in/register → validate invitation and email → accept → wedding dashboard

  If something goes wrong: Expired, revoked or wrong-account invite: deny acceptance and offer appropriate guidance without changing existing membership.
- **Return to wedding:** Sign in → open the wedding dashboard directly, with the correct organizer permissions. No wedding selection screen.

  If something goes wrong: Removed membership: deny access to the former wedding and show an appropriate no-access/onboarding screen.
- **Add event:** Open Events → create → enter fields → validate/save → show event in list/dashboard

  If something goes wrong: Invalid times or failed save: no misleading confirmation.


### Example: the organizer experience

Priya registers, creates a wedding for herself and Rahul, and invites Rahul as an equal admin and her mother as a manager. The mother can add a Haldi event, but cannot change wedding settings. Priya cannot create a second wedding. Like Rahul, she may leave while another eligible admin remains, then accept a valid invitation separately. Another couple can create their own independent wedding using separate accounts; neither family can access the other’s planning data. The dashboard might show **42 days to go**, **3 events**, and the next ceremony. It does not yet show expenses, guests or photos.

## 3. Functional requirements

### AUTH — Authentication and account lifecycle

**User story:** As a couple or family organizer, I want to access my own account securely so I can create or participate in a wedding.

- **FR-AUTH-001** — Register with full name, unique email and password; validate input and prevent duplicate accounts.
- **FR-AUTH-002** — Sign in using email/password or Google Sign-In, sign out and handle cancelled/failed sign-ins.
- **FR-AUTH-003** — Request password recovery and reset using a valid time-limited recovery process; show a generic recovery acknowledgement.
- **FR-AUTH-004** — On successful authentication, route directly to the user’s wedding dashboard if they belong to one, or to invitation acceptance or onboarding if they do not. Verified accounts may remain without a wedding indefinitely. Registration alone grants no wedding access.

| Input | Rule |
|---|---|
| Name | Required for organizer identity. |
| Email | Required, valid and unique after normalization. |
| Password | Required for password registration; enforce approved security policy, never expose stored credentials. |
| Google identity | Associate with the correct account securely; do not silently merge unrelated identities. |

### WED — Wedding management and onboarding

**User story:** As an organizer, I want to create or join my wedding and manage it through one dashboard, without selecting or switching weddings.

- **FR-WED-001** — Create a wedding with couple names and primary wedding date; set a wedding title/name, optional description, cover and wedding location. Creator becomes first admin. D-01 permits any registered, verified account with no active wedding membership to create. Repeated or concurrent requests must not bypass this limit.
- **FR-WED-002** — Provide a short guided onboarding: basic wedding details → optional appearance/cover → invite partner → invite managers → dashboard. On step one, show **Join a wedding** before the creation fields, highlight pending invitations for the verified email and let the user wait without creating anything. Accepting bypasses all creation steps. Nonessential steps are skippable and can be completed later.
- **FR-WED-003** — Allow each registered user to belong to at most one wedding, with one organizer role. Open their dashboard directly after login; no wedding list, selector or switcher. Support independent weddings for different families and never expose another wedding’s data.
- **FR-WED-004** — Allow admins to update wedding details/settings. Managers may view details but not modify wedding-level settings.
- **FR-WED-005** — Retain data beyond wedding date. Any admin may delete the wedding after confirmation, not managers; no dual approval. Implement logical removal with access/sends blocked and records retained. Release current memberships while retaining historical references. Explain before removal that users cannot access or restore the data. Permanent purge policy remains open.

| Field | Rule |
|---|---|
| Couple names | Required, non-empty; displayed throughout the wedding dashboard. |
| Primary wedding date | Required valid date; multiple event dates may differ. |
| Wedding title | Editable display name; can default from couple names (proposed). |
| Wedding location | Optional initially; used later to default vendor discovery location. |
| Cover image, description | Optional. Validate image if supplied; storage details belong in system design. |
| Wedding identity | Unique internal identity; public-facing slug/access handled in V0.3/V0.4. |

### ORG — Organizer management and permissions

**User story:** As a partner, I want my partner to have equal ownership and trusted family members to help with planning without changing administrative settings.

- **FR-ORG-001** — Support multiple admins and managers per wedding, with one organizer role per registered user in their wedding. The invited second partner has equal admin permissions.
- **FR-ORG-002** — Admin can invite organizers by email with an invitation valid for seven days from issuance and assign the permitted role; show pending and accepted invitations/memberships.
- **FR-ORG-003** — Existing users accept invitations through their matching account; new users register then accept. Handle duplicates and invalid/expired invites. List pending invitations for the verified email regardless of membership. Accept only a valid admin-issued invitation with its assigned role. Reject self-invitations. Joining codes and public wedding discovery are excluded. Repeated or concurrent acceptances must not bypass the one-wedding limit.
- **FR-ORG-004** — Admin can manage manager membership; managers cannot invite/remove members or change roles. Enforce no-zero-admin and equal-partner safeguards. Role/ownership changes follow D-07.
- **FR-ORG-005** — A removed or unauthorized member must lose wedding access on subsequent requests; role updates apply to all protected actions.

**Incoming organizer invitations.** Admins and managers open Account Settings from the profile menu and choose **Join another wedding**. Wedding Settings remains a separate admin-managed area. Onboarding, email links and Account Settings use the same acceptance flow.

| Current membership | Available action |
|---|---|
| None | Join directly with the invited role. |
| Sole organizer (Admin) | Cannot leave. Explicitly confirm **Remove wedding** to depart. With planning data, show affected records and require stronger destructive confirmation. |
| Admin with another current Admin in this wedding | May leave. The same rule applies to the original creator. |
| Only Admin with other organizers | Leave is blocked. To preserve the wedding, another organizer must first become an Admin. Also offer the separate **Remove wedding** flow, which ends everyone’s access and requires no promotion or partner co-approval. |
| Manager | May leave. The wedding remains intact. |
| Already in invited wedding | Show existing membership, preserving the current role. |

Validate the pending invitation before offering departure guidance. A member may view a different wedding’s invitation, but acceptance is blocked while their current membership exists. Leave and Remove wedding are independently available without an invitation. Leaving removes only the caller’s membership and access. Preserve wedding data, historical references and activity logs. Confirmed admin removal logically removes the wedding, revokes everyone’s access and releases all active memberships.

After departure, return to the pending invitation when applicable. Require a separate confirmation to accept and recheck invitation validity and current membership. If acceptance fails, is cancelled, or the invite expires or is revoked, the verified account remains without a membership and can wait or create a wedding if eligible. Never restore the former membership or wedding automatically. Rejoining an existing wedding requires a new valid invitation.

### EVT — Event management

**User story:** As an organizer, I want to create and maintain all wedding ceremonies, including custom ones, so the family has one schedule.

- **FR-EVT-001** — Admins/managers create, edit, list and archive events in their wedding. Support custom names and optional ceremony shortcuts; no hard-delete event operation.
- **FR-EVT-002** — Capture the approved event fields; validate times, dates and optional links.
- **FR-EVT-003** — Display events chronologically with venue and timing information where available; group by date and filter by Upcoming, Ongoing, Completed or Archived. Today labels upcoming events starting later on the event’s local date.
- **FR-EVT-004** — Events are private by default. Later guest access must be based on explicit event assignment in V0.3; no public event endpoint is needed in V0.1.
- **FR-EVT-005** — Confirm event archival; linked records remain intact. Archive is allowed with incomplete or completed tasks. Reject task mutations against archived events and hide archived event from active schedules; no orphaning. V0.1 does not implement tasks.

- **FR-EVT-006** — At the scheduled start the event becomes Ongoing automatically. Only an admin or manager choosing **End event** completes it. Show a completion reminder only while Ongoing and strictly more than 24 hours past start, regardless of optional end time. Reopen a Completed event to its time-derived state. Archived events remain read-only. Completion leaves tasks, permitted guest access and authorized photo uploads intact.

| Field | Required? | Validation/behavior |
|---|---|---|
| Event name | Yes | Non-empty; custom names allowed. |
| Date | Yes | Valid date; may precede or follow primary wedding date. |
| Start time | Yes | Valid local event time. |
| End date/time | No | Optional; when supplied must be after start, may span multiple days; no maximum duration rule. |
| Venue name/address | No | Text; show missing venue gracefully. |
| Google Maps link | No | Valid safe URL; optional directions. |
| Description, dress code | No | Plain or safely rendered text. |
| Event cover photo | No | One private cover. Accept JPEG/JPG or PNG up to 5 MB. Convert to WebP within 1600 × 900 px, preserving aspect ratio, and at most 1 MB stored. Support replacement and removal, with bundled ceremony-specific SVG artwork when absent. |

### DASH — Dashboard

**User story:** As an organizer, I want to understand the current state of my wedding at a glance.

- **FR-DASH-001** — Show the wedding identity, primary date/countdown and non-archived event count (including Completed). Handle today and completed dates without negative countdown displays.
- **FR-DASH-002** — Show only future, non-completed, non-archived events ordered by date/time and navigation to event management; provide a useful empty state if none exist.
- **FR-DASH-003** — Use a modern, responsive dashboard layout with overview, events, organizers (authorized) and settings (authorized). No wedding switcher or selection page. Do not show fake metrics from unreleased modules.
- **FR-DASH-004** — Ensure all dashboard data is scoped to the organizer’s own wedding. Later releases extend dashboard cards only with their available metrics.

### Shared activity foundation

- **FR-LOG-001** — Capture successful meaningful create/update/delete and membership/invitation actions for supported V0.1 records, including actor, wedding, action, entity, safe description and timestamp. No end-user editing. Activity UI is V0.2.

## 4. Permissions and business rules

Use Master PRD matrix. Admins manage wedding/settings/membership and may logically delete a wedding after confirmation without partner approval. Admins/managers manage active events and may archive them. Existing partner membership removal and last-admin safeguards remain. Guests cannot access organizer tools.

- A registered account can belong to at most one wedding; no second creation, second membership or automatic transfer is permitted while it belongs to a wedding. Multiple independent weddings are supported using separate accounts.
- Invitations confer membership only after valid acceptance; invitation link sharing cannot automatically grant a different account organizer access.
- Every protected action must verify current membership, role and record/wedding association on the server.
- Avoid double creation due to repeated submission; successful mutations must be reflected consistently in lists, summaries and audit records.

## 5. Edge cases

- **Duplicate registration / Google identity conflict:** No duplicate account or unsafe account merge; give sign-in/recovery guidance.
- **Invite sent twice or invitee already a member:** Avoid duplicate membership; show existing status or authorized resend option for the same wedding. For a different wedding, review the invitation and leave first.
- **Admin attempts to remove last admin or equal partner:** Block unilateral equal-partner removal and any leave or membership removal that would leave an active wedding without an admin.
- **Manager attempts admin-only route directly:** Deny; no changes or data leakage.
- **Account is removed while logged in:** Deny subsequent protected requests and show a no-access/onboarding screen; do not expose former wedding data.
- **Wedding date has passed:** Keep data accessible; countdown presents a completed-state message.
- **Event has no venue / same date as another:** Valid; list and dashboard remain usable.
- **Event archive with tasks (V0.2 regression):** allow archive even if tasks exist, preserve all references and history, exclude from active task totals, reject concurrent/new writes after archive.
- **Network/service failure:** Show recoverable error and preserve input when practical; no duplicate writes.

## 6. Acceptance criteria

**AC-10-01** — FR-AUTH-001, FR-AUTH-002

- **Given:** A new user with valid details
- **When:** They register or sign in with supported methods
- **Then:** One account exists and the appropriate next screen opens.

**AC-10-02** — FR-AUTH-001, FR-AUTH-003

- **Given:** Existing account or invalid recovery request
- **When:** Duplicate signup or recovery is submitted
- **Then:** Duplicate is rejected; recovery does not reveal account existence; valid recovery can reset password.

**AC-10-03** — FR-WED-001, FR-WED-002

- **Given:** Eligible user without a wedding membership
- **When:** They create a wedding and skip optional steps
- **Then:** Wedding is created, user is admin and dashboard is accessible.

**AC-10-04** — FR-WED-003, FR-DASH-004

- **Given:** Two independent weddings with separate organizer accounts
- **When:** An organizer signs in and attempts to access the other wedding directly
- **Then:** Their own dashboard opens without a selector; access to the other wedding is denied and no unrelated records are exposed.

**AC-10-05** — FR-ORG-001, FR-ORG-002, FR-ORG-003

- **Given:** Admin and valid organizer invite
- **When:** Invitee accepts using the intended account
- **Then:** Exactly one membership with correct role is established; second partner is equal admin.

**AC-10-06** — FR-ORG-004, FR-ORG-005, FR-WED-004

- **Given:** Manager or removed member
- **When:** They attempt admin-only or revoked access
- **Then:** Server denies access; no unauthorized mutation occurs.

**AC-10-07** — FR-ORG-004

- **Given:** Last admin or protected equal partner
- **When:** Removal is attempted against the last admin or unilaterally against an equal partner
- **Then:** Operation is blocked.

**AC-10-08** — FR-EVT-001, FR-EVT-002, FR-EVT-003

- **Given:** Admin or manager in their wedding
- **When:** They add/edit a valid custom event
- **Then:** Event persists, appears in correct order and dashboard count updates.

**AC-10-09** — FR-EVT-002, FR-EVT-004

- **Given:** Invalid event time or unauthorized caller
- **When:** Event mutation/read attempted
- **Then:** Invalid input rejected; unauthorized access returns no event data.

**AC-10-10** — FR-EVT-005, FR-WED-005

- **Given:** An active wedding and an event with or without linked tasks
- **When:** An admin confirms wedding removal, a manager attempts wedding removal, or an organizer confirms event archive
- **Then:** Admin removal succeeds without dual approval and blocks all access; manager wedding removal is denied; event archival retains records and excludes archived event from active views. Cancelling either action changes nothing.

**AC-10-11** — FR-DASH-001, FR-DASH-002, FR-DASH-003

- **Given:** Wedding with past/future/no events
- **When:** Dashboard opens
- **Then:** Accurate countdown/state and available metrics; no unreleased placeholders.

**AC-10-12** — FR-LOG-001

- **Given:** An authorized organizer completes meaningful action
- **When:** Action succeeds
- **Then:** Audit record is captured with correct wedding/actor/action/time.

**AC-10-13** — FR-AUTH-004, FR-WED-003

- **Given:** An authenticated user has one wedding, a valid invitation and no wedding, or neither
- **When:** Sign-in completes
- **Then:** Existing members go directly to their dashboard; an unassigned invitee can accept the valid invitation; a user with neither can wait or start eligible wedding creation on step one. No wedding selector is shown. Authentication alone gives no wedding access.

**AC-10-14** — FR-AUTH-002

- **Given:** A signed-in user or an attempted Google sign-in
- **When:** The user signs out or cancels sign-in
- **Then:** Protected content is inaccessible after sign-out; cancelling does not create an account or grant membership.

**AC-10-15** — FR-ORG-002, FR-ORG-003, FR-ORG-005

- **Given:** An expired, revoked, duplicate or wrong-account organizer invite
- **When:** Acceptance is attempted
- **Then:** No unauthorized or duplicate membership is created; an admin can resend or reissue according to the approved lifecycle.


**AC-10-16** — FR-WED-001, FR-WED-003, FR-ORG-003

- **Given:** A registered user already belongs to a wedding
- **When:** They attempt to create another wedding or accept a different wedding’s organizer invitation, including repeated or concurrent requests
- **Then:** Reject second creation and other-wedding acceptance while the user is a member. Verify an invite expires exactly seven days after issuance. A Manager cannot read removal impact. Changing membership or an affected record set after review makes removal fail without side effects until the Admin reviews and confirms again. Exercise each row in the membership table, including creator departure and concurrent admin departures. Verify that leave and removal work without an invitation, immediately revoke the appropriate access and record activity. After departure, test successful acceptance, cancellation, expiry, revocation and failure. Only successful acceptance grants new access. A consumed invitation cannot be reused to rejoin. Concurrent creation and acceptance must yield at most one membership.

**AC-10-17** — At start, Upcoming (including Today) becomes Ongoing. At exactly 24 hours no reminder appears. After 24 hours one appears even with a future or missing end time. End and reopen as each organizer role and verify schedule filters and dashboard counts. Archive independently and reject reopening. As dependent releases ship, verify task state, guest access and upload permissions survive completion.

**AC-10-18** — Test JPEG and PNG covers at and above the input limit, unsupported or mislabeled files, processed size and dimensions, authorized private reads and replacement failure. Removing the cover restores the ceremony artwork. A failed replacement preserves the previous cover.


## 7. Decisions to review

The one-wedding-per-user rule is finalized.

**Before implementation:** Review timezone UI and remaining wedding removal retention details. Event archival, optional multi-day end, independent event dates and admin-only wedding removal are confirmed.

## 8. Quality and release gate

Apply Master NFR-01–09 where relevant. Test organizer invitation/recovery emails, session and membership revocation, mobile forms, direct API authorization and cross-wedding isolation. No hard-coded wedding data in production workflows.

**Definition of done:** All foundation Must requirements pass acceptance tests, both partners and a manager can collaborate, each account belongs to at most one wedding, second creation is blocked and leave-first invitation journeys pass AC-10-16, existing organizers land directly on their wedding dashboard, unauthorized access tests pass, activity capture is verified and remaining removal retention details are reviewed; admin-only removal and event archive tests pass. Deploy to a test environment and smoke-test onboarding before V0.2 begins. Ensure event identities and deletion entry points can support the future event archival and task association checks; task functionality remains V0.2 scope.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved readability, examples and acceptance coverage; preserved the agreed feature scope. Proposed defaults remain subject to review.

**Revision 1.2:** Replaced multi-wedding workspace management with one wedding per registered user; independent weddings for separate families remain supported. Removed wedding selection and switching and updated onboarding, permissions, and acceptance coverage. All other MVP areas and the release roadmap remain unchanged.


**Revision 1.3:** Renumbered this release V0.1 to match the approved roadmap. Clarified the event-specific task dependency and proposed deletion guard; no task functionality is brought forward from V0.2. Existing acceptance IDs are retained for traceability.

**Revision 1.4:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

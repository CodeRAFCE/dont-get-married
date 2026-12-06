# Make My Marriage — PRD V0.3: Guests & Invitations

| Field | Value |
|---|---|
| Product release | V0.3 |
| Document revision | 1.5 — business decision alignment |
| Status | Draft for product-owner review |
| Updated | 4 December 2026 |
| Parent | [Master PRD](MASTER-PRD.md) |
| Prerequisite | [V0.1](PRD-V0.1-Foundation.md), [V0.2](PRD-V0.2-Planning.md) |

## Contents

[Release objective and scope](#1-release-objective-and-scope) · [Key user flows](#2-key-user-flows) · [Functional requirements](#3-functional-requirements) · [Permissions and privacy rules](#4-permissions-and-privacy-rules) · [Edge cases](#5-edge-cases) · [Acceptance criteria](#6-acceptance-criteria) · [Decisions to review](#7-decisions-to-review) · [Quality and release gate](#8-quality-and-release-gate)

**Decision baseline:** See [Master PRD](MASTER-PRD.md#11-decision-register) for confirmed December 2026 rules. Prior proposed rules are superseded by this revision; historical revision notes are retained for traceability.

## 1. Release objective and scope

Give organizers a practical guest list that can be built manually or from a prepared wedding guest CSV, event-specific invitations, optional RSVP and reminders. Guests use a published unified private invitation website without creating accounts. Selective invitations must never highlight or disclose excluded ceremonies.

**In scope:** Guest/household records, standard CSV, groups and event assignments, unified publishable wedding website with one default theme, personalized links, email, WhatsApp, optional RSVP (enabled by default), reminders and notifications. V0.4 extends the same website with additional themes and streams.

**Out of scope:** Guest accounts, detailed household/member modeling, seating and accommodation, specialized Google Contacts CSV compatibility, direct Google People API contact import, phone address-book/contact picker, continuous contact synchronization, automated WhatsApp/SMS/push, email queues/background workers and automatic scheduling, additional themes, separate invitation card uploads/design/PDF generation, livestreams and gallery. Contact integrations may be reconsidered after MVP only if needed. All requirements are Must unless marked proposed.

## 2. Key user flows

- **Add guests:** Guest List → add primary contact/+N → choose side/group → assign events → save.
- **Import guests from CSV:** Guest List → Import CSV → select standard wedding guest CSV → review mapped names, phones and emails → resolve invalid fields and possible duplicates → select records and confirm → assign side/group, headcount and events → send/share invitations separately.

- **Share invitation:** Admin publishes unified site → organizer selects guest, verifies assigned events and previews guest view → email, WhatsApp or copy link.
- **Guest access:** Open unique link → validate active wedding, publication and invitation → display only assigned active ceremonies and optional RSVP; no card attachment.
- **Optional response:** If enabled, guest chooses response and allowed count per per-event count rule → submit → see warm acknowledgement → edit later if needed.
- **Organizer confirmation:** Open RSVP dashboard when enabled → select guest/event → enter verbal response → save; counts refresh.
- **Reminder:** Select event or pending RSVP recipients → check settings/assignments/email → preview → confirm send → record outcome.
- **Revoke access:** Organizer removes event assignment or guest link → subsequent guest request denies removed scope.


### Example: two guests, one wedding

Mr. Sharma +3 is invited to Haldi and Wedding (maximum four people). A colleague is invited only to Reception. Each gets a separate private link; the colleague sees only Reception, never a list of excluded events. If RSVP is enabled, Mr. Sharma can optionally respond within his four-person limit. If RSVP is disabled, both still receive invitations and enabled event reminders. No guest account is created.

## 3. Functional requirements

### GST — Guest management and event assignments

**User story:** As an organizer, I want to invite an individual or family to selected ceremonies without creating records for every family member.

- **FR-GST-001** — Admins/managers can add, view, edit and remove guest invitation records within their own wedding; search/filter by name, side, group, invited event and RSVP status when enabled.
- **FR-GST-002** — Support one named primary guest or household contact with an allowed total headcount, expressed as guest + N companions. Additional attendees do not require names or accounts.
- **FR-GST-003** — Organizers assign one or more events to each guest; offer select-all for convenience. Event assignments are explicit; creating a new event does not automatically invite existing guests. A draft guest may have no assigned event, but cannot receive a meaningful event invitation until assigned.
- **FR-GST-004** — Support bride's side, groom's side or shared/other classification and groups (e.g. relatives, friends, colleagues); groups simplify organization and selection, not independent guest permissions.
- **FR-GST-005** — Changes to event assignments take effect for all guest content and future reminders. Removal revokes guest access to that event and associated resources immediately on subsequent requests. Guest deletion revokes all associated invitation access.
- **FR-GST-006** — Allow admins/managers to import a standard wedding guest CSV into their wedding. Provide a standard template and preview; validate each row and show errors. Normalize optional phone numbers and emails for duplicate checking and flag potential duplicates within the upload and current wedding. Do not automatically merge or overwrite existing guests. Save only selected, valid records after explicit confirmation. No invitation is sent or guest access granted by import. CSV guest export remains proposed under D-02.

| Field | Required? | Rule |
|---|---|---|
| Primary guest name | Yes | Person receiving/responding to invitation; may use household display label. |
| Email | No | Valid if supplied; necessary for direct email invitations/reminders. |
| Phone | No | Optional; not needed for WhatsApp recipient selection. No SMS/OTP dependency. |
| Allowed companions | Yes | Non-negative integer; default 0. Max headcount = 1 + companions. |
| Invited events | For sending | Select valid events from current wedding; none allowed for draft. |
| Side / group | No | Simple labels; shared/other supported. |
| Notes | No | Organizer-only; never shown on guest page. |

Example: Mr. Sharma +3 permits up to four attendees. The organizer maintains Mr. Sharma as the contact; no separate records for companions.

#### Standard guest CSV import (confirmed MVP scope)

Organizers can import a prepared wedding guest list instead of entering every guest manually. Provide a standard CSV template supporting the guest fields above (event assignments can be completed after import). No specialized address-book format or integration is required.

1. **Upload:** Choose the standard wedding guest CSV.
2. **Review:** Preview guest names and supplied optional fields; flag missing required values and invalid supplied contact details. Allow corrections or skipping invalid rows.
3. **Resolve duplicates:** Flag repeated rows and possible matches by normalized phone or email when supplied. Shared family details are not proof of duplicate identity; never merge or overwrite automatically.
4. **Confirm:** Save only selected, valid records. A guest without an event assignment remains a draft. Organizers can assign side, group, companions and events afterward, then send or share invitations explicitly.

A guest can be created with a name and default headcount even without a phone number or email. Imported guest information is visible only to authorized organizers. Do not retain unselected rows or the original file beyond the import workflow.

Example: The groom uploads a prepared list of 40 guests. Two rows match existing guest records and one has an invalid email. He skips the possible duplicates, corrects or removes the optional invalid email, then confirms the remaining 38 guests. No invitation is sent during import.

### INV — Digital invitations and private links

**User story:** As an organizer, I want to share a personal, private invitation; as a guest, I want to open it on my phone without an account.

- **FR-INV-001** — Generate a unique, sufficiently unpredictable and revocable invitation link for each guest record. Link resolves only authorized wedding and guest context; a base wedding URL alone cannot grant guest access.
- **FR-INV-002** — Display a simple private invitation with couple names, primary wedding information safe to share, welcome message, invited events with date/time, venue, directions and dress code where available, RSVP when enabled. Do not expose private event information in general content.
- **FR-INV-003** — The wedding website is the digital invitation. Admin configures one default theme, previews and publishes; guest sees generated personalized content from current authorized data. No separate card upload, PDF/image generation or design editor. Block issuing/sharing for unpublished website; existing valid links deny access while unpublished and resume after republishing.
- **FR-INV-004** — Send invitation email to selected eligible guests, individually or as a selected batch. Require active published website and valid event assignment; each recipient gets their own link; do not expose recipient lists or other guest tokens. Track send attempt/outcome, allow resend and surface missing/invalid email.
- **FR-INV-005** — Provide copy link and manual WhatsApp share action with a warm prefilled message and the selected guest’s personalized link. Open WhatsApp for the organizer to select the intended recipient and complete sending; a stored phone number is not required. Require published site. Share one guest/family invitation with its intended recipient; sending the same link to multiple unrelated recipients shares the same event permissions and RSVP record. Do not claim recipient identity or verified delivery from manual sharing.
- **FR-INV-006** — Enforce guest authorization on every protected request (including direct URLs, website media and response operations), not just React visibility. Reject invalid, revoked or cross-wedding tokens without revealing restricted content.
- **FR-INV-007** — Allow authorized organizers to revoke a guest link and reissue one when needed. Preserve existing valid links across later theme or content updates; link/session lifecycle D-12.

**Privacy constraint:** Generated event sections show only invited active events. Warn organizers not to include excluded event details in shared welcome text or cover images; the app does not semantically review organizer-entered content.

**Forwarded link limitation:** An account-free link acts as a bearer credential. Someone who obtains it may access the same authorized content. Rotation/revocation reduce risk; OTP and identity verification are not part of V0.x.

### RSVP — Configurable response management

**User story:** As an organizer, I want to decide whether attendance confirmation is useful for my wedding. As a guest, I want to respond voluntarily without pressure or knowledge of excluded ceremonies.

- **FR-RSVP-001** — Admin controls wedding-level Enable RSVP setting. When off, hide response form, RSVP calls to action and pending-response reminders; guest invitation and event reminders remain independent.
- **FR-RSVP-002** — When enabled, each invited event can be answered Attending / Not attending; Pending means unanswered internally. Use warm guest-facing wording such as “Will you be joining our celebrations?” and do not require a response to view content or attend.
- **FR-RSVP-003** — Record a simple attendance response and headcount separately per invited active event, within allowed total; reject invalid or excessive counts.
- **FR-RSVP-004** — Guests can submit or update their own responses through the valid invitation link. Organizer can manually record/change verbal confirmations. Repeated submission updates the relevant response rather than creating duplicate attendance.
- **FR-RSVP-005** — Organizers can see/filter response states and event-wise estimated attendance when enabled; guest view never exposes others' responses, counts or uninvited events. Dashboard reflects enabled RSVP metrics only.
- **FR-RSVP-006** — Decline/nonresponse does not revoke invitation. Disabling RSVP retains existing responses privately and blocks new responses and RSVP reminders; invitation and enabled event reminders remain independent.

**Confirmed D-03/D-13:** RSVP enabled by default, admin can disable. One response and headcount per invited event; existing responses retained privately when disabled. No new submissions or RSVP reminders while off.

### NOT — Notifications and reminders

**User story:** As an organizer, I want relevant updates for my wedding and a way to gently remind guests about their invitations or event schedule.

- **FR-NOT-001** — Provide admin-controlled Event Reminders and RSVP Reminders settings, independent of one another except RSVP reminders require RSVP enabled.
- **FR-NOT-002** — Allow admins/managers to send event reminders to selected invited guests for selected authorized events. Do not include any uninvited event details; email only where valid address exists.
- **FR-NOT-003** — Allow admins/managers to send gentle RSVP reminders to guests with pending invited-event responses when RSVP and RSVP Reminders are enabled. Exclude responses already received for the targeted event; do not send when settings prohibit.
- **FR-NOT-004** — Provide a basic organizer in-app notification center with unread state and mark-as-read; surface task assignment, new RSVP, organizer joins and important event updates to relevant organizers. No real-time/push requirement.
- **FR-NOT-005** — Log invitation/reminder send outcomes and meaningful guest/RSVP updates for organizers. Distinguish sent/failed/pending attempts from confirmed delivery; retry only as appropriate to avoid duplicate sends.
- **FR-NOT-006** — Notifications contain only relevant wedding-specific information; selecting one requires current access to the target. Do not send internal planning notifications to guests.

**Proposed reminder trigger (D-04):** Manual send by an organizer with explicit recipient/event selection and preview. Automatic scheduling is not approved; keep out until explicitly selected. D-14 covers email failure handling details and historical notifications.

Example event reminder: “A little reminder that our wedding celebration is tomorrow. We look forward to celebrating with you!”

Example RSVP reminder: “If you already know whether you'll be joining us, we'd love to hear from you. We look forward to celebrating together.”

## 4. Permissions and privacy rules

| Resource | Admin / Manager | Guest |
|---|---|---|
| Guest list, group data and contact details | Manage within wedding; import CSV with review | Never visible |
| Unified invitation and website | Manage within wedding | Own authorized content only |
| Event information | All wedding events | Only assigned events |
| RSVP settings | Admin configures; manager follows settings | No settings access |
| RSVP responses | Manage when enabled | Own invited-event responses when enabled |
| Reminder sending | Allowed if enabled | Recipient only |
| Notifications and activity logs | Authorized organizer access | No access |

Never show a locked event tile, number of excluded ceremonies, unauthorized event/album/livestream name, other invitations or guest lists. No event is implied by RSVP status. Do not expose private data in social preview metadata, error text, media URLs, emails or client-side payloads. Invitations/reminders require current authorization at send time; already delivered communications cannot be recalled by MMM.

## 5. Edge cases

- **Guest invited only to Reception:** Only Reception is displayed and available for reminders/response; no sign of Haldi or Sangeet.
- **Guest without email:** Manual link sharing remains available; email action explains missing address.
- **Guest without a phone number:** WhatsApp sharing and copy link remain available; recipient selection happens in WhatsApp.

- **Duplicate or shared family number:** Flag potential matches within the uploaded file and current wedding; do not auto-merge or overwrite records. Allow an intentional separate household record after review.
- **Malformed CSV, missing name or invalid contact value:** Explain the issue and permit corrections; save only valid, selected rows. Missing phone/email is not itself an error.
- **Cancelled import:** Do not create guest records or send invitations. Repeated import attempts show possible duplicates instead of silently creating copies.
- **Imported guest without event assignment:** Keep as a draft; do not issue or send an event invitation until the organizer explicitly assigns an event and requests sending or sharing.
- **Link invalid/revoked or guest removed:** Generic access error without revealing guest or wedding details; organizer can reissue link.
- **Link forwarded:** Same bearer access may be possible; owner can revoke/reissue; no guarantee of recipient identity.
- **RSVP disabled:** Guest form and pending reminders unavailable; event access and enabled event reminders continue.
- **Guest changes count or submits twice:** Latest valid response replaces prior state; totals remain correct.
- **More attendees than allowed:** Reject with friendly limit message; no response update.
- **Guest declines event:** Keeps invitation access; no automatic uninviting.
- **Event assignment removed or event archived:** Block subsequent reads/RSVPs/reminders for that event; retain historical responses and exclude archived events from active counts.
- **Guest invited after a previous send:** Current authorized scope available through valid link; organizer can resend updated invitation.
- **Email service fails or partial batch fails:** Per-recipient outcome, retry failed targets appropriately, no false success.
- **RSVP disabled after response:** Retain responses privately; no new guest response or RSVP reminders.

## 6. Acceptance criteria

**AC-12-01** — FR-GST-001, FR-GST-002, FR-GST-003, FR-GST-004

- **Given:** Organizer and multiple events
- **When:** They create Mr. Sharma +3 and assign selected events
- **Then:** One guest record, max four attendees and correct event scope persist; no companion account/name required.

**AC-12-02** — FR-GST-005, FR-INV-001, FR-INV-002, FR-INV-006

- **Given:** Guest invited only to Reception
- **When:** Guest opens published personalized link or requests Haldi directly
- **Then:** Reception is visible; Haldi is absent from UI and payload, and direct request denied.

**AC-12-03** — FR-INV-003

- **Given:** Guests have different event scopes
- **When:** Organizer previews generated invitation and publishes website
- **Then:** Only invited active events appear; guest access and sending are blocked until published, and unpublishing denies access even with a valid link. Republish restores still-valid links; no uploaded card.

**AC-12-04** — FR-INV-004, FR-INV-005

- **Given:** Eligible guest with/without email
- **When:** Organizer sends email or shares link
- **Then:** Correct per-guest link used; missing email handled; WhatsApp opens recipient selection without requiring a stored phone number; manual action is not labeled delivered.

**AC-12-05** — FR-INV-006, FR-INV-007, FR-GST-005

- **Given:** Previously valid link or changed event assignment
- **When:** Guest uses revoked token or requests removed event
- **Then:** Access denied; no private content; valid unaffected assignments remain accessible if link still valid.

**AC-12-06** — FR-RSVP-001, FR-NOT-001

- **Given:** RSVP disabled, event reminders enabled
- **When:** Guest opens invite or organizer tries RSVP reminder
- **Then:** No RSVP form/reminder allowed; event reminder available.

**AC-12-07** — FR-RSVP-002, FR-RSVP-003, FR-RSVP-004

- **Given:** RSVP enabled and permitted invitation
- **When:** Guest submits valid response, edits it, then attempts over-limit count
- **Then:** Response updated once; excessive count rejected; no unrelated event response accepted.

**AC-12-08** — FR-RSVP-005, FR-RSVP-006

- **Given:** Pending, declined and attending guests
- **When:** Organizer views summary, guest views invite
- **Then:** Correct authorized organizer counts; guest still has event access and sees no other responses.

**AC-12-09** — FR-NOT-002, FR-NOT-003, FR-NOT-005

- **Given:** Guests with mixed assignments and RSVP states
- **When:** Organizer sends selected reminder
- **Then:** Only eligible recipients receive relevant content; failures visible; no unauthorized event disclosed.

**AC-12-10** — FR-NOT-004, FR-NOT-006

- **Given:** Task assigned or RSVP submitted
- **When:** Relevant organizer opens notification center
- **Then:** Appropriate notification and read state; another wedding or guest cannot access it.

**AC-12-11** — FR-RSVP-006 (D-13)

- **Given:** Responses exist before disabling RSVP
- **When:** Admin disables it
- **Then:** Existing responses remain private; guest form, new submissions and RSVP reminders unavailable.

**AC-12-12** — FR-GST-006

- **Given:** An organizer has a standard guest CSV with valid, invalid and duplicate rows.
- **When:** They upload the file, review the mapped fields, resolve or skip flagged rows, and confirm selected valid guests.
- **Then:** Only confirmed valid records are saved to the current wedding, no existing guest is silently overwritten, and no invitations are sent.

**AC-12-13** — FR-RSVP-004, FR-RSVP-005

- **Given:** RSVP is enabled and a guest provides a verbal confirmation
- **When:** An organizer records or changes the response
- **Then:** The corresponding guest/event response and attendance summary update once; other guests cannot see the change.

**AC-12-14** — FR-INV-004, FR-NOT-005

- **Given:** A batch email attempt has one failed recipient
- **When:** The organizer opens send outcomes and retries the failure
- **Then:** The failure is clearly shown, successful recipients are not silently resent, and no unverified delivery claim is made.


**AC-12-15** — FR-GST-002, FR-GST-006, FR-INV-005

- **Given:** A standard guest CSV contains a valid named guest with no phone number or email.
- **When:** The organizer confirms the guest, assigns an event, generates a personalized invitation and selects WhatsApp sharing.
- **Then:** The guest is saved with the default headcount if no count was provided; the correct guest-specific message opens in WhatsApp for recipient selection without requiring contact details; no automatic send or delivery status is recorded.

**AC-12-16** — FR-GST-006, FR-GST-003, FR-INV-004, FR-INV-005

- **Given:** A CSV import contains a duplicate contact and a new guest without event assignments.
- **When:** An organizer cancels the preview, then repeats the import and confirms only the new guest.
- **Then:** Cancellation creates no records; the confirmed guest is saved once as a draft, no invitation is sent or access granted, and the organizer must explicitly assign an event and send or share the invitation later.

**AC-12-17** — FR-INV-003, FR-RSVP-001, FR-RSVP-003, FR-RSVP-006

- **Given:** New wedding, two invited events and valid guest link
- **When:** Admin publishes, guest submits different valid per-event counts, admin disables RSVP and unpublishes, then republishes
- **Then:** RSVP starts enabled; counts persist separately, disabled RSVP retains responses privately and blocks new writes/reminders, unpublished access and sends fail, and republishing resumes valid invitation access without enabling RSVP automatically.

## 7. Decisions to review

**Before implementation:** Standard guest CSV, enabled RSVP default/per-event counts, retained RSVP responses, unified site and no card uploads are confirmed. Review guest export D-02, reminder eligibility D-04, guest link lifecycle D-12, notification/email detail D-14.

## 8. Quality and release gate

Apply Master NFRs, especially event authorization, mobile accessibility, mail reliability and guest token handling. Test standard guest CSV imports and WhatsApp sharing without a stored phone number, field mapping, row validation, duplicate review, cancelled imports, no automatic sending, direct object/media access, cross-wedding requests, no-account guest flows, revoked links, email previews, partial recipient failures and response count integrity. Re-run V0.1/V0.2 acceptance tests.

**Definition of done:** Guests imported or manually added; organizers assign events, publish unified invitation website, send/share private links, collect per-event RSVP with default enabled/toggle, trigger reminders and see notifications. Unpublished sites deny access, archived events excluded, excluded event details never returned. Verify remaining D-02/D-04/D-12/D-14 implementation choices.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved readability, examples and acceptance coverage; preserved the agreed feature scope. Proposed defaults remain subject to review.

**Revision 1.2:** Aligned terminology and inherited wedding membership rules with the Master PRD revision 1.2; no feature scope changes in this release.


**Revision 1.3:** Confirmed standard and Google Contacts CSV import, review and duplicate detection, no automatic invitations, and deferred direct contact integration and queue infrastructure. Product release renamed V0.3; existing FR and AC IDs retained for traceability.


**Revision 1.4:** Removed specialized Google Contacts CSV support. Standard wedding guest CSV and manual entry remain; phone and email are optional. WhatsApp handles recipient selection for the guest-specific link. AC-12-15 now tests optional contact details and WhatsApp sharing rather than specialized contact import; other requirement and acceptance IDs remain unchanged.

**Revision 1.5:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

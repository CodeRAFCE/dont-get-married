# Make My Marriage — Master Product Requirements Document

| Document field | Value |
|---|---|
| Product | Make My Marriage (MMM) |
| Document revision | 1.6 — business decision alignment |
| Product release family | V0.1–V0.5 (incremental releases); V1.0 (complete MVP) |
| Status | Draft for product-owner review |
| Updated | 5 December 2026 |
| Audience | Product owner, designers, developers, QA and AI-assisted development tools |
| Platform | Responsive web application; Next.js, Node.js and MongoDB |

## Contents

[Product overview](#1-product-overview) · [Product objectives](#2-product-objectives) · [Users and ownership](#3-users-and-ownership) · [Product principles and shared rules](#4-product-principles-and-shared-rules) · [MVP scope and release roadmap](#5-mvp-scope-and-release-roadmap) · [High-level journeys](#6-high-level-journeys) · [How the product fits together](#7-how-the-product-fits-together) · [Product UX and navigation](#8-product-ux-and-navigation) · [Cross-cutting quality requirements](#9-cross-cutting-quality-requirements) · [Non-goals for the full V0.x cycle](#10-non-goals-for-the-full-v0x-cycle) · [Decision register](#11-decision-register) · [Delivery governance and release gates](#12-delivery-governance-and-release-gates) · [Document control](#13-document-control)

## 1. Product overview

Make My Marriage is a private, collaborative wedding management application for Indian couples and their families. It brings planning, guest communication, expenses, vendors, wedding experiences and photographs into one wedding, managed through a single dashboard. Guests use personalized links without creating accounts.

**Vision:** Plan, manage, celebrate and relive an Indian wedding in one place, without making guests feel like participants in an administrative system.

**Problem:** Wedding information is fragmented across messaging groups, spreadsheets, phone conversations, shared folders and individual organizers. Multiple ceremonies, different guest lists and shared responsibilities make it difficult to maintain a reliable plan. Selective invitations also require discretion: a guest should not be made aware of ceremonies to which they were not invited through the application.

**Project context:** This is a personal, non-commercial project initially, with potential future commercialization. The agreed technology stack is full-stack Next.js, Node.js, TypeScript and MongoDB Atlas, with AI-assisted development. Architecture, schemas, endpoints and infrastructure choices belong in separate technical documents.

## 2. Product objectives

- Give couples and family members one shared place to plan their wedding.
- Reduce manual coordination through event schedules, task assignments, simple finances and vendor management.
- Make it easy to build a guest list manually or from a standard wedding guest CSV, then send personalized invitations so guests see only authorized events and can optionally RSVP without registration.
- Provide a modern, private, themed website with optional event livestreams.
- Collect and preserve wedding photographs in authorized albums.
- Support collaboration with clear permissions, notifications and meaningful activity history.

### 2.1 Success criteria

The complete MVP is successful if a couple can create a wedding, add the other partner and managers, plan ceremonies, manage tasks and expenses, find and save vendors, send invitations, optionally collect event-wise responses, publish a private themed website, embed a livestream and collect photographs. All of this must work without requiring guest accounts or exposing unauthorized events.

For initial pilot testing, use the following qualitative checks rather than imposing unvalidated commercial KPIs:

| Outcome | Evaluation |
|---|---|
| Organizer activation | A new organizer completes wedding setup and creates an event without assistance. |
| Collaboration | Two partners and a manager successfully work on one wedding with the expected permissions. |
| Guest list setup | An organizer adds guests manually or imports a standard wedding guest CSV, reviews potential duplicates and confirms selected records. Phone and email are optional. Importing never sends invitations. |
| Guest experience | Invited guests can open their links on mobile and access relevant content without registering. |
| Privacy | Authorization tests show no cross-wedding or uninvited-event data exposure. |
| Planning usefulness | Organizers can reconcile recorded expenses, find outstanding event tasks and locate saved vendor details. |
| Memories | Authorized guests can contribute photos; organizers can manage and retrieve them. |

No analytics platform or numeric adoption target is required for V0.x. Pilot outcomes can be recorded manually. For each release, record pass/fail for every mandatory acceptance scenario and all applicable previous-release regression checks. For the complete MVP, run the organizer and guest journeys with two independent weddings, using separate organizer accounts; include two equal admins and one manager in the primary wedding and guests with different event assignments. Verify that a registered organizer cannot hold two active memberships and loses former access as soon as departure succeeds, even if a later invitation fails. Require zero unauthorized disclosures in tested access paths and exact expense/RSVP totals for the sample data. These are proposed manual release checks, not commercial KPIs.

## 3. Users and ownership

| Role | Who | Account | Responsibility |
|---|---|---|---|
| Admin | Bride and groom / couple | Required | Equal ownership and full wedding administration; everyday planning. |
| Manager | Parents and authorized family members or trusted organizers | Required | Everyday planning and guest coordination within the wedding. |
| Guest | Invited individual or household | Not required | View personalized invitation, authorized events and media; optional RSVP and photo contribution. |

Each registered user can belong to at most one wedding in V0.x and has one organizer role in that wedding. The application can host multiple independent weddings for different couples and families; their data must remain isolated. Organizer means Admin or Manager, the only two organizer roles. The creator becomes the first Admin and has the same privileges and departure rules as every other Admin. A verified account may have no membership. A guest does not become an organizer merely by having a guest invitation.

### 3.1 Permission baseline (cumulative across V0.x)

`✓` = permitted; `—` = not permitted. Guest permissions are always limited to authorized content and enabled features. A manager's access to planning data is not restricted by the side of the family.

| Capability | Admin | Manager | Guest |
|---|:---:|:---:|:---:|
| View wedding dashboard | ✓ | ✓ | — |
| Edit wedding settings | ✓ | — | — |
| Invite, remove or manage organizers | ✓* | — | — |
| Leave own wedding | If another eligible Admin remains | ✓ | — |
| Delete wedding (logical removal) | ✓ | — | — |
| Create, edit, end, reopen completed and archive events | ✓ | ✓ | — |
| Manage tasks, expenses and vendors | ✓ | ✓ | — |
| Manage guests and event assignments | ✓ | ✓ | — |
| Send invitations and reminders | ✓ | ✓ | — |
| Manage RSVP responses when enabled | ✓ | ✓ | — |
| Configure invitation/RSVP settings | ✓ | — | — |
| Customize/publish wedding website | ✓ | — | — |
| Configure event livestream | ✓ | ✓ | — |
| Manage photo albums and moderate photos | ✓ | ✓ | — |
| View authorized events, invitations and livestreams | ✓ | ✓ | ✓ |
| Submit/edit own RSVP (if enabled) | — | — | ✓ |
| View and upload authorized photos (if enabled) | ✓ | ✓ | ✓ |
| Download photos/albums | ✓ | ✓ | Explicit organizer approval |
| View own notifications | ✓ | ✓ | — |
| View wedding activity history | ✓ | ✓ | — |
| Modify/delete activity records | — | — | — |

*For voluntary departure, an eligible Admin is any other current Admin in the same wedding. Admins cannot unilaterally remove an equal partner’s membership. Any current Admin, including the only Admin working with Managers, may separately confirm removal of the entire wedding. Everyone loses access. Partner co-approval and prior promotion are unnecessary.*

## 4. Product principles and shared rules

1. **Simple first:** Prefer short workflows and understandable language; avoid enterprise planning complexity. Each registered user manages only one wedding; there is no wedding selector or switcher. A member cannot create another wedding. Create wedding, accept invitation, leave wedding and remove wedding are independent actions. To join another wedding, first leave or explicitly remove the current wedding, then separately accept a valid admin-issued invitation.
2. **Private by design:** All planning data belongs to one wedding. Every protected action and response must enforce wedding membership, published guest invitation scope, or separately granted album QR capability on the server.
3. **Guest dignity:** Never disclose excluded events in the invitation/site, schedules, livestreams or responses. A separately and deliberately shared album QR grants only that album’s view/upload scope; see D-08.
4. **No guest registration:** A valid personalized link provides guest access. A wedding slug or identifier alone does not grant access. Revoked or invalid links cannot expose private data. Forwarding a valid link is a known limitation of account-free access; stronger verification is deferred.
5. **Indian context:** Custom ceremonies (not a fixed religious or regional list), family invitations with plus-ones, INR formatting, local venue information and WhatsApp link sharing. Do not imply every wedding has the same ceremonies.
6. **Cumulative delivery:** Each V0.x release builds on the preceding one; earlier requirements stay effective unless explicitly revised. Do not build later modules prematurely.
7. **Data lifecycle:** Retain wedding data after the wedding date. Archive events instead of hard deletion; retain related records and exclude archived events from active schedules/tasks/RSVP. Any admin may remove a wedding with explicit confirmation; logical removal is the MVP implementation. No automatic expiry.
8. **Collaboration accountability:** Important organizer changes must be traceable from V0.1; the activity history UI arrives in V0.2. Activity history is read-only.
9. **Event-specific tasks:** Every task has exactly one event. Creation and active changes require an active event; archival preserves tasks and their event/assignee references. No root tasks or direct transfer. Task Planner and dashboard aggregate active event tasks.

## 5. MVP scope and release roadmap

The 16 functional areas each have one primary delivery release; the formerly separate INV and WEB areas are one unified feature, with later extensions.

### V0.1 — Platform Foundation (5 areas)

- **AUTH** — Authentication and user accounts.
- **WED** — Wedding management: create or join one wedding, with simple guided onboarding and wedding settings.
- **ORG** — Organizer management and permissions.
- **DASH** — Wedding dashboard.
- **EVT** — Date-grouped events are Upcoming until start, then Ongoing until an organizer ends them. Today labels upcoming events starting today in their event timezone. Completed events can be reopened. Archival is a separate read-only state. Prepare event identities for guest permissions in V0.3.

Outcome: couples and families can create a wedding, collaborate securely and plan ceremonies. [Read V0.1](PRD-V0.1-Foundation.md).

### V0.2 — Planning & Finances (5 more areas)

- **TASK** — Event-specific task planner; every task must belong to an existing event.
- **EXP** — Expense tracker and optional overall budget (no payer tracking).
- **VND** — Vendor contact directory.
- **DISC** — Vendor discovery API.
- **LOG** — Activity history (recording starts in V0.1).

Outcome: families can coordinate work, record spending, find vendors and review changes. [Read V0.2](PRD-V0.2-Planning.md).

### V0.3 — Guests & Invitations (4 more areas)

- **GST** — Guest management and event assignments, including manual entry and standard wedding guest CSV import; phone and email are optional.
- **INV/WEB** — Unified wedding website & digital invitations: default theme, publishing, guest-specific links, email and manual WhatsApp sharing.
- **RSVP** — Optional attendance confirmations and reminders.
- **NOT** — Notifications and separate event reminders.

Outcome: organizers can create a guest list manually or import a prepared wedding guest list, invite guests privately and communicate with them without requiring guest accounts. [Read V0.3](PRD-V0.3-Guests.md).

### V0.4 — Digital Wedding Experience (1 new area + website extension)

- **INV/WEB extension** — Additional predefined themes and customization of the existing published invitation website; not a separate feature.
- **LIVE** — Event-level YouTube livestream embedding.

Outcome: the existing unified invitation website gains additional themes with optional event streams. [Read V0.4](PRD-V0.4-Experience.md).

### V0.5 — Wedding Memories (1 more area)

- **GAL** — Photo gallery, albums and QR-based uploads.

Outcome: guests and organizers can contribute and preserve authorized wedding photographs. [Read V0.5](PRD-V0.5-Memories.md).

**Complete MVP: 16 functional areas (INV and WEB unified).**

V0.5 completes the feature scope. V1.0 is the stable, tested MVP release after integration, security and production-readiness checks; it adds no new feature modules. V0.1 is a usable organizer foundation, not a fully guest-facing wedding product. Release numbers are product milestones, not calendar dates or measured work effort.

### 5.1 Cross-release dependencies

- V0.1 establishes account identity, membership, wedding isolation, event identity, authorization and meaningful audit recording.
- V0.2 extends the dashboard and audit trail with event-specific tasks, expenses and vendors; saved vendors are usable without discovery.
- V0.3 adds guest management, standard CSV, unified publishable private invitation website, default theme, personalized sharing, email and RSVP controls.
- V0.4 extends that same published website with themes, customization and event livestreams; no invitation fallback when unpublished.
- V0.5 integrates gallery, with event-scoped website access and explicitly shared album QR view/upload capability; guest downloads require approval.

## 6. High-level journeys

**Organizer:** Register or sign in → create wedding or accept organizer invitation → open wedding dashboard → invite partner/managers → create events → create and assign tasks within an event and manage finances/vendors → add guests manually or import a standard wedding guest CSV, review and assign events → preview and publish unified website → send personalized invitations → manage optional RSVP and reminders → customize themes and add streams → manage photo albums and memories.

**Guest:** Receive personalized email/WhatsApp link → open private invitation → view only authorized events → optionally respond if RSVP is enabled → receive enabled, relevant reminders → access themed website and authorized livestreams → view or contribute to authorized albums. No account, password or app installation.

**Returning organizer:** Sign in → open their wedding dashboard directly → review notifications and activity history as available → continue planning. Users without a wedding can create, accept a matching invitation or wait. Members can review incoming invitations in Account Settings; users with revoked access cannot open the former wedding.

## 7. How the product fits together

The wedding is the center of the product. A registered user belongs to zero or one wedding, with one role (Admin or Manager) if joined. A wedding can have many organizers and guests. Different couples can create separate weddings, but organizers cannot manage more than one. Guests are not organizers; their invitation determines which events and related content they can access.

```text
User account
  └─ Wedding membership (zero or one; Admin or Manager)
       └─ Wedding (many organizers; independent of other weddings)
           ├─ Events → tasks, guest assignments, livestreams, event albums
           │   └─ Tasks → required event; optional assigned organizer
           ├─ Expenses → optional event and vendor
           ├─ Vendors → optional associated events
           ├─ Guests → personalized website link, allowed headcount, optional RSVP
           ├─ Website → theme, content, publish status
           ├─ Gallery → event and custom albums, photos, upload access
           └─ Notifications and activity history
```

Examples: every task requires an event, while an expense can exist without an event or vendor; an event can have many guests, and a guest can be invited to several events. Website themes do not change access permissions. Removing an event assignment revokes invitation-based photo and livestream access and guest download permission; independently shared album QR can still grant album-only view/upload until revoked. These are product relationships, not database schemas or architecture instructions.

## 8. Product UX and navigation

Organizer interface: modern, minimal sidebar-based dashboard, mobile-responsive forms and lists. Use clear empty/loading/error states and confirm destructive actions. Keep navigation focused on available modules; add sections as releases ship.

| Navigation group | Sections |
|---|---|
| Planning | Overview, Events (including tasks), Task Planner (consolidated event tasks), Expenses, Vendors (My Vendors / Discover) |
| Guests & celebration | Guests, Invitations, RSVP (when enabled), Wedding Website, Photo Gallery |
| Management | Organizers, Activity Logs, Settings; notifications in header |

Guest list import: admins and managers can upload a standard wedding guest CSV, review names, optional contact details and potential duplicates, and confirm selected valid records. Imported guest details are visible only to authorized organizers in the same wedding. Importing never sends invitations or grants guest access. Organizers assign events and explicitly send or share invitations later. For WhatsApp, the app opens a personalized message with the guest-specific link and lets the organizer choose the intended recipient in WhatsApp; no phone number is required in MMM. Email is required only for email delivery.

Guest interface: mobile-first, modern themed website with accessible typography, a personal welcome, invited events, optional RSVP and authorized media. Avoid showing internal role terms, aggregate attendance statistics and planning tools.

## 9. Cross-cutting quality requirements

- **NFR-01** — Server-side access control: deny unauthorized actions and data retrieval, including direct record and media requests. Verify with negative tests for all protected resource types.
- **NFR-02** — Account security: protect credentials, recovery flows and sessions; do not expose secrets. Verify authentication and revocation behavior.
- **NFR-03** — Guest privacy: unpredictable, revocable invitation links; no indexing of private pages; avoid leaking private content through previews, errors or media. Test authorized and unauthorized paths.
- **NFR-04** — Responsive/accessibility: core workflows work at mobile and desktop widths, with labeled controls, keyboard navigation, readable contrast and meaningful validation messages. Verify on representative devices.
- **NFR-05** — Reliability: handle missing records, duplicate submissions, network failures and external service errors without misleading success messages or corrupting records.
- **NFR-06** — Financial/data integrity: INR totals and attendance counts reflect stored valid records; concurrent edits and repeated submissions must not create unintended duplicates.
- **NFR-07** — Performance: paginate or incrementally load large guest lists, activity history and galleries as appropriate; show upload progress. Load/volume targets to be set during technical design, not represented as validated benchmarks.
- **NFR-08** — Operability: preserve useful diagnostics without logging credentials, raw invitation tokens or unnecessary personal information; establish backup and recovery procedures before using real wedding data.
- **NFR-09** — Integration resilience: enforce quotas and bounded requests for paid APIs/media; user-managed data remains available when providers fail.

## 10. Non-goals for the full V0.x cycle

The following are outside the entire V0.x MVP:

- **Business:** monetization, subscriptions, payment gateways, professional planner business accounts, vendor marketplace, vendor accounts, contracts, quote management and in-app bookings.
- **Multi-wedding management:** multiple weddings per registered user, wedding selection/switching, different organizer roles across weddings and a multi-wedding dashboard. Separate weddings for different families remain supported.
- **Finances:** payer tracking, family contribution breakdowns, split expenses, event budget allocations, installments, settlements and receipt attachments.
- **Guest logistics:** accommodation, transportation and seating management.
- **Contact integrations:** specialized Google Contacts CSV support, direct Google People API import, phone address-book/contact-picker access and contact synchronization are excluded from MVP. Reconsider only if justified by future user feedback. Google Sign-In is unaffected.
- **Communication:** automated WhatsApp, SMS, push notifications and real-time collaboration. Dedicated email message queues, background workers and automatic retry scheduling are deferred; invitation sending remains an explicit organizer action.
- **Website and media:** drag-and-drop builder, custom domains, native mobile apps, video uploads and custom livestream infrastructure.
- **Wedding data protection:** Prevent duplicate weddings through invitation-aware onboarding. Multiple active memberships, switching, wedding merging, automatic duplicate detection, cross-wedding migration, automatic wedding deletion and wedding restoration are non-goals. Never merge, transfer or overwrite planning records between weddings.
- **Advanced functionality:** AI assistant, face recognition, AI tagging, configurable roles, activity undo/version restoration and advanced wedding archive workflows.

These are future backlog candidates, not automatic V2.0 requirements. Decide their priority after the V1.0 MVP using feedback.

## 11. Decision register

The scope above reflects the product discussion. The register records remaining decisions and explicitly confirmed items. Recommendations are working defaults for review, not silently approved decisions. Release-specific documents reference these IDs; settle relevant open items before implementation.

- **D-01 — Wedding creation (settled, V0.1).** Any registered, verified user with no active wedding membership may create a wedding and becomes its first Admin.
- **D-02 — Guest/expense bulk data operations** (V0.2 expense export / V0.3 guest operations): **Confirmed for V0.3:** standard wedding guest CSV import; preview and validate records, flag possible duplicates, and save only confirmed selections. Phone and email are optional. No automatic invitations, address-book access or specialized contact-export import. CSV guest/expense export remains a proposed operation pending approval.
- **D-03 — RSVP count/default (confirmed):** enabled by default; admin toggle; simple response and allowed headcount per invited active event.
- **D-04 — Reminder trigger** (V0.3): Manual email reminders for V0.x; separate event and pending RSVP messages.
- **D-05 — Gallery (confirmed):** verified uploads visible immediately; organizer moderation/removal; admins/managers can download, guests only with explicit organizer-approved permission.
- **D-06 — Vendor discovery:** Google Places API (New) selected; quotas, costs, terms and attribution remain implementation checks.
- **D-07 — Destructive actions and retention:** confirmed event archival, retained planning records and admin-only wedding removal; detailed rules below. No hard-delete event workflow.
- **D-08 — QR access (confirmed):** anyone with an enabled shared album QR can view and upload to that album only; no download permission from QR alone.
- **D-09 — Media constraints** (V0.5): Set allowed formats, size/count quotas, compression and original/download policy.
- **D-10 — Unified site (confirmed):** publish before guest access; no unpublished fallback. V0.3 default theme, V0.4 theme extensions; final designs and accent controls remain UI details.
- **D-11 — Invitation cards (closed):** separate cards removed. The personalized website itself is the invitation; no image/PDF card uploads or card assignment.
- **D-12 — Invitation and session lifecycle.** Organizer invitations expire seven days after issuance. Check the verified email, revocation and expiry before guiding departure and again on acceptance. Departure takes effect independently. Organizer sessions slide for 30 days. Verification links last 24 hours and reset links one hour. Both are single-use. Reset consumes the token on submit and signs out every device. Unverified accounts must verify before sign-in when verification is required. On 8 December 2026, AUTH settled linking in both directions: verified Google sign-in links an existing matching password account, and a Google-only user can add a password through email recovery. See [implemented AUTH safeguards](API-DESIGN.md#21-implemented-behavior-v01-december-2026). Guest invitation and session lifecycle details remain open for V0.3.
- **D-13 — RSVP disabling (confirmed):** retain existing responses privately; block new submissions and RSVP reminders until re-enabled.
- **D-14 — Email failure/notification backlog** (V0.3): Track send outcomes honestly; define whether earlier activity generates notifications when V0.3 launches (recommend no retroactive alerts).
- **D-15 — Dates (confirmed):** optional end date/time, including multi-day events; no automatic rescheduling of events on wedding date change. Local display and exact time entry UI remain design details.

### Deletion and retention — confirmed rules and design boundaries

The following business decisions supersede earlier proposed hard-delete guards. Logical wedding removal is an implementation choice; permanent purge policy remains open.

- **D-07a — Wedding:** any admin can delete after confirmation, never managers; no dual approval. Logically remove wedding and block access/sends, retain records. Last-admin and equal-partner membership removal safeguards stay unchanged.
- **D-07b — Events:** archive/soft-delete even when tasks exist, no hard deletion or cascade. Preserve event and linked records; stop guest access, RSVP and reminders; reject new task writes.
- **D-07c — Planning:** preserve all linked expenses and actual wedding totals, vendor and task history. Keep event and former assignee references; no automatic unassignment, status change or task transfer. New assignments require current membership.
- **D-07d — Guest access:** archived event unavailable; retain RSVP history but exclude from active totals, stop reminders. Previously delivered messages cannot be recalled.
- **D-07e — Media:** archive restricts album and QR access, retains photos; removal hides moderated photos. Permanent purge policy remains open; previously downloaded copies cannot be recalled.

Approve the foundation decisions first; the rest can be settled when their release is approaching. Do not interpret this list as requiring all future functionality in V0.1.

### Approved business rules — December 2026

These rules supersede earlier recommendations. They apply across the product; technical implementation details below are design choices, not new product features.

- **Event removal:** archive/soft-delete the event, never hard-delete it. Any number of linked tasks (including completed tasks) may remain attached. Keep all task, expense, vendor, RSVP, photo and activity records; exclude archived events and their tasks from active planning, guest schedules and reminders. Keep recorded expenses in wedding totals. Organizers can inspect retained history. No new tasks or other active event mutations on an archived event. Recheck the event state at write time to avoid concurrent archive/write races. No automatic restoration or new archive-management feature is required.
- **Task transfer and assignment:** every task has exactly one event; no move/copy feature in the MVP. Recreate manually in another active event if needed. When an assignee leaves, retain the historical assignee reference/name, revoke their access and allow remaining organizers to update task status or explicitly reassign to a current member. Do not automatically clear the assignee or change status/deadline. New assignments require current membership.
- **Wedding removal:** any current admin may delete the wedding after explicit confirmation; managers cannot. No partner co-approval or waiting period. Use a non-destructive logical removal as the MVP implementation choice (blocks all organizer/guest/QR access and future sends; retain underlying records); release all current memberships and retain historical references. Removed data is inaccessible and cannot be restored through the application. Permanent purge policy remains open. No change to the existing equal-partner membership-removal safeguard or last-admin rule.
- **Dates:** event end date/time is optional; if specified, validate it is after start, with no same-day or maximum-duration restriction. Existing event dates and task deadlines do not automatically change when the wedding or event date changes.
- **RSVP:** enabled by default, admin may disable; one simple response and allowed headcount per invited active event. Disabling blocks submissions and RSVP reminders but preserves prior responses privately; event reminders are independent. Archive removes the event from active RSVP totals, not history. Decline/nonresponse does not revoke invitations.
- **Unified wedding website & digital invitations:** V0.3 ships one publishable personalized site with a default theme; V0.4 extends the same feature with theme choices/customization and livestreams. No separate invitation card feature, image/PDF card uploads, card designer, or generated card downloads. Admin publishes before sending/sharing; unpublished/draft site denies all guest access including RSVP and media via website; organizer preview remains private. Existing valid links resume on republication; event data is live, published presentation is separate. Sharing still uses individual guest links, email, WhatsApp and copy. A guessed slug does not authorize access.
- **Gallery:** anyone holding an enabled, explicitly shared album QR/link may view verified photos and upload to that album without an account or invitation. This is an intentional narrow exception to invitation-based photo visibility, not a public directory, event schedule or wedding-wide access. Normal guest website access remains event-scoped. Warn organizers that sharing a QR grants album viewing to holders, including forwarded recipients; keep other albums, unrelated event details, guest lists and organizer tools private. Admins/managers may download; guests need explicit organizer approval tied to a valid guest identity/link and album scope. QR alone never grants the app's download feature. Viewing cannot prevent screenshots or saving image data. Verify files immediately on completion, show successful verified uploads without a manual approval queue; organizers may hide/remove unsuitable photos. Archived events/albums or removed weddings revoke QR access and stop new uploads. For consistency, this design treats unpublished wedding sites as unavailable and independent album QR links as a separately controlled channel (not an unpublished website bypass). Confirm whether unpublishing should also suspend independent QR links before launch. Exact storage limits and grant UX remain open.


## 12. Delivery governance and release gates

- Use stable functional requirement IDs (`FR-<AREA>-NNN`) and linked acceptance criteria in every release. Requirements are cumulative; record explicit changes in version control.
- Priority defaults to Must for the approved scope; optional user configuration is not optional implementation. Proposed decisions are marked as such. No technical endpoints or schema are mandated by these PRDs.
- Before implementation, approve the relevant release scope and unresolved decisions, and design shared architecture with awareness of all V0.x modules. Avoid implementing future modules without need.
- Before each release, demonstrate user journeys; pass acceptance, authorization and prior-release regression checks; handle error states; update docs and complete a security review proportional to the new functionality.
- Before the V1.0 MVP release, run an end-to-end pilot across organizer and guest journeys using non-sensitive test data, confirm privacy boundaries and document known limitations. Treat defects or missing Must requirements as blockers, not silently deferred scope.

## 13. Document control

These Markdown specifications follow the independent Make My Marriage discussion. The original course PRD is not a source of requirements. The unified invitation/site reduces distinct functional areas to 16; existing requirement identifiers remain for traceability. Technical design is separate.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved navigation, narrative examples, product relationships, manual release checks and decision clarity. No scope changes. Architecture, database modelling and implementation specifications have not been created.

**Revision 1.2:** Replaced multi-wedding workspace management with one wedding per registered user; independent weddings for separate families remain supported. Removed wedding selection and switching and updated onboarding, permissions, and acceptance coverage. All other MVP areas and the release roadmap remain unchanged.


**Revision 1.3:** Confirmed standard guest CSV import and Google Contacts CSV compatibility for V0.3; deferred direct contact integrations and email queue infrastructure. Aligned product release labels with the approved V0.1–V0.5 roadmap and V1.0 MVP, and refreshed the high-level technology stack reference. No system design has been added.


**Revision 1.4:** Reverted specialized Google Contacts CSV import; retained standard wedding guest CSV import and manual guest entry. Phone and email remain optional; WhatsApp handles recipient selection for each personalized invitation. Direct contact integrations remain outside MVP. No release or other feature scope changes.


**Revision 1.5:** Confirmed event-specific tasks; removed root-level tasks, clarified aggregate views, and recorded linked-event deletion and removed-assignee recommendations under D-07. The remaining 16 functional areas and release milestones are unchanged.

**Revision 1.6:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

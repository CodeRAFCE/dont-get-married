# Make My Marriage — PRD V0.2: Wedding Planning & Finances

| Field | Value |
|---|---|
| Product release | V0.2 |
| Document revision | 1.4 — business decision alignment |
| Status | Draft for product-owner review |
| Updated | 5 December 2026 |
| Parent | [Master PRD](MASTER-PRD.md) |
| Prerequisite | [V0.1 Foundation](PRD-V0.1-Foundation.md) |

## Contents

[Release objective and scope](#1-release-objective-and-scope) · [User flows](#2-user-flows) · [Functional requirements](#3-functional-requirements) · [Business rules and edge cases](#4-business-rules-and-edge-cases) · [Acceptance criteria](#5-acceptance-criteria) · [Decisions to review](#6-decisions-to-review) · [Quality and release gate](#7-quality-and-release-gate)

**Decision baseline:** See [Master PRD](MASTER-PRD.md#11-decision-register) for confirmed December 2026 rules. Prior proposed rules are superseded by this revision; historical revision notes are retained for traceability.

## 1. Release objective and scope

Enable wedding organizers to manage responsibilities, record spending, maintain vendor contacts, discover vendors and understand changes in their wedding.

**In scope:** Event-specific task planner, simple expense tracker and optional overall wedding budget, wedding-specific vendor directory, location/category-based vendor discovery, read-only activity history UI. Extend dashboard with relevant statistics. Payer tracking has been explicitly removed; actor in an activity record is not the payer.

**Out of scope:** Standalone/root-level wedding tasks, payer/contribution breakdown, payment schedules, split expenses, invoices/receipt uploads, budgets per event, marketplace, booking, vendor accounts, contracts, quotations, in-app payments, guest-facing features. All requirements are Must unless marked proposed.

## 2. User flows

- **Assign task:** Events → select an existing event → add task → choose optional assignee/deadline → save → organizer updates status → dashboard refreshes.
- **Record expense:** Expenses → add entry → enter amount/category/date and optional event/vendor → save → total and budget update.
- **Discover and save vendor:** Discover → enter location/category → submit → inspect result → save allowed contact/reference → edit local details in My Vendors.
- **Add vendor manually:** My Vendors → add → enter name/category and known details → save → optionally reference vendor in expense.
- **Review changes:** Activity Logs → view recent actions → filter → inspect actor/action/time.


### Example: a day of planning

A manager opens Reception and assigns “Confirm catering menu” to Rahul, due next Friday. The family records ₹75,000 for photography and ₹1,25,000 for venue hire. With an optional ₹10,00,000 budget, total recorded expenses are ₹2,00,000 and remaining budget is ₹8,00,000. A vendor’s agreed cost does not count as spending until an expense is entered. The family can look for photographers in the wedding city, save an eligible result and see who changed the contact in Activity Logs. A Reception starter checklist could include confirming catering, seating and stage decoration; a Haldi checklist could contain different suggestions.

## 3. Functional requirements

### TASK — Task planner

**User story:** As a family organizer, I want to assign tasks within a particular event and see their status so responsibilities do not get forgotten.

- **FR-TASK-001** — Admins/managers can create, view, edit and delete tasks within an existing active event. Each task must belong to exactly one event in the same wedding. No root-level tasks.
- **FR-TASK-002** — Assign a task to an active wedding organizer; allow unassigned tasks; retain existing former-assignee reference when membership is removed; support To Do, In Progress and Completed statuses and Low/Medium/High priorities.
- **FR-TASK-003** — Show tasks within each event. The consolidated Task Planner may group/filter active event tasks by status, assignee, event and priority, including My Tasks and completed tasks; creating a task always requires selecting an existing event.
- **FR-TASK-004** — Provide simple editable starter checklist suggestions for a selected event; adding the same suggestion repeatedly to that event must not create duplicates. The same suggestion may be used in another event. No complex project-management features.
- **FR-TASK-005** — Dashboard aggregates completion counts and upcoming incomplete deadlines across active events, without double counting. Capture meaningful changes for activity history. Task assignment notifications become available in V0.3.

| Field | Rule |
|---|---|
| Title | Required, non-empty. |
| Description | Optional. |
| Assignee | Optional active member of same wedding on assignment; preserve historical assignee on removal. |
| Event | Required; existing active event belonging to the same wedding at creation; retain reference on archival; fixed event association. |
| Due date | Optional valid date; overdue tasks remain visible. |
| Priority / status | Supported values only; initial defaults proposed: Medium / To Do. |

### EXP — Expense tracker

**User story:** As an organizer, I want to record and review actual expenses against an optional budget without maintaining separate spreadsheets.

- **FR-EXP-001** — Admins/managers can add, view, edit and delete expense entries within their own wedding.
- **FR-EXP-002** — Record title, amount, category and expense date; allow optional related event, related saved vendor and notes. Support custom categories.
- **FR-EXP-003** — Maintain one optional overall wedding budget. Calculate recorded expense total and, when budget exists, remaining amount = budget minus total; show overspend clearly rather than clamping to zero. No event budget allocation.
- **FR-EXP-004** — Display list, category and event breakdown, with basic filters. Dashboard shows total expenses and optional budget usage. Use INR formatting.
- **FR-EXP-005** — Record organizer who performs changes via activity history, without tracking who paid. Never add payer or contribution tracking to the expense model or UI.
- **FR-EXP-006** — Proposed (D-02): export wedding expenses as CSV after confirmation of bulk operations scope.

| Field | Required? | Validation |
|---|---|---|
| Expense title | Yes | Non-empty. |
| Amount | Yes | Positive INR amount; use consistent currency precision. |
| Category | Yes | Existing or custom wedding category. |
| Expense date | Yes | Valid date. |
| Event / vendor | No | References belong to current wedding. |
| Notes | No | Safely rendered text. |
| Overall budget | No | Positive INR amount if set. |

Expense entries represent recorded spending, not a payable ledger. Vendor agreed costs are informational and must not automatically inflate recorded expense totals.

### VND — My Vendors

**User story:** As an organizer, I want all booked or considered vendor contact information in their wedding.

- **FR-VND-001** — Admins/managers can manually add, view, edit and remove a wedding-specific vendor contact. No vendor login.
- **FR-VND-002** — Support vendor name, service category, contact information, associated events, optional agreed cost, booking status and notes.
- **FR-VND-003** — List/search/filter saved vendors by name, category and booking status; vendor information can be associated with expenses without duplicate entry.
- **FR-VND-004** — Save discovered vendors into My Vendors using permitted provider data/identifiers and organizer-supplied information. Prevent duplicate saves of the same external ID in one wedding.
- **FR-VND-005** — Keep manual vendor management available independently of external search. Show saved vendor count on dashboard if useful.

| Field | Rule |
|---|---|
| Vendor name / category | Required; custom categories permitted. |
| Contact person, phone, email, address, website | Optional; validate format when entered. |
| Associated events | Optional, same wedding only. |
| Agreed cost | Optional, valid non-negative INR; informational. |
| Booking status | Simple status, e.g. Considering / Booked (exact labels proposed). |
| Notes | Optional. |
| External provider ID | Optional, used for duplicate prevention and permitted reference. |

### DISC — Discover Vendors

**User story:** As an organizer, I want to search for wedding service providers near the wedding location and save relevant contacts.

- **FR-DISC-001** — Offer location-based search and service category filters for wedding vendors; default to the wedding location if available and allow changing it.
- **FR-DISC-002** — Search via a third-party local business discovery API; show available business name, category, rating, address, contact details, website and map link subject to provider support and authorized fields. Missing information is not fabricated.
- **FR-DISC-003** — Allow saving a result to My Vendors; clearly distinguish saved from unsaved results and handle duplicates. The saved contact remains usable when discovery is down, within provider storage rules.
- **FR-DISC-004** — Trigger search on explicit submission, show loading/empty/error states and handle quota exhaustion or API failure. Manual vendor creation stays available.
- **FR-DISC-005** — Apply provider-required attribution, data retention and display restrictions; protect API credentials, restrict request frequency and monitor costs.

**Provider decision D-06:** Google Places API (New) is the selected provider. Confirm cost/quotas, terms, permitted fields and storage policy during system design. Do not assume permanent storage of all provider-derived fields. Save stable allowed IDs and independently entered contact details; fetch restricted fields as permitted. No promise of live vendor results without a working configured provider.

### LOG — Activity history

**User story:** As an organizer, I want to see what changed and who performed the action so I can coordinate with my family.

- **FR-LOG-002** — Display wedding-specific activity records captured since V0.1, newest first; include actor, role at action time where available, action, module, affected record and timestamp.
- **FR-LOG-003** — Record meaningful supported create/update/delete actions across tasks, expenses, vendors and foundation modules. Extend coverage as releases introduce guest invitations, RSVP and media. No every-click logging.
- **FR-LOG-004** — Allow admin and manager to view and filter activity history by module/date or actor; no edit/delete/undo actions. Guests cannot access activity history.
- **FR-LOG-005** — Do not include secrets, raw tokens or unnecessary private data in history descriptions; retain meaningful references to removed records as allowed by privacy policy.

## 4. Business rules and edge cases

Both admins and managers have planning privileges; all operations require active wedding membership and validate related records. Managers cannot access admin-only configuration. The optional overall budget is a planning figure editable by organizers within the expense module; it is not a payment or spending restriction.

- **No events yet:** Display an empty state and prompt the organizer to create an event first. Do not permit root-level task creation.
- **Missing, invalid, foreign or deleted/restricted event:** Reject task creation or mutation; never expose another wedding’s information. If an event was removed while a form was open, refresh and show that the event is unavailable.
- **Event archival with tasks:** allow archival even with completed or incomplete tasks; retain linked tasks and expenses, omit archived tasks from active totals and reject further active task writes. Serialize competing archive and task operations.
- **Wrong event selected:** event link is fixed; create a new task manually in the correct active event. No move or copy feature.
- **Assigned member removed:** preserve original assignee reference and task/status; former member loses access. Current organizers can manage status or explicitly reassign to a current member.
- **Event date changes:** Keep tasks attached; do not silently shift due dates. Organizer can edit deadlines; show overdue tasks normally.
- **Checklist retry / repeated save:** Avoid duplicate starter tasks within the same event, including concurrent insertion. The same suggestion may be used in different events.
- **Task count changes:** Update event and dashboard totals from persisted records after creation, deletion or status changes; deleted tasks do not count, while activity history remains.
- **Past due task:** Show overdue state until completed.
- **Expense exceeds remaining budget:** Accept valid expense; show overspend.
- **No budget set:** Show recorded spending only; no misleading remaining budget.
- **Delete expense or edit amount:** Recalculate totals from persisted entries; activity reflects change.
- **Expense has no event/vendor:** Valid general wedding expense.
- **Vendor/event removed while linked:** preserve financial records and totals; retain historical reference. Archive event without detaching tasks.
- **Search unavailable/empty:** Explain failure or no results; keep directory and manual creation usable.
- **External result saved twice:** No duplicate vendor; offer existing saved record.
- **Activity actor later removed:** Historical action remains identifiable under approved retention policy.

## 5. Acceptance criteria

**AC-11-01** — FR-TASK-001, FR-TASK-002, FR-TASK-003

- **Given:** Organizer, active event and active assignee
- **When:** They create, assign and complete a task within that event
- **Then:** Status persists; the task belongs to that event and filtered views/My Tasks reflect it.

**AC-11-02** — FR-TASK-004, FR-TASK-005

- **Given:** Two active events and starter suggestions
- **When:** A checklist is added twice to one event and once to another, and tasks are completed
- **Then:** No duplicate starter records within an event; both events can have the suggestion and dashboard counts and deadlines are correct.

**AC-11-03** — FR-EXP-001, FR-EXP-002, FR-EXP-004

- **Given:** Two valid INR expenses
- **When:** Organizer records/edits/deletes them
- **Then:** Total and breakdown reflect stored amounts; invalid amount or unrelated event is rejected.

**AC-11-04** — FR-EXP-003, FR-EXP-005

- **Given:** Budget below recorded expenses
- **When:** Organizer opens overview
- **Then:** Overspend is accurate; no payer fields or contribution totals appear.

**AC-11-05** — FR-VND-001, FR-VND-002, FR-VND-003, FR-VND-005

- **Given:** Known local service provider
- **When:** Organizer adds contact and links an expense
- **Then:** Vendor is saved; expense references it; agreed cost is not counted automatically.

**AC-11-06** — FR-DISC-001, FR-DISC-002, FR-DISC-003, FR-VND-004

- **Given:** Configured search provider returns valid result
- **When:** Organizer searches and saves result twice
- **Then:** Relevant available fields render; exactly one saved vendor exists.

**AC-11-07** — FR-DISC-004, FR-DISC-005

- **Given:** API fails or quota is exhausted
- **When:** Search submitted
- **Then:** Clear failure state, no fabricated data; manual vendor creation remains usable.

**AC-11-08** — FR-LOG-002, FR-LOG-003, FR-LOG-004, FR-LOG-005, FR-EXP-005

- **Given:** Organizers perform changes across releases
- **When:** Activity history is opened
- **Then:** Correct scoped history appears, cannot be edited, and does not expose secrets or imply payer identity.

**AC-11-09** — all requirements (cross-wedding authorization)

- **Given:** Organizer with access only to wedding A
- **When:** Attempts to reference or read records in wedding B
- **Then:** Denied without revealing wedding B data.

**AC-11-10** — FR-EXP-006 (proposed)

- **Given:** CSV export approved
- **When:** Organizer exports expenses
- **Then:** Only authorized wedding rows and accurate amounts are exported.

**AC-11-11** — FR-EXP-003, FR-EXP-004

- **Given:** A wedding has recorded expenses but no overall budget
- **When:** An organizer opens Expenses or the dashboard
- **Then:** The total is accurate and no remaining-budget or utilization figure is displayed.

**AC-11-12** — FR-EXP-001, FR-VND-003, FR-TASK-002

- **Given:** A linked event, vendor or assignee is being removed
- **When:** An organizer confirms an allowed removal
- **Then:** Expense records and totals are retained, event tasks remain linked to archived event; removed assignee remains identifiable and cannot access wedding.


**AC-11-13** — FR-TASK-001, FR-TASK-003

- **Given:** No active event, a missing event, or an event belonging to another wedding
- **When:** An organizer attempts to create a task or submits a stale event form
- **Then:** Creation is blocked, no foreign event is disclosed, and no orphan task is stored.

**AC-11-14** — FR-TASK-001, FR-TASK-004, FR-TASK-005; FR-EVT-005 (D-07 event archival)

- **Given:** An event has an incomplete or completed task, or a concurrent task creation is in progress
- **When:** The organizer attempts to delete the event
- **Then:** Archive succeeds regardless of linked tasks. Existing records retained, active counts exclude archived tasks, and concurrent operations cannot create or change a task after archival.

**AC-11-15** — FR-TASK-002, FR-TASK-005 (D-07c confirmed assignee rule)

- **Given:** An event task has an assignee who is removed, or the event date changes
- **When:** The permitted change is saved
- **Then:** Task remains linked to event and original assignee; no automatic status or due date change. Remaining organizers can manage it.

## 6. Decisions to review

**Before implementation:** Review D-02 expense CSV export and D-06 Places limits/terms. Event archive, fixed event association, former-assignee retention and financial preservation are confirmed.

## 7. Quality and release gate

Apply shared NFRs, especially financial integrity, external dependency resilience and authorization. Test currency totals, duplicate saves, provider outages and accessible mobile views. Keep discovery and contact directory independent.

**Definition of done:** V0.1 regression passes; event-specific task management (no root tasks or orphans), expense tracking/budget, manual vendor directory, configured discovery and read-only activity history work with authorized users. Provider limits/terms are verified and confirmed archival/assignee/financial retention rules pass; D-02 expense export is approved or explicitly deferred. No payer tracking or marketplace functionality is present.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved readability, examples and acceptance coverage; preserved the agreed feature scope. Proposed defaults remain subject to review.

**Revision 1.2:** Aligned terminology and inherited wedding membership rules with the Master PRD revision 1.2; no feature scope changes in this release.


**Revision 1.3:** Renumbered to V0.2; made event association mandatory for all tasks, including starter checklists, and clarified consolidated task views. Added acceptance coverage and proposed D-07b/c lifecycle safeguards. Existing functional and acceptance IDs are preserved. Other planning features are unchanged.

**Revision 1.4:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

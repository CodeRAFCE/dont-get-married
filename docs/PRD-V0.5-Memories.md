# Make My Marriage — PRD V0.5: Wedding Memories

| Field | Value |
|---|---|
| Product release | V0.5 (feature complete; V1.0 stable MVP) |
| Document revision | 1.3 — business decision alignment |
| Status | Draft for product-owner review |
| Updated | 5 December 2026 |
| Parent | [Master PRD](MASTER-PRD.md) |
| Prerequisite | [V0.4 Digital Experience](PRD-V0.4-Experience.md) and earlier releases |

## Contents

[Release objective and scope](#1-release-objective-and-scope) · [Key user flows](#2-key-user-flows) · [Functional requirements](#3-functional-requirements) · [Gallery information and access](#4-gallery-information-and-access) · [Business rules and edge cases](#5-business-rules-and-edge-cases) · [Acceptance criteria](#6-acceptance-criteria) · [Decisions to review](#7-decisions-to-review) · [Quality and release gate](#8-quality-and-release-gate) · [Complete MVP acceptance (V0.1–V0.5)](#9-complete-mvp-acceptance-v01v05)

**Decision baseline:** See [Master PRD](MASTER-PRD.md#11-decision-register) for confirmed December 2026 rules. Prior proposed rules are superseded by this revision; historical revision notes are retained for traceability.

## 1. Release objective and scope

Give couples and families a private, organized wedding gallery where authorized guests can contribute photos without accounts. Preserve event-specific access and keep memories available after the wedding.

**In scope:** Event albums, custom albums, bulk photo upload by organizers and guests, mobile upload flow, album QR codes, viewing, moderation/removal, downloads, compression and storage safeguards. Integrate gallery into private themed site, dashboard and activity history.

**Out of scope:** Video uploads, face recognition, AI tagging, automatic duplicate recognition, public galleries, photo comments/social features, native app and unlimited/guaranteed permanent hosting. All requirements are Must unless marked proposed.

## 2. Key user flows

- **Create album:** Organizer → Photo Gallery → select event album or create custom album → configure scope/upload availability → save.
- **Upload as guest:** Valid invite or album QR → authorized upload destination → select multiple photos → optionally enter name → upload → view per-file result.
- **Browse gallery:** Guest opens personalized website → authorized albums → photos; no restricted albums or counts.
- **Moderate:** Organizer opens album → select inappropriate photo → confirm removal → photo no longer available.
- **Download:** Organizer selects photo or entire album → authorize → download supported media/archive; guest follows approved D-05.
- **Print QR:** Organizer selects enabled album → generate/download QR → print/share → later disable or rotate if necessary.


### Example: sharing photos at the venue

A guest at Reception opens an authorized album and uploads photos. A separately shared album QR lets any holder view/upload to that album without an invitation; it does not grant other album access, invitation/event details or download privileges. Normal invitation access still follows event scope.

## 3. Functional requirements

### GAL — Albums and gallery organization

**User story:** As an organizer, I want photos grouped into ceremonies and custom albums so that memories are easy to find and access is controlled.

- **FR-GAL-001** — Provide private wedding gallery with automatically created event album for every existing/new active event; backfill existing events once on enabling V0.5 and prevent duplicate default albums.
- **FR-GAL-002** — Admins/managers manage custom albums and event/general association. Normal site access inherits event or explicit guest scope; an enabled shared QR is a separate album-only view/upload capability.
- **FR-GAL-003** — Invitation-site guests see assigned event/explicitly scoped general albums only. An enabled shared album QR grants any holder view/upload to that specific album, not other albums or private wedding details. Media access checks either current capability; download requires organizer or approved guest permission.
- **FR-GAL-004** — Organizers can browse all wedding albums, view photos, manage gallery/guest upload availability and moderate/remove photos. Guests cannot delete photos; organizers handle removal.
- **FR-GAL-005** — Display photo count per authorized album; use loading/empty states and incremental gallery loading. Guests never see global counts that reveal excluded albums.
- **FR-GAL-006** — Admins/managers can download individual photos/full albums; a guest may download only with explicit organizer approval and valid matching guest/album access. QR alone never grants download action.

### Guest and organizer photo upload

**User story:** As a guest, I want to contribute multiple photos from my phone with minimal steps and no registration.

- **FR-GAL-007** — Allow authorized organizer and guest bulk image upload to an allowed album; guest opens valid invitation/gallery access or appropriate album upload link. Optional contributor name; no guest account.
- **FR-GAL-008** — Validate file type, content and size; enforce configured per-file, batch and storage limits; compress/optimize photos per approved D-09 media policy. Reject unsupported files, including video.
- **FR-GAL-009** — Show upload progress and clear per-file success/failure, allow retry of failed items without silently duplicating completed uploads. Do not claim success before file and metadata are available.
- **FR-GAL-010** — Verify uploads on completion and display verified photos immediately to eligible viewers; no manual approval queue. Admins/managers can hide/remove unsuitable photos; guests cannot delete.
- **FR-GAL-011** — Store photo content in protected media storage and metadata separately as appropriate; no unrestricted public media URLs. Access checks apply to thumbnails, originals, album archives and uploads. Technical design selects storage provider and secure delivery mechanism.

### QR sharing and retention

- **FR-GAL-012** — Generate printable/shareable album QR codes for enabled view/upload; warn that anyone holding/forwarded the QR can see that album. No organizer tools or unrelated albums.
- **FR-GAL-013** — Shared QR grants view/upload to that one album without registration/invitation, subject to current album/wedding settings. No organizer tools, other album access, event schedule or download privilege; QR is not identity proof.
- **FR-GAL-014** — Organizers can disable view/upload independently or revoke/rotate QR; later requests and in-flight upload completion recheck scope. Archived event/album or removed wedding revokes access.
- **FR-GAL-015** — Retain gallery after wedding date; authorized access and downloads remain available unless disabled/revoked or media removed. No auto-expiry solely because the wedding has ended.
- **FR-GAL-016** — Extend dashboard with authorized organizer photo count and activity log with meaningful gallery actions (album creation/edit/removal, moderation, upload sharing changes and relevant upload activity). Avoid excessive per-file notifications or exposing raw tokens.

## 4. Gallery information and access

| Field / entity | Product rule |
|---|---|
| Album name | Required, non-empty. Event album defaults from event name. |
| Associated event | Required for event albums; optional for custom/general albums. |
| Album access scope | Normal site uses event/explicit guest scope; separately shared QR authorizes view/upload of that one album. Not a public directory. |
| Guest upload availability | Organizer-controlled. Disabling upload does not automatically delete photos. |
| Contributor display name | Optional; informational and not verified for account-free uploads. |
| Photo | Supported image type, within approved limits; includes upload time and album association. |
| Visibility / moderation | Verified upload visible immediately; organizer moderation/removal. |

**Confirmed D-05/D-08:** Anyone holding enabled album QR can view/upload to its album; normal invitation remains event-scoped. Download only organizers or explicitly approved guests with a valid identity link and album scope. A viewable image can still be saved/screenshotted. Never disclose unrelated wedding data.

## 5. Business rules and edge cases

- **Existing events when V0.5 launches:** Exactly one default album per active event; repeated backfill does not duplicate.
- **Reception-only guest:** no Haldi album via invitation/site unless separately given a valid Haldi album QR; QR grants only Haldi album view/upload, not its invitation/schedule or other albums.
- **QR scanned without invitation:** enabled QR opens only its album for view/upload, no download or unrelated content.
- **Guest uploads unsupported/oversized image:** Reject affected item with readable reason; valid files can continue where safe.
- **Upload interrupted or retried:** Show failed/pending state; retry failed files without silent duplicates.
- **Upload disabled / QR revoked during upload:** Reject new unauthorized writes; handle in-flight completion safely without exposing assets.
- **Storage quota reached:** Clear error; prevent uncontrolled charges; organizers retain access to existing authorized data.
- **Guest tries to delete photo:** Deny; only organizers moderate/remove.
- **Event/album archived:** retain photos, disable corresponding album/QR access, no automatic purge.
- **Guest event invitation removed:** invitation-based album access and guest download denied; independent shared album QR may still grant view/upload unless revoked. Previously saved files cannot be recalled.
- **Wedding date passes:** Gallery remains retained and available according to current permissions.
- **Photo contains another event despite being uploaded to authorized album:** Organizer can remove/move as permitted; upload flow warns contributors about correct album and sensitive content. No automated semantic classification is included.

## 6. Acceptance criteria

**AC-14-01** — FR-GAL-001, FR-GAL-002

- **Given:** Wedding with events before and after launch
- **When:** Gallery initialized twice and new event added
- **Then:** Each active event has exactly one default album; authorized custom album can be created.

**AC-14-02** — FR-GAL-003, FR-GAL-005, FR-GAL-011

- **Given:** Reception-only guest without a Haldi QR
- **When:** They browse gallery or request Haldi metadata/photo/thumbnail/archive directly
- **Then:** Only permitted content returned; every restricted request denied.

**AC-14-03** — FR-GAL-004, FR-GAL-010

- **Given:** Organizer and uploaded photo
- **When:** Organizer removes photo, guest tries to delete another
- **Then:** Authorized removal reflected in gallery; guest deletion denied.

**AC-14-04** — FR-GAL-007, FR-GAL-008, FR-GAL-009

- **Given:** Authorized account-free guest chooses multiple files
- **When:** Upload includes valid and invalid files, then retry
- **Then:** Valid images saved to correct album, invalid items rejected, accurate progress and no silent duplicates.

**AC-14-05** — FR-GAL-006, FR-GAL-011

- **Given:** Organizer requests full album download
- **When:** Download generated
- **Then:** Organizer receives authorized assets; guest download requires explicit approved identity and album scope, QR-only visitor denied.

**AC-14-06** — FR-GAL-012, FR-GAL-013

- **Given:** Album has a valid QR link
- **When:** Visitor scans without guest account
- **Then:** One album opens for viewing/upload only; no downloads, organizer data or other albums.

**AC-14-07** — FR-GAL-014

- **Given:** Organizer disables uploads or revokes QR
- **When:** Visitor attempts upload using prior link
- **Then:** New upload denied with clear neutral message; existing photos unaffected.

**AC-14-08** — FR-GAL-008, FR-GAL-009, FR-GAL-011

- **Given:** Storage failure or quota reached
- **When:** Guest uploads images
- **Then:** Bounded failure, honest feedback, no uncontrolled repeated writes or inaccessible metadata.

**AC-14-09** — FR-GAL-015, FR-GAL-016

- **Given:** Wedding date has passed
- **When:** Authorized guest/organizer revisits
- **Then:** Retained content accessible under current scope; organizer dashboard/history reflect meaningful changes.

**AC-14-10** — FR-GAL-003, FR-GAL-011

- **Given:** Guest's event assignment is removed
- **When:** Guest revisits saved media/download URL
- **Then:** Guest invitation and download routes deny removed event scope; independently valid QR can still grant view/upload to its single album until revoked. Previously saved files cannot be recalled.

**AC-14-11** — FR-GAL-004, FR-GAL-007, FR-GAL-015

- **Given:** An organizer changes gallery viewing or guest-upload availability
- **When:** A guest attempts to browse or upload
- **Then:** Only the permitted action is available under current settings; existing images are not automatically deleted.

**AC-14-12** — FR-GAL-009, FR-GAL-011, FR-GAL-014

- **Given:** A guest starts an upload before QR access is revoked
- **When:** The upload completes after revocation
- **Then:** The revoked access cannot produce a newly accessible photo; any partial upload is handled safely and the guest receives an honest result.


**AC-14-13** — FR-GAL-003, FR-GAL-006, FR-GAL-010, FR-GAL-013

- **Given:** Anonymous holder of an enabled album QR, an approved guest, and an unapproved guest
- **When:** Each views/uploads and tries to download, and the event is archived
- **Then:** QR holder can view/upload to that album only; verified photos appear immediately; downloads only available to organizers and approved guests with valid album scope; archive revokes all access and retains photos.

## 7. Decisions to review

**Before implementation:** D-05/D-08 view/upload, approval-based downloads and immediate verification confirmed. Review D-09 media constraints, remaining retention/purge policy and exact guest download grant UI. Independent QR versus unpublished website behavior is an explicit design assumption pending confirmation.

## 8. Quality and release gate

Apply shared NFRs with emphasis on mobile bulk upload, file safety, protected media delivery, quota controls and usable large galleries. Validate supported images, size/count limits, upload retries, media authorization, QR capability revocation and album export. Set numerical limits and provider details in technical design; no unlimited-storage promise.

**Definition of done:** Organizer/guest and QR album-specific view/upload works with immediate verification, no unauthorized other-album disclosure, downloads restricted to organizers/approved guests, archival/QR revocation preserves records and blocks access. Verify D-09 limits and cumulative regression.

## 9. Complete MVP acceptance (V0.1–V0.5)

The following are release-family completion gates, not extra feature modules:

- **Couple and family setup:** A couple and manager collaborate on one wedding; each registered user belongs to at most one wedding. Returning organizers open their dashboard directly, and an independent wedding with separate accounts remains inaccessible to them.
- **Planning:** Create multiple ceremonies, tasks, expenses/budget and saved vendors; search provider works or returns honest bounded failure; activity history visible.
- **Guest communication:** Guest groups receive personalized links; selective ceremonies remain private; optional RSVP and event/reminder settings work independently.
- **Digital experience:** Theme changes preserve links and permissions; authorized event livestream works where YouTube permits.
- **Memories:** Authorized guests upload images from mobile; album access, QR sharing, moderation and downloads obey policy.
- **Security and integrity:** No unauthorized cross-wedding/event/media data access; valid counts/totals; no unsafe ownership or deletion paths.
- **Operational readiness:** Recovery, quotas, configuration, error handling and backup procedures reviewed for use with actual wedding data.

V0.5 completes the 16-area MVP (website and digital invitations unified). V2.0 scope is intentionally not defined; review the future backlog and pilot feedback before selecting new features.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved readability, examples and acceptance coverage; preserved the agreed feature scope. Proposed defaults remain subject to review.

**Revision 1.2:** Aligned terminology and inherited wedding membership rules with the Master PRD revision 1.2; no feature scope changes in this release.

**Revision 1.3:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

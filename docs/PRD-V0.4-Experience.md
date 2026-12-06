# Make My Marriage — PRD V0.4: Digital Wedding Experience

| Field | Value |
|---|---|
| Product release | V0.4 |
| Document revision | 1.3 — business decision alignment |
| Status | Draft for product-owner review |
| Updated | 5 December 2026 |
| Parent | [Master PRD](MASTER-PRD.md) |
| Prerequisite | [V0.3 Guests & Invitations](PRD-V0.3-Guests.md) and earlier releases |

## Contents

[Release objective and scope](#1-release-objective-and-scope) · [Key user flows](#2-key-user-flows) · [Functional requirements](#3-functional-requirements) · [Business rules and edge cases](#4-business-rules-and-edge-cases) · [Acceptance criteria](#5-acceptance-criteria) · [Decisions to review](#6-decisions-to-review) · [Quality and release gate](#7-quality-and-release-gate)

**Decision baseline:** See [Master PRD](MASTER-PRD.md#11-decision-register) for confirmed December 2026 rules. Prior proposed rules are superseded by this revision; historical revision notes are retained for traceability.

## 1. Release objective and scope

Transform the existing private invitation page into a personalized, modern wedding website with a selectable theme and event-level YouTube livestream support. Preserve invitation permissions and existing links.

**In scope:** Extend the existing unified wedding website & digital invitation from V0.3 with three to four predefined themes, content customization, preview/publish controls and event-specific livestream. No separate invitation card feature. Gallery arrives V0.5.

**Out of scope:** Public wedding websites, custom domains, drag-and-drop design, arbitrary HTML/script customization, guest accounts, video hosting/streaming infrastructure, live chat or YouTube API control. All requirements are Must unless marked proposed.

## 2. Key user flows

- **Customize website:** Admin → website settings → select theme → customize safe content → preview → publish.
- **Change theme:** Admin selects another theme → preview → publish; valid guest links and underlying data remain unchanged.
- **Open site as guest:** Existing link → validate publication and guest scope → render published theme and authorized sections; unpublished site denies access.
- **Add livestream:** Organizer → event details → enter supported YouTube URL → save → authorized guest site shows embed or neutral unavailable message.


### Example: publishing a website

An admin chooses a minimal theme, uploads a cover photo and previews the mobile site before publishing. Existing guests open the same invitation links they received in V0.3. A YouTube link added to the Wedding event appears only for guests invited to that event. Switching the theme does not change the invitations, RSVP responses or event permissions.

## 3. Functional requirements

### WEB — Private themed wedding website

**User story:** As a couple, I want a beautiful, personalized wedding website that I can publish without coding or exposing private ceremonies.

- **FR-WEB-001** — Provide one private website per wedding with a unique wedding URL/slug and personalized guest access links. Only valid guest access or authorized organizer membership grants private content. Slug uniqueness is not authentication.
- **FR-WEB-002** — Offer three to four predefined themes sharing the same content and permission logic. Admin selects one active theme; theme changes must not change wedding data, guest scopes or valid invite links.
- **FR-WEB-003** — Admin edits safe content: couple names via wedding settings, cover/selected images, welcome message, optional love story, accent color. No card uploads or arbitrary builder.
- **FR-WEB-004** — Admin previews mobile/desktop and publishes updates. Unpublished site is inaccessible to guests including existing links; no fallback. Republishing resumes still-valid links.
- **FR-WEB-005** — Unified website itself is the personalized invitation, showing invited-event schedule, directions, optional RSVP and authorized streams. V0.5 adds scoped gallery. No separate card or unauthorized/unreleased sections.
- **FR-WEB-006** — Keep the guest website mobile-first, accessible, modern and emotionally considerate. No locked-event messages or references to excluded ceremonies, guest lists, counts or organizer tools.
- **FR-WEB-007** — Only admins can configure/publish themes and website content. Managers may view authorized organizer previews and manage underlying event details through their existing permissions; no website configuration mutation.
- **FR-WEB-008** — Retain website data after the wedding; guests with still-valid authorization retain access to allowed content subject to publishing settings. Record meaningful publishing/content changes in activity history.

### Theme direction (proposed; D-10)

| Theme | Direction |
|---|---|
| Modern Minimal | Neutral tones, generous white space, clean typography. |
| Indian Heritage | Restrained traditional motifs and warm colors. |
| Floral Romance | Soft botanical/pastel accents, approachable layout. |
| Contemporary Luxe | Editorial photography and sophisticated dark or rich tones. |

Final designs are a UI/UX task, not a commitment to four distinct feature implementations. Every theme uses the same sections, accessible controls, authorization rules and content model.

### Content and visibility

| Section | Source / scope |
|---|---|
| Hero | Couple names, safe wedding date, selected cover and welcoming text. |
| Our story | Optional organizer-entered content; no restricted event information. |
| Celebrations | Only events assigned to this guest, ordered chronologically. |
| Invitation | Generated by the unified site; no uploaded card assets. |
| RSVP | Only when enabled; reuse V0.3 workflows and guest scope. |
| Livestream | Only authorized events with a configured supported URL. |
| Gallery | Introduced in V0.5; do not expose before implementation or when unauthorized. |

### LIVE — Event-level livestream

**User story:** As an invited guest who cannot attend in person, I want to watch the relevant ceremony using a provided YouTube livestream.

- **FR-LIVE-001** — Admins/managers can optionally add, replace or remove a YouTube livestream URL on each event. Validate supported YouTube URL formats; do not accept arbitrary iframe/HTML.
- **FR-LIVE-002** — Show embedded YouTube player only on guest pages authorized for that event and when the URL is configured. Multiple events may each have a URL.
- **FR-LIVE-003** — Handle unavailable, private, ended, embedding-disabled or invalid videos with a neutral message and, if appropriate, an authorized link to YouTube. Do not show a stream link to uninvited guests.
- **FR-LIVE-004** — Record configuration changes in activity history. Removing or changing URL updates the authorized website without invalidating the guest invitation link.

**External privacy boundary:** MMM controls who receives its embed/link, not who can access the source video. A YouTube unlisted link can be forwarded, and YouTube private-video access follows YouTube rules. Organizers should understand the provider's visibility settings; the app does not guarantee video confidentiality outside its own pages. No live-stream generation, chat moderation or video API is required.

## 4. Business rules and edge cases

- **Base slug guessed by visitor:** Private content inaccessible without valid invitation or authorized account.
- **Guest invited only to Wedding:** No other event names, URLs, assets or streams are sent to the client.
- **Admin changes theme:** Existing invitations, RSVP history and event assignments unaffected.
- **Website draft/unpublished:** deny all guest website access, including existing links, RSVP and website media. Authorized organizer preview only; resume valid links after publication.
- **Manager attempts theme/publish mutation:** Deny at server even if directly requested.
- **Organizer enters malformed/non-YouTube URL:** Reject safely, no arbitrary iframe injection.
- **YouTube unavailable/embedding disabled:** Neutral fallback for authorized guest; no claim that stream is live.
- **Guest event permission revoked:** Stream URL and event details inaccessible through MMM on subsequent requests; prior external sharing cannot be recalled.
- **Wedding date passed:** Data stays retained; no automatic deletion.

## 5. Acceptance criteria

**AC-13-01** — FR-WEB-001, FR-WEB-005, FR-WEB-006

- **Given:** Guest with valid Reception-only link
- **When:** They visit themed site and request another event directly
- **Then:** Reception appears; excluded content never enters response, direct request denied.

**AC-13-02** — FR-WEB-001, FR-WEB-004

- **Given:** Visitor knows base slug or uses invalid guest link
- **When:** They request website or draft content
- **Then:** No private data; appropriate access/unavailable state.

**AC-13-03** — FR-WEB-002, FR-WEB-003, FR-WEB-004

- **Given:** Admin selects a theme and publishes updated content
- **When:** Guest opens existing link
- **Then:** New presentation renders, existing scope and data unchanged.

**AC-13-04** — FR-WEB-007

- **Given:** Manager tries to publish or edit theme
- **When:** Request submitted
- **Then:** Server denies mutation; manager still can edit permitted event data.

**AC-13-05** — FR-WEB-005, FR-WEB-006

- **Given:** RSVP disabled
- **When:** Guest visits any theme
- **Then:** No RSVP form, no unauthorized or unreleased sections; responsive navigation remains functional.

**AC-13-06** — FR-LIVE-001, FR-LIVE-002, FR-LIVE-004

- **Given:** Authorized organizer adds valid stream URL
- **When:** Invited and uninvited guests open site
- **Then:** Only invited guest receives embed/link; activity recorded; existing links still work.

**AC-13-07** — FR-LIVE-001, FR-LIVE-003

- **Given:** Invalid URL or unembeddable stream
- **When:** Organizer saves or authorized guest views
- **Then:** Invalid input rejected or neutral fallback shown; no arbitrary script/iframe.

**AC-13-08** — FR-WEB-008

- **Given:** Wedding date passes
- **When:** Valid authorized guest revisits
- **Then:** Allowed retained content remains available according to publish/access settings.

**AC-13-09** — FR-WEB-004, FR-WEB-005

- **Given:** An invited guest has a valid link and a website is still a draft or is unpublished
- **When:** The guest opens their link
- **Then:** No guest website or fallback content; neutral unavailable response. Republish resumes still-valid guest link without expanding scope.


## 6. Decisions to review

**Before implementation:** Final theme designs, accent controls and customization UI remain open. Published-only access and unified site with no card feature are confirmed.

## 7. Quality and release gate

Apply shared NFRs and test every theme on mobile/desktop, keyboard navigation, link stability, direct unauthorized resource requests, safe content/URL rendering and YouTube failure modes. Do not make privacy depend on theme-specific frontend hiding.

**Definition of done:** Additional themes extend the same V0.3 unified site; admins preview/publish, existing valid links work when published, no unpublished fallback, only invited event livestreams render. Verify prior regression.

---

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Improved readability, examples and acceptance coverage; preserved the agreed feature scope. Proposed defaults remain subject to review.

**Revision 1.2:** Aligned terminology and inherited wedding membership rules with the Master PRD revision 1.2; no feature scope changes in this release.

**Revision 1.3:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

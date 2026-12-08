# Make My Marriage — System Architecture

| Document field | Value |
|---|---|
| Product | Make My Marriage (MMM) |
| Document revision | 1.2 — business decision alignment |
| Product releases | V0.1–V0.5; V1.0 complete MVP |
| Date | 5 December 2026 |
| Status | Architecture baseline — based on approved decisions |
| Audience | Software engineers, product owner and AI-assisted development tools |
| Product reference | Master PRD revision 1.6 and release-specific PRDs |

## Contents

1. [Purpose and scope](#1-purpose-and-scope)
2. [Technology stack](#2-technology-stack)
3. [System overview](#3-system-overview)
4. [Application architecture](#4-application-architecture)
5. [Database architecture](#5-database-architecture)
6. [Authentication and authorization](#6-authentication-and-authorization)
7. [Routing and wedding URLs](#7-routing-and-wedding-urls)
8. [Guests, invitations and notifications](#8-guests-invitations-and-notifications)
9. [Media architecture](#9-media-architecture)
10. [External integrations](#10-external-integrations)
11. [Security and reliability](#11-security-and-reliability)
12. [Project structure](#12-project-structure)
13. [Deployment and environments](#13-deployment-and-environments)
14. [Testing strategy](#14-testing-strategy)
15. [Incremental release plan](#15-incremental-release-plan)
16. [Architectural non-goals](#16-architectural-non-goals)
17. [Open decisions and next steps](#17-open-decisions-and-next-steps)

## 1. Purpose and scope

Make My Marriage is a private, responsive web application for Indian couples and their families to plan, manage, celebrate and relive a wedding. It combines wedding planning, expenses, vendors, guest invitations, an optional RSVP experience, a themed website and a photo gallery in one product.

The application will be a **full-stack Next.js modular monolith**. One codebase and one deployable application will serve both organizers and guests, with MongoDB Atlas for application data and AWS for hosting and media storage.

The architecture is designed around five principles:

- **Simplicity:** Build only what the MVP needs, using managed services wherever practical.
- **Modularity:** Keep feature logic independent of pages and reusable across releases.
- **Privacy:** Enforce wedding isolation and event-level guest permissions on the server.
- **Maintainability:** Use TypeScript, consistent conventions and testable business logic.
- **Incremental delivery:** Introduce each capability when its PRD release requires it; prioritize free tiers without assuming they are unlimited.

This document defines the shared technical foundation for all 16 functional areas. It is not a database schema, endpoint specification, UI design or deployment runbook. Product behavior remains governed by the PRDs. Items marked proposed or open are not new approved product requirements.

## 2. Technology stack

| Area | Selected technology | Purpose |
|---|---|---|
| Application | Next.js (App Router), React | Frontend and server-side application in one codebase |
| Runtime and language | Node.js LTS, TypeScript | Server execution and type-safe development |
| UI | Tailwind CSS, shadcn/ui, Lucide React | Responsive components and consistent design |
| State | React Context and local state | Lightweight shared and component state |
| Database | MongoDB Atlas | Managed cloud database |
| Data modelling | Mongoose | Models, queries and persistence validation |
| Input validation | Zod | Runtime validation of untrusted inputs |
| Database administration | MongoDB Compass | Authorized inspection and administration |
| Authentication | Custom APIs, JWT, direct Google OAuth | Organizer registration, login and sessions |
| Email | Resend Node.js SDK | Verification, recovery, invitations and reminders |
| Media | Amazon S3 | Private image and document storage |
| Vendor discovery | Google Places API (New) | Location-based business search |
| Guest sharing | WhatsApp share links | Manual sharing without contact access |
| Livestream | YouTube Embed | Event-level external video playback |
| Infrastructure | AWS | Hosting; exact hosting service deferred |
| Source control | Git and GitHub | Code, PRDs and technical documentation |
| Testing | Vitest, Playwright | Unit/integration and end-to-end testing |

Exact dependency versions will be selected and pinned during V0.1 setup. Select a supported Node.js and Next.js combination compatible with the eventual AWS hosting service. No Express server, third-party authentication framework or separate frontend application is required.

## 3. System overview

There are two user experiences but only one application. Organizers work inside a protected dashboard; guests open personalized invitation links and use a private wedding website without registering.

```mermaid
flowchart TD
    O[Admin / Manager] --> UI
    G[Invited guest] --> UI
    subgraph APP[One Next.js application hosted on AWS]
        UI[Organizer dashboard and guest website] --> ENTRY[Server entry points / Route Handlers]
        ENTRY --> GUARD[Authentication, authorization and validation]
        GUARD --> SERVICE[Feature services]
        SERVICE --> DAL[Data access / Mongoose]
    end
    DAL --> DB[(MongoDB Atlas)]
    SERVICE --> S3[Private Amazon S3]
    SERVICE --> R[Resend]
    SERVICE --> P[Google Places API]
    ENTRY <--> OAuth[Google OAuth]
    UI -. authorized embed .-> Y[YouTube]
    R -. verified webhooks .-> ENTRY
    O -. manual sharing .-> WA[WhatsApp]
```

The diagram shows logical responsibilities, not independent services. External providers support specific features; application business rules stay in the monolith. Authorized browser uploads and downloads can go directly to S3 after the server grants temporary access. WhatsApp and YouTube are external user-facing experiences, not hosted messaging or video infrastructure.

**Example:** When an admin creates an event, the server verifies their JWT, loads current wedding membership and permissions, validates the event input, writes the event through Mongoose and records meaningful activity. The dashboard then retrieves the updated wedding-scoped data. The browser never connects directly to MongoDB.

## 4. Application architecture

### Frontend

Use the Next.js App Router with separate layouts for authentication, the organizer dashboard and guest pages.

| Responsibility | Approach |
|---|---|
| Server-rendered pages and data | Server Components calling authorized server-side services |
| Interactive forms, dialogs and tables | Client Components with local state |
| Shared authenticated user / current wedding | React Context with minimal display data |
| Theme preference | Context where necessary |
| Validation | Zod; client feedback where useful, mandatory server checks |
| Shared UI | shadcn/ui components and Tailwind design conventions |

Do not use Context as a second database or a global cache of every guest, event and photo. Refresh server-owned data after changes. The server, not Context, determines permissions.

The organizer dashboard grows with each release. V0.3 ships the unified publishable wedding website and personalized digital invitation with default theme; V0.4 extends the same site with themes/customization and streams; V0.5 adds gallery. Admin alone configures/publishes. Unpublished guest site is inaccessible; organizer preview only.

### Backend

Use Next.js Route Handlers for REST-style APIs, including custom authentication, interactive operations and provider callbacks. Server Components may call the same server services directly rather than make HTTP requests to their own application.

| Layer | Responsibility |
|---|---|
| Server entry points | Parse requests, establish caller context, return consistent responses |
| Security and validation | Authenticate, check current permissions, validate input |
| Feature services | Apply business rules, coordinate related writes and integrations |
| Data access | Execute wedding-scoped Mongoose queries and model operations |
| Integration utilities | Isolate Resend, S3 and Google API configuration and calls |

A protected service must enforce authorization regardless of which entry point invokes it. Keep database models and secrets in server-only modules. Use straightforward feature-specific functions, not a generic repository framework or a dependency-injection system.

## 5. Database architecture

Use a managed MongoDB Atlas cluster, accessed through a server-side connection string and Mongoose. MongoDB Compass connects separately for authorized administration. There is no requirement to install a local MongoDB server or operate MongoDB on EC2.

```text
Next.js server → Mongoose → MongoDB Atlas
MongoDB Compass ──────────→ MongoDB Atlas (authorized administration)
```

Use a shared database per environment. Each wedding-owned record must be associated with the correct internal wedding ID; every protected query must be scoped to that wedding. Do not create a database or cluster per wedding. Reuse connections within the running process and limit connection pools according to the chosen Atlas and hosting plans.

### Core product relationships

- A registered user belongs to **at most one wedding** and has one organizer role in that wedding. Different families can have independent weddings on the platform.
- A wedding has admins and managers, events, expenses, vendors, guests, invitations, notifications and activity history. Every task belongs to exactly one active event in that wedding; there are no standalone wedding tasks. It may also have budget, RSVP and website settings.
- A guest record represents one individual or household, with an allowed headcount and explicit event assignments. The invitation provides guest access, not organizer membership.
- RSVP responses are per invited active event, enabled by default; disable preserves existing responses privately.
- Event and custom albums belong to a wedding and have an explicit visibility scope; independently shared QR grants view/upload only for its specific album. Photos belong to albums; S3 stores file content and MongoDB stores metadata.

Prefer references for records that grow independently, such as guests, events, tasks, expenses, photos and activity history. Tasks remain a separate MongoDB collection with required `weddingId` and `eventId`; server services validate the active event and same-wedding ownership. Starter suggestions are idempotent per event. Small wedding-level settings may be embedded in the wedding document. Final schemas, collection boundaries and indexes belong to the later database design.

The event service derives Upcoming/Ongoing from the scheduled start instant in the event timezone. Completion is an explicit organizer write. Archival overrides completion and freezes the event. Schedule, dashboard and reminder queries share these rules without a timer job. Completed events remain eligible under existing task, guest and media authorization rules.

### Data integrity

- Enforce normalized email and wedding slug uniqueness at the database level; protect single-wedding membership and acceptance against concurrent requests. Use indexes and atomic updates or transactions where needed, not a check-then-write race.
- Validate external inputs with Zod and persistence rules with Mongoose. TypeScript alone does not validate incoming requests.
- Calculate expenses on the server, using an exact money representation (integer minor units is the proposed default). No payer or contribution fields. Calculate attendance from valid scoped responses, without duplicate submissions.
- Archive events with linked tasks, including completed ones; preserve all records and exclude archived tasks/events from active metrics. Keep financial totals, fixed event references and historical assignees. Serialize archive and writes through shared transaction guard. Any admin may logically remove wedding after confirmation; no dual approval. No hard-delete events.
- Capture meaningful activity from V0.1; expose read-only history in V0.2. No undo, raw-token logging or every-click audit.
- Paginate large lists and activity records; add indexes as query patterns become clear. Retain wedding data after the wedding date unless explicitly removed under the approved policy.

## 6. Authentication and authorization

Authentication is implemented by MMM through custom APIs, not Better Auth, Auth.js, Clerk or another hosted authentication framework. Use established libraries for password hashing, JWT signing/verification and OAuth protocol handling; do not implement cryptographic primitives ourselves.

### Organizer accounts

| Workflow | Design |
|---|---|
| Register | Validate unique email and password; store only a secure password hash |
| Verify email | Expiring, single-use link delivered through Resend; verify before wedding management |
| Password login | Verify credentials; issue signed JWT in a secure HTTP-only cookie |
| Google login | Direct OAuth authorization-code flow, server-side exchange and identity verification |
| Password recovery | Generic acknowledgement; expiring, single-use reset token via Resend |
| Logout | Clear cookies and invalidate the corresponding server-recognized login |
| Accept organizer invite | Resolve the invitation by verified email within seven days of issuance and revalidate at acceptance and reject a different active membership |

Use Argon2id for password hashing and store hashes of expiring verification/reset tokens. Verify Google issuer, audience, nonce, PKCE and verified email before linking an existing password account. Google-only users may set a password through email recovery. Apply the account takeover safeguards in [API Design §2.1](API-DESIGN.md#21-implemented-behavior-v01-december-2026).

JWT is the chosen authentication mechanism. Recommended baseline: secure, HTTP-only, SameSite cookies over HTTPS; short-lived signed tokens with minimal identity claims, validated for signature, issuer, audience and expiry. Maintain a minimal server-side revocation mechanism (e.g., a login identifier/version checked in MongoDB) so logout, password reset or account revocation can invalidate existing tokens. This does not require a separate session service. Decide token lifetime and renewal during V0.1; avoid unnecessary access/refresh complexity. Cookie-authenticated mutations require CSRF protection, including origin checks and appropriate CSRF tokens. Do not store authentication secrets in local storage.

### Role and resource authorization

| Capability | Admin | Manager | Guest |
|---|:---:|:---:|:---:|
| Organizer dashboard and everyday planning | Yes | Yes | No |
| Wedding settings, organizer management, website customization | Yes | No | No |
| Manage events, tasks, expenses, vendors, guests, invitations, gallery | Yes | Yes | No |
| View activity history | Yes | Yes | No |
| View guest content / respond / contribute photos | Organizer management access | Organizer management access | Only authorized, enabled capabilities |
| Download album as guest | Organizer access | Organizer access | Explicit organizer-approved guest permission |

The Master PRD permission matrix remains authoritative. For every protected organizer request, check current account status, wedding membership, role and target record ownership. Do not trust a client-supplied wedding ID or stale JWT role. Enforce equal-admin ownership safeguards; removal of an organizer must prevent subsequent access even with an unexpired JWT. Any admin may logically remove wedding after confirmation; manager cannot. Keep equal-partner membership-removal safeguards separate.

The account service lists invitations by verified email, including for current members. Create, accept, leave and logical removal each commit independently within one wedding. Leave rechecks the caller’s membership and remaining admins under the wedding’s membership guard. Removal releases all memberships in that wedding. Each operation records its own activity. No transaction spans weddings. Returning to an invitation after departure is navigation only. Acceptance revalidates the invitation and current membership without restoring a previous wedding on failure.

### Account-free guest access

```mermaid
sequenceDiagram
    participant G as Guest browser
    participant A as Next.js server
    participant D as MongoDB Atlas
    G->>A: Open /invite/:token
    A->>D: Validate invitation, wedding and current assignments
    D-->>A: Valid scope or denial
    A-->>G: Set guest access cookie and redirect to clean wedding URL
    G->>A: Request page, RSVP or media access
    A->>D: Recheck current invitation and requested resource scope
    A-->>G: Authorized content only, or generic denial
```

Guest access is separate from organizer JWT authentication. Use cryptographically random, opaque, revocable invitation tokens, stored securely (hash for verification; if retaining a reusable token for organizer sharing, protect its recoverable value at rest and restrict access). The guest access cookie/session must be separate from organizer login and scoped to the correct wedding and invitation. Support guests attending multiple weddings in the same browser without mixing their permissions. The exact session lifetime and token reissue policy are D-12 decisions.

Require active wedding and published website for every guest website request and share/reminder action, even if a session already exists. An invitation is a bearer capability, not proof of recipient identity. Forwarding a valid link gives the recipient the same permissions and RSVP record. Opening a link, including by an email scanner, must not consume it, change RSVP or record acceptance. Revocation or event-assignment changes apply on subsequent protected requests, including existing guest sessions. Independent album QR is a separate narrow view/upload capability; it never grants a wedding invitation or download. Use a generic denial that does not reveal whether a private wedding or event exists. Do not reveal excluded events in totals, event tiles, metadata, error messages, client payloads, albums or livestream URLs.

## 7. Routing and wedding URLs

Use one domain with path-based routing. `makemymarriage.com` is an illustration, not a registered or confirmed domain.

| Example path | Purpose |
|---|---|
| `/`, `/login`, `/register` | Landing and authentication |
| `/verify-email`, `/forgot-password`, `/reset-password` | Account lifecycle |
| `/onboarding` | Verified account without membership can create, accept a matching invitation or wait on step one |
| `/account/settings` | Account-scoped incoming organizer invitations for admins and managers, separate from Wedding Settings |
| `/dashboard` | Organizer's own wedding overview |
| `/dashboard/events`, `/dashboard/events/:eventId` | Event management and event-specific tasks once V0.2 ships |
| `/dashboard/tasks`, `/dashboard/expenses` | Consolidated event-task view (no independent tasks) and expenses |
| `/dashboard/vendors`, `/dashboard/vendors/discover` | Vendor directory and discovery |
| `/dashboard/guests`, `/dashboard/invitations`, `/dashboard/rsvp` | Guest coordination |
| `/dashboard/website`, `/dashboard/gallery` | Website and memories management |
| `/dashboard/organizers`, `/dashboard/settings`, `/dashboard/activity` | Authorized administration and history |
| `/w/:slug` | Unified published wedding website and digital invitation |
| `/invite/:token` | Personalized guest entry point |
| `/upload/:token` | Shared album QR view/upload entry (D-08) |
| `/api/...` | Server APIs and provider callbacks |

These are routing conventions, not final endpoint contracts. No wedding selection or switching page is needed. The task view can aggregate and filter event tasks, but creation always starts from or selects a valid event; dashboard statistics use the same scoped task records. Logged-in organizers with membership go to their dashboard; others continue eligible onboarding or invitation acceptance.

### Personalized slug rules

Example: `https://makemymarriage.com/w/rahul-weds-priya-22feb2027`

Generate suggestions from couple names and wedding date, with available alternatives such as `rahul-and-priya-2027`, `rahul-priya-22022027` or `rahul-weds-priya-22feb2027-2`. Validate 3–60 lowercase ASCII letters, numbers and single separating hyphens. Normalize names for suggestions; provide a fallback/custom entry for regional-language names, reserved names or invalid input. Display names themselves may use Unicode. Allow a neutral custom slug for privacy.

Check availability in the UI but enforce global uniqueness in MongoDB, including concurrent claims. Lock the slug after first publishing **or issuing a guest invitation, whichever happens first**. Wedding date/name/theme changes must not change an existing shared URL. Do not reuse previously published or shared slugs after deletion; preserve only a minimal reservation record as necessary. No redirect-history manager, custom domains or subdomains for MVP.

An invitation such as `https://makemymarriage.com/invite/example-token` resolves to the internal wedding ID and current slug; it is not tied to the display names or theme. The slug identifies a wedding, but never authorizes access. A guessed slug, invalid token or unauthorized deep link returns a generic access message without names, dates, photos or other private data. Prevent indexing and public caching; do not rely on robots directives as an access control. Private previews use generic social metadata.

## 8. Guests, invitations and notifications

### Guest records and CSV import

Admins and managers add guests manually or import a **standard wedding guest CSV**. Each record has a primary name, allowed household headcount (default one if omitted), optional phone/email, optional side/group and explicit event assignments before an invitation is issued. Companion names and accounts are not required. New events do not automatically invite existing guests.

CSV import provides a template, preview, field mapping/validation, and potential duplicate warnings against both the file and existing wedding records. Normalize optional contact values; shared family numbers are not proof of duplication. Do not merge or overwrite automatically. Save only explicitly confirmed valid rows; cancellation saves nothing. Import never sends an invitation or grants guest access. No Google Contacts CSV compatibility, Google People API, phone contact picker or address-book synchronization.

### Email through Resend

Create one reusable server-side email service in V0.1, extended in V0.3. Use a verified application sender domain, reusable HTML templates and the Resend SDK. Each guest or family receives its own message and link. Never use a shared CC/BCC email to distribute personalized invitations.

| Email type | Delivery |
|---|---|
| Verification, recovery, organizer invite | Individual API request |
| Single guest invitation | Individual API request |
| Selected or bulk guest invitations, reminders | Resend Batch API |

The organizer selects eligible recipients, previews the action and explicitly submits. The server validates current role, email, guest assignment and reminder eligibility; requires published website, constructs separate messages; and processes bounded batches. The previously discussed provider maximum is 100 messages per batch, with free-tier limits of 100/day and 3,000/month; verify these values before implementation and make limits configurable. For example, a 250-recipient send can be split into 100, 100 and 50 only if sufficient quota is available. Reserve capacity for account security emails; all weddings share provider quotas.

Persist per-recipient attempts and outcomes in MongoDB. Use stable operation identifiers, application-level duplicate checks and provider idempotency keys for safe retry. Provider acceptance means sent/submitted, not delivered; use signature-verified, idempotently processed Resend webhooks to update delivery/bounce/failure status. Handle uncertain responses without blindly resending. When quotas are exhausted, leave unsent invitations pending for a later manual action. Manual retry targets failed or pending recipients, not confirmed successes.

No message queue, scheduler or dedicated background worker is required. Bound each request to a manageable batch and persist progress so an organizer can continue manually if needed. No promise of automatic next-day delivery. Email contains the guest-specific link rather than unrestricted file attachments; there are no separate card assets. Only disclose content appropriate for the guest's event assignments.

### WhatsApp and copy link

Use a prefilled WhatsApp share URL, e.g. `https://wa.me/?text=<encoded-message>`, with the selected guest's personalized invitation link. WhatsApp handles recipient selection and the organizer completes sending manually. A stored phone number is not required. Also offer copy link. No contact permissions, WhatsApp Business API, automatic sending or verified delivery claim. Warn that forwarding the same link to unrelated recipients shares the same access and RSVP record. Email delivery status, manual sharing and RSVP are distinct concepts.

### RSVP and notifications

Wedding-level RSVP is enabled by default and admin-controlled. Disable hides form and blocks new submissions/RSVP reminders while preserving responses privately. Each invited active event has a simple response and count within allowed headcount. Event reminders independent; decline/nonresponse does not revoke guest access.

Use MongoDB-backed in-app organizer notifications with unread state. Fetch on page load or lightweight refresh; no WebSocket or push service. Create relevant notifications for task assignments, RSVP responses, joins and important event updates once the notification module is introduced. Event and RSVP email reminders are manually triggered, scoped to eligible guests. No SMS or automated WhatsApp reminders.

## 9. Media architecture

Use private Amazon S3 buckets for wedding covers, event images, website images and gallery photos. MongoDB stores metadata such as wedding/album association, object key, type, size, status and ownership, not binary media. Use AWS SDK with least-privilege IAM roles or credentials as appropriate to hosting.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Next.js server
    participant S as Private S3
    participant D as MongoDB
    B->>A: Request upload authorization
    A->>A: Check caller, album scope and configured limits
    A-->>B: Short-lived presigned upload grant
    B->>S: Upload directly to the assigned object key
    B->>A: Confirm upload
    A->>S: Verify object and actual content
    A->>A: Recheck authorization and media policy
    A->>D: Save/finalize authorized metadata
    A-->>B: Success or safe failure
```

Use unique server-assigned object keys, short-lived presigned URLs and private-by-default S3 settings with Block Public Access enabled. Restrict uploads to the intended object, permitted size and media type where possible; verify actual content and size before publication rather than trusting the browser's MIME type. Unverified uploads remain inaccessible; reject invalid files and handle cleanup of abandoned uploads with a simple storage lifecycle/maintenance policy. Limit upload size, batch count, storage and concurrent activity; gallery limits and original retention follow D-09. For event covers, validate JPEG/PNG input up to 5 MB and produce private WebP within 1600 × 900 px and 1 MB, preserving aspect ratio. Attach only verified output. After a successful swap or removal, reclaim unreferenced objects and retry failed cleanup. Keep the old cover on failure. Choose the compression library and algorithm during implementation.

Every gallery, thumbnail, original and archive request requires current authorization before issuing temporary read access. **A presigned URL already issued is a temporary bearer grant and may remain usable until expiry.** Use very short lifetimes; where the PRD requires immediate revocation even for previously saved direct URLs, serve those resources through an authorization-checked endpoint instead of exposing a reusable signed read URL. Previously downloaded files cannot be recalled. No publicly cacheable private assets.

V0.5 creates one default album per event, with idempotent backfill and custom albums. Enabled shared album QR grants any holder view/upload of that album only. Normal website access remains event-scoped; organizer or explicitly approved guest with matching album scope may download, not QR-only visitor. Verify on completion, immediately display verified photos, allow moderation/removal. Recheck scope after upload; archived events/removed weddings revoke links. No video uploads or public S3 URLs.

## 10. External integrations

| Integration | How it fits the architecture | Release |
|---|---|---|
| MongoDB Atlas | Server-only managed database connection | V0.1 |
| Google OAuth | Direct organizer identity integration, separate OAuth configuration | V0.1 |
| Resend | Verification, password recovery and organizer invitations | V0.1 |
| S3 | Private wedding/event covers | V0.1 |
| Google Places API (New) | Server-side vendor search by location/category | V0.2 |
| Resend batch/webhooks, WhatsApp | Guest invitations, reminders and delivery tracking | V0.3 |
| S3 extension | Website images (no separate card assets) | V0.3/V0.4 |
| YouTube | Event-specific embed | V0.4 |
| S3 gallery extension | Album upload, moderation and downloads | V0.5 |

Google OAuth and Places may use the same Google Cloud project but require separate credentials and restrictions. OAuth does not request address-book access. For Places, use explicit search requests, bounded results, required attribution and provider-permitted field retention; retain place IDs and organizer-entered vendor details where permitted. Manual vendor management remains available if discovery is down. Recheck provider terms, API limits and costs before integration.

For YouTube, accept supported video/live URLs, extract the allowed identifier and construct the embed rather than accepting arbitrary HTML/iframes. Only authorized event guests see the player or link. If embedding fails, display a neutral fallback. MMM cannot prevent an externally accessible YouTube URL from being forwarded or enforce YouTube's own visibility settings; organizers must choose appropriate visibility. No self-hosted streaming.

## 11. Security and reliability

| Concern | Baseline |
|---|---|
| Account security | Strong password hashing, verified identity, expiring tokens, generic recovery responses, rate limits |
| Authorization | Current membership/role and wedding ownership checks on every protected operation; explicit guest event/album scope |
| Web security | HTTPS, CSRF protection, safe rendering, restricted redirects and embeds, sensible security headers |
| Private data | No shared/public caching, no private social previews, no indexing; return minimal authorized payloads |
| Secrets | Server-only environment configuration; no secrets in Git, browser bundles, logs or activity descriptions |
| Abuse and cost control | Bound email/vendor requests, CSV imports and media uploads; rate-limit sensitive routes without requiring Redis |
| External requests | Verified webhooks, bounded retries, appropriate timeouts and graceful failure states |
| Auditability | Read-only, wedding-scoped history of meaningful actions from V0.1 |
| Recovery | Separate environments; establish backup/restore and retention procedures before real data is stored |

Use deployment-appropriate rate limiting; if the runtime scales across processes, enforce relevant shared limits with an atomic MongoDB mechanism or managed infrastructure rather than relying only on process memory. Avoid logging raw JWTs, invitation/reset tokens, presigned URLs or unnecessary personal details. Remove sensitive URL tokens from the address bar after validation and apply a restrictive referrer policy to prevent third-party leakage. Keep private pages dynamic and explicitly non-cacheable across users. Verify every data access path, including direct API requests and files, not just frontend controls.

For reliability, report actionable errors, avoid duplicate writes and false success, and keep manual planning usable when integrations are unavailable. Measure representative mobile responsiveness and large-list behavior during release testing; no unvalidated performance or scalability targets. Preserve accessibility through labeled controls, keyboard navigation, readable contrast and useful loading/error states. Follow Master PRD NFR-01–09.

## 12. Project structure

A feature-based structure makes the code easier to navigate without splitting it into applications.

```text
make-my-marriage/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (organizer)/
│   │   ├── (guest)/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   └── shared/
│   ├── features/
│   │   ├── auth/
│   │   ├── wedding/
│   │   ├── organizers/
│   │   ├── events/
│   │   ├── dashboard/
│   │   ├── tasks/            # V0.2 onward
│   │   ├── expenses/
│   │   ├── vendors/
│   │   ├── activity/
│   │   ├── guests/           # V0.3 onward
│   │   ├── invitations/
│   │   ├── rsvp/
│   │   ├── notifications/
│   │   ├── website/          # V0.4 onward
│   │   └── gallery/          # V0.5 onward
│   ├── context/
│   ├── lib/
│   │   ├── database/
│   │   ├── auth/
│   │   ├── email/
│   │   ├── storage/
│   │   └── integrations/
│   └── types/
├── public/
├── tests/
├── docs/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

This is illustrative. Route groups organize layouts without becoming URL segments. Create modules and integration utilities as they become necessary. Keep feature-specific schemas, validation, services and UI close to their feature; put only genuinely shared code in common folders. Keep documentation in Git and use stable PRD requirement/acceptance IDs when reviewing AI-assisted changes.

## 13. Deployment and environments

Deploy the single Next.js application on AWS. Exact hosting service is intentionally deferred: managed Amplify Hosting or a self-managed EC2 deployment are candidates, not decisions. Confirm supported Next.js features, Node version, OAuth callback routing, Atlas connectivity, direct uploads and execution limits before selecting. Do not commit to a service merely because it offers a free tier.

| Environment | Purpose |
|---|---|
| Development | Local Next.js execution with dedicated Atlas development database |
| Test | Isolated test database and test integration configuration |
| Production | AWS-hosted Next.js, separate Atlas production database and S3 configuration |

Initially, development/test may share a cluster with separate databases and restricted credentials; production should be isolated appropriately before real wedding data is stored. Configure Atlas network access and restricted database users; avoid an unrestricted network rule as the production default. MongoDB Compass connects with authorized credentials, separately from the application.

Use `.env.example` for variable names only (e.g., `MONGODB_URI`, `MONGODB_DB`, JWT signing configuration, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_PLACES_API_KEY`, `RESEND_API_KEY`, `S3_BUCKET`, `AWS_REGION`, `APP_BASE_URL`). Never commit real values or expose private variables as `NEXT_PUBLIC_*`. Configure deployment-specific credentials through AWS-supported secret/environment mechanisms and IAM. Set up HTTPS, sender-domain verification, OAuth redirect URIs, webhook signature secret, and S3 access/CORS restrictions before production.

Use GitHub as source control with automated checks for builds, lint/type checking and tests. AWS IAM is required for least-privilege access; CloudWatch or equivalent logs and AWS Budgets alerts are recommended. Route 53/CloudFront only if needed; never publicly cache private content. Monitor Atlas, AWS, S3 transfer/storage, Resend and Places usage. Free tiers are a preference, not a guarantee of zero costs; verify current quotas and terms and configure cost controls before enabling production traffic.

## 14. Testing strategy

| Test type | Tool and focus |
|---|---|
| Unit | Vitest: validation, slug generation, authorization rules, amounts, headcounts |
| Integration | Vitest: API/service behavior, Mongoose writes, uniqueness, token revocation, mocked external integrations |
| End-to-end | Playwright: registration/login, onboarding, planning, guest invitations, RSVP, website and gallery flows |
| Manual | Responsive mobile/desktop UI, real email/OAuth/S3 smoke checks in an isolated environment |

Test against the release PRD acceptance criteria, including negative cases. Use two independent test weddings and two organizers with different roles, plus guests with different event assignments. Key security scenarios: attempt to create/join a second wedding, cross-wedding access, manager-only/admin-only boundaries, revoked guest links, removed event assignment, guessed slug, private media and unauthorized direct requests. Also verify missing/foreign/inactive events, starter checklist uniqueness per event, task creation versus event archival races, task totals and retained historical assignee behavior; verify duplicate sends, CSV cancellation/duplicates, webhook replay, financial and attendance integrity, upload interruption and quota exhaustion. Use mocks for routine provider tests so they do not send real invitations or consume unnecessary credits.

No arbitrary 100% coverage target; all mandatory acceptance criteria and applicable regression/security checks must pass. Record known limitations and fix release-blocking defects before moving to the next milestone.

## 15. Incremental release plan

The 16 distinct functional areas include the unified invitation/website feature across V0.3 and V0.4; V1.0 is stabilization, not another feature phase.

| Release | Functional areas | Architecture delivered |
|---|---|---|
| V0.1 — Platform Foundation | Authentication, wedding management, organizers, dashboard, events (5) | Next.js setup, Atlas/Mongoose, custom JWT/OAuth, verified email, role checks, S3 covers, basic activity capture |
| V0.2 — Planning & Finances | Event-specific tasks, expense tracker/budget, vendor directory, vendor discovery, activity history (5) | Planning services, exact totals, Places adapter, activity UI |
| V0.3 — Guests & Invitations | Guests, unified wedding website & digital invitations, RSVP, notifications (4) | Standard CSV, scoped guest access, slug reservation, default theme/publish, Resend batches/webhooks, manual WhatsApp |
| V0.4 — Digital Wedding Experience | Website theme/customization extension + event livestreams (1 new area) | Theme-independent guest data, same publish gate and links, scoped embeds |
| V0.5 — Wedding Memories | Gallery and albums (1) | Scoped albums, S3 photo upload/download, QR capability, moderation and quotas |
| V1.0 — Complete MVP | All 16 areas | Integration/regression testing, security review, pilot and production readiness |

The foundation must anticipate wedding and event scoping, but do not implement later collections or screens early. V0.3 has its own default theme and mandatory publish gate before guest sharing; V0.4 extends the same site; V0.5 media uses the same guest permissions. Activity recording starts in V0.1 even though its UI is delivered in V0.2. The dashboard expands with each feature set.

## 16. Architectural non-goals

Do not add complexity that the agreed MVP does not require:

- Microservices, separate Express backend, multi-app monorepo, Kubernetes or orchestration infrastructure.
- Redis, Kafka, RabbitMQ, SQS, BullMQ, dedicated background workers, scheduled email delivery or automated retry queues.
- Redux, Zustand, GraphQL, WebSockets, Elasticsearch or real-time collaboration infrastructure.
- External authentication frameworks, guest registration, multi-wedding management for one organizer, custom domains or subdomains.
- Google Contacts import, specialized contact-export CSV formats, phone contacts, contact synchronization, automated WhatsApp or SMS/push services.
- Payment gateways, marketplace, AI, advanced accounting or payer tracking, video uploads or custom streaming infrastructure.

These are exclusions, not commitments to build them after V1.0. Reconsider only when real product requirements justify them.

### Approved business rules — December 2026

These rules supersede earlier recommendations. They apply across the product; technical implementation details below are design choices, not new product features.

- **Event removal:** archive/soft-delete the event, never hard-delete it. Any number of linked tasks (including completed tasks) may remain attached. Keep all task, expense, vendor, RSVP, photo and activity records; exclude archived events and their tasks from active planning, guest schedules and reminders. Keep recorded expenses in wedding totals. Organizers can inspect retained history. No new tasks or other active event mutations on an archived event. Recheck the event state at write time to avoid concurrent archive/write races. No automatic restoration or new archive-management feature is required.
- **Task transfer and assignment:** every task has exactly one event; no move/copy feature in the MVP. Recreate manually in another active event if needed. When an assignee leaves, retain the historical assignee reference/name, revoke their access and allow remaining organizers to update task status or explicitly reassign to a current member. Do not automatically clear the assignee or change status/deadline. New assignments require current membership.
- **Wedding removal:** any current admin may delete the wedding after explicit confirmation; managers cannot. No partner co-approval or waiting period. Use a non-destructive logical removal as the MVP implementation choice (blocks all organizer/guest/QR access and future sends; retain underlying records); release all current memberships and retain historical references. Removed data is inaccessible and cannot be restored through the application. Permanent purge policy remains open. No change to the existing equal-partner membership-removal safeguard or last-admin rule.
- **Dates:** event end date/time is optional; if specified, validate it is after start, with no same-day or maximum-duration restriction. Existing event dates and task deadlines do not automatically change when the wedding or event date changes.
- **RSVP:** enabled by default, admin may disable; one simple response and allowed headcount per invited active event. Disabling blocks submissions and RSVP reminders but preserves prior responses privately; event reminders are independent. Archive removes the event from active RSVP totals, not history. Decline/nonresponse does not revoke invitations.
- **Unified wedding website & digital invitations:** V0.3 ships one publishable personalized site with a default theme; V0.4 extends the same feature with theme choices/customization and livestreams. No separate invitation card feature, image/PDF card uploads, card designer, or generated card downloads. Admin publishes before sending/sharing; unpublished/draft site denies all guest access including RSVP and media via website; organizer preview remains private. Existing valid links resume on republication; event data is live, published presentation is separate. Sharing still uses individual guest links, email, WhatsApp and copy. A guessed slug does not authorize access.
- **Gallery:** anyone holding an enabled, explicitly shared album QR/link may view verified photos and upload to that album without an account or invitation. This is an intentional narrow exception to invitation-based photo visibility, not a public directory, event schedule or wedding-wide access. Normal guest website access remains event-scoped. Warn organizers that sharing a QR grants album viewing to holders, including forwarded recipients; keep other albums, unrelated event details, guest lists and organizer tools private. Admins/managers may download; guests need explicit organizer approval tied to a valid guest identity/link and album scope. QR alone never grants the app's download feature. Viewing cannot prevent screenshots or saving image data. Verify files immediately on completion, show successful verified uploads without a manual approval queue; organizers may hide/remove unsuitable photos. Archived events/albums or removed weddings revoke QR access and stop new uploads. For consistency, this design treats unpublished wedding sites as unavailable and independent album QR links as a separately controlled channel (not an unpublished website bypass). Confirm whether unpublishing should also suspend independent QR links before launch. Exact storage limits and grant UX remain open.


## 17. Open decisions and next steps

The architecture direction is approved; the following implementation choices and remaining PRD decisions still need confirmation at their relevant milestones. Do not let AI-generated implementation silently decide them.

| Decision | Resolve before |
|---|---|
| Remaining wedding retention and timezone UI details | V0.1 |
| Exact framework versions | V0.1 setup |
| Expense/guest CSV export (D-02), Places quotas/terms (D-06) | V0.2/V0.3 |
| Standard CSV format, reminder eligibility (D-04), guest token lifecycle (D-12), email/notification details (D-14) | V0.3 |
| Final themes and customization details (D-10); published-only access confirmed | V0.4 |
| Media formats/size/compression/quotas (D-09), grant UI, QR access during site unpublish and permanent media retention | V0.5 |
| Exact AWS hosting, domain, environment isolation, backups and service plan limits | Before real deployment |

Manual reminders, verification, standard CSV, WhatsApp manual selection, Places, confirmed archive and RSVP/gallery/site decisions are baseline. Only remaining implementation details above are open.

**Next step:** Review this architecture as the shared baseline, then prepare detailed database design and API specifications only when requested. Start with V0.1 foundation and extend them incrementally. No database schema, endpoint contracts, codebase or deployment resources are created by this document.

### Source alignment

Reviewed latest available PRDs and prior architecture; this revision aligns all eight updated documents with the user’s December business review. Old Experience/Memories copies were renumbered to match V0.4/V0.5.

### Historical revisions (superseded where inconsistent)
**Revision 1.1:** Event-specific task scope, task routes, lifecycle/concurrency safeguards and regression checks. No change to the technology stack, deployment architecture or other modules.

**Revision 1.2:** Applied approved December business decisions, including event archival, retained history, unified invitation website, RSVP and album access where relevant. Existing requirements and acceptance identifiers retained; INV/WEB now one feature.

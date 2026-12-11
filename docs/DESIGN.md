# Make My Marriage — Design Guidelines

| Field | Value |
|---|---|
| Product | Make My Marriage (MMM) |
| Revision | 1.0 |
| Status | Approved creative direction; detailed interface designs pending |
| Scope | Shared brand identity and design principles, with initial landing page guidance |
| Product reference | MASTER-PRD.md, SYSTEM-ARCHITECTURE.md, API-DESIGN.md |

## 1. Product identity

Make My Marriage is a private, collaborative wedding management application for Indian couples, parents and families. It brings the wedding journey into one organized workspace: plan, invite, celebrate and remember. The organizer dashboard is distinct from the guest-facing, personalized wedding website, which itself is the digital invitation. This is not a matchmaking website, wedding agency or vendor marketplace.

The public landing page introduces MMM to prospective organizers. It is not the organizer dashboard or a public directory of weddings. Registered organizers sign in and enter their own wedding workspace or onboarding; guests access the published personalized wedding experience through their invitation links, without registering.

## 2. Approved creative direction

- **Brand aesthetic:** Contemporary Romantic Luxury.
- **Design language:** Editorial + SaaS hybrid, combining luxury hospitality and premium lifestyle SaaS. Conceptual emphasis: 40% hospitality warmth, 60% product clarity; not a literal composition formula.
- **Personality:** Calm, sophisticated, warm, approachable, elegant, modern, premium and minimal.
- **Appearance:** Light and warm, restrained romance, generous whitespace and purposeful details.
- **Visual storytelling:** Product-first previews, minimal photography, authentic Indian wedding context without relying on stereotypical decorations.
- **Voice:** Emotional + product hybrid. Expressive headlines with concrete descriptions of what the product does. Keep content short, plain and meaningful.

Design for couples and family members of different ages and levels of digital confidence. Luxury must never compromise readability or ease of use.

## 3. Brand colours — Contemporary Rosé

| Token | Colour | Hex | Role |
|---|---|---|---|
| background | Soft white | `#FCFAF8` | Primary page background |
| primary | Rosewood | `#794457` | Primary actions, brand accents, selected headlines |
| accent | Blush | `#EBD8DB` | Subtle highlights, selected backgrounds |
| neutral | Warm stone | `#DED5CD` | Neutral accents, decorative dividers, quiet surfaces |
| foreground | Charcoal | `#302D2E` | Primary text |
| section-warm | Light warm stone | `#F2EDE8` | Alternate section surface |
| section-blush | Soft blush | `#F5EAED` | Occasional alternate section surface |
| surface | White | `#FFFFFF` | Product surfaces, cards and floating navigation |

Use soft white and warm neutral surfaces for most of the composition. Use rosewood selectively, not as a dominant page background; blush should be an accent. The approximate creative proportions are 70% soft white, 15% warm neutrals, 10% rosewood, 5% blush, excluding text and imagery. These are guidance, not a strict quota.

Use charcoal or another verified dark neutral for readable copy; use white on solid rosewood primary buttons. Do not use blush as body text or rely on low-contrast stone borders as the sole means of identifying interactive controls. Use conventional semantic colours for success, warning and error, with text/icon cues as well as colour. Detailed semantic tokens, muted text, hover, focus and disabled colours must be tested and finalized during implementation rather than assumed accessible.

Light mode only for the initial public landing page. Future app themes and guest wedding website themes are separate design decisions.

## 4. Typography

| Typeface | Usage |
|---|---|
| Cormorant Garamond | Landing hero and editorial section headings, expressive brand statements |
| Cormorant Garamond Italic | Selective emphasis; avoid italicizing every heading |
| Manrope | Body copy, navigation, buttons, labels, forms, tables, statistics and organizer dashboard |

Load the actual font families. Suggested implementation defaults: display weights 500–600, body 400–500, UI labels 500–600, with stronger weight where necessary for legibility. Use fluid sizing, comfortable line heights and restrained tracking. Avoid ultra-thin display lettering, ornamental scripts, condensed small labels and lengthy all-caps copy. Keep functional text comfortably readable on mobile (body text around 16px or larger as a starting point). Use a clear heading hierarchy; exact type scale remains open until design review.

## 5. Logo — Connected M

**Approved concept, not a finished asset.** The design tool should originate a custom abstract symbol inspired by three interconnected M's, communicating connection, unity, togetherness and collaboration. Explore smoothly connected arches, refined geometric curves, intentional negative space and balanced proportions. Keep it simple, memorable and distinctive; avoid a generic hospitality/property logo. Pair the symbol with a refined lowercase `make my marriage` wordmark, informed by Cormorant Garamond's editorial character. Preserve the full brand name in visible branding and accessible labels.

Primary lockup: horizontal symbol and wordmark. Secondary: stacked lockup. Standalone mark: app icon and favicon. Use rosewood/charcoal on light backgrounds, plus monochrome and inverted versions. Ensure the mark is legible at favicon size (16–32px) and in navigation. Prefer scalable SVG assets for implementation; a generated concept is not a verified production vector or a trademark clearance. No hearts, rings, crowns, floral wreaths, bride/groom silhouettes or decorative calligraphy. The tool may refine the geometry; do not copy a fixed sketch or existing brand.

## 6. Shared UI language

- Spacious editorial composition, clear alignment, intentional whitespace and clean geometric components.
- Primary buttons: solid rosewood, readable white text, moderate corners; secondary actions: understated outline or text link. Clear hover, focus, pressed and disabled states.
- Cards: fine borders, restrained shadows and approximately 8–12px corner radii. Avoid excessive pills, ornamental frames or a wall of generic feature cards.
- Navigation: refined floating rectangular bar (roughly 12–16px radius), subtle border/shadow, no heavy glass effect. Sticky on the landing page, with a compact mobile menu. Preserve content space and keyboard access.
- Icons: consistent Lucide outline icons; never substitute an ambiguous icon for an essential label.
- Product previews: realistic, clean and meaningful; no fake functionality or invented statistics. Label illustrative data where needed. Use the selected brand palette for the organizer UI, while allowing independent guest themes.
- Imagery: sparse and purposeful. Avoid dominant stock wedding photography, decorative illustrations, gradients and visual clutter.
- Motion: subtle reveals and restrained feedback. Suggested 150–250ms micro-interactions and 400–600ms entrances. Respect reduced-motion preferences and avoid scroll hijacking, excessive parallax or continuous motion. Content must remain usable without animation.

## 7. Public landing page direction

Design the public root `/` as a moderate-length, visual-first editorial landing page. Use a refined floating navigation, centered editorial hero headline, a brief explanatory line and a primary call to action. Prefer `Start planning` (registration) and `Log in`; `Explore features` can be a secondary in-page action. Labels and copy may be refined by the design tool. Keep the hero focused on the product, not a full-bleed wedding photo.

The hero's key visual is the **two sides of MMM**: a dominant desktop organizer dashboard and a mobile personalized wedding website/digital invitation, slightly overlapping on wide screens. Present realistic illustrative Indian wedding data (names, events, INR, dates), not real private information. The guest preview is a single invitation website, not a separate uploaded invitation card. Do not suggest that guests must register. Preserve the product distinction in mobile compositions, using cropped, stacked or recomposed previews rather than a tiny desktop screenshot.

Use a natural story across the wedding journey: Plan → Invite → Celebrate → Remember. A prior high-level section sequence (brand introduction, planning, guest experience, memories, how it works, final CTA, footer) is a suggestion, not a mandatory section list. The design tool may merge, reorder or omit redundant blocks. Alternate soft white, light warm stone and occasional light blush surfaces. Use generous breathing room but avoid excessive scrolling.

Keep copy content-light: short expressive headings, one or two sentences of supporting copy, concise capability labels, and meaningful product visuals. Prefer a few well-composed product moments to an exhaustive feature grid. Do not invent marketing claims, testimonials, usage counts, trust badges or pricing. No aggressive promotions, chatbot widget, subscription plans or unnecessary FAQ/blog sections. Do not publish placeholder legal text or link to nonexistent pages.

### Product vocabulary (context, not mandatory page copy)

- **Plan:** shared wedding workspace, events and ceremonies, event-specific tasks, optional overall budget, expense tracking (overspending is allowed), vendors, family collaboration.
- **Invite:** guest management, personalized invitations, private published wedding website, event-specific guest access, RSVP per event, WhatsApp and email sharing.
- **Celebrate and remember:** authorized event livestreams, galleries, QR photo sharing, preserved wedding memories.
- **Brand:** togetherness, meaningful moments, peace of mind, thoughtful organization, celebrate fully, plan beautifully.

This is a design for the complete MVP. Treat previews and sample values as illustrative; for the live site, only advertise released capabilities or explicitly identify upcoming functionality. V0.1 is foundation (accounts, wedding setup, organizers, dashboard, events); V0.2 planning/finances; V0.3 guests, published invitation website and RSVP; V0.4 additional website themes/livestreams; V0.5 gallery. V1.0 is the complete stable MVP. Do not add AI, payments, matchmaking, professional planning services or unapproved features.

## 8. Responsive design and accessibility

Target WCAG 2.2 AA. Review actual designs and implementation, not only static desktop screenshots. Include these viewport widths as test cases, not fixed breakpoint mandates:

| Viewport | Review width |
|---|---|
| Small mobile | 320–360px |
| Standard / large mobile | 390px / 430px |
| Tablet | 768px |
| Laptop | 1024–1280px |
| Desktop / large desktop | 1440px / 1920px |

Use fluid containers and typography, mobile-appropriate spacing and intentional layout changes. No accidental horizontal overflow, clipping, tiny labels or inaccessible hover-only content. Keep the primary CTA easy to reach without obstructing content. Simplify the mobile navigation, support keyboard operation and clear menu focus behavior; a sticky header must not obscure content or focused elements. Prefer 44px touch targets where practical, while meeting WCAG target-size requirements. Ensure readable line lengths and reflow at zoom. Provide descriptive accessible names, meaningful alt text for informative images, semantic headings and visible focus. Meet contrast requirements (4.5:1 for normal text, 3:1 for large text, and applicable non-text controls); check all actual foreground/background combinations and interaction states. Honour reduced motion. Optimize previews and fonts to avoid slow loading and layout shifts.

## 9. Future product screens

Carry the shared brand tokens, Manrope functional typography, Lucide icons, clear states and accessibility conventions into authentication, onboarding and organizer dashboard. Use the same design principles in guest experiences, with guest theme flexibility. The organizer interface should prioritize efficient tasks, readable data, clarity and predictable actions over decorative editorial layouts. Avoid forcing landing-page typography and whitespace into dense forms or tables. The following V0.1 flows are approved. Remaining dashboard layouts and guest themes follow their release PRDs.

### Onboarding and invitations

Keep the four creation steps. On step one, place **Join a wedding** above the creation fields and highlight invitations matching the verified email. Offer a way to wait if none are pending. Existing members land on the dashboard. Both roles reach **Account Settings → Join another wedding** from the profile menu, independently of Wedding Settings.

Reuse invitation review from email, onboarding or Account Settings. Show the invited wedding and assigned role. Validate the invite before guiding an existing member to **Leave wedding** or to **Remove wedding** for an Admin who cannot leave. For the only Admin with Managers, explain both choices: establish another Admin to preserve the wedding, or separately confirm removal for everyone. Show the current member count and affected record counts before removal. Show existing membership when the invite is for the current wedding.

Confirm departure on its own screen or dialog. Leaving ends only the caller’s access. Removal ends access for everyone and the data cannot be restored. With planning data, list affected records and require a separate destructive acknowledgement. After departure, return to the invitation when applicable and ask the user to confirm **Accept invitation** separately. If the invitation is unavailable or acceptance fails, show the account’s no-wedding state with options to wait or start eligible creation.

### Event schedule and details

Group illustrated cards by date in chronological order. Show the event name, time, venue when available, lifecycle label and an optional cover or bundled ceremony-specific illustration. Open a dedicated details page from each card. Create and edit share one form in a desktop drawer or mobile full-screen view. Provide labeled, keyboard-operable cover selection, preview, replacement and removal controls, with size/type guidance and announced validation errors.

For an event Ongoing for more than 24 hours, show a compact sticky completion reminder with **End event** and inline actions on desktop/tablet. Reflow actions on mobile without obscuring content or keyboard focus. Keep completion, reopening and archival distinct: End event confirms completion, Reopen returns a completed event to the schedule state determined by its start, and Archive explains read-only access and linked-record consequences before confirmation.

## 10. Design review and governance

Review generated concepts for brand consistency, logo distinction, instant product comprehension, concise copy, meaningful previews, mobile layout, contrast, keyboard accessibility, performance and fidelity to approved product capabilities. Refine actual issues through subsequent prompts; do not reopen the palette or fonts without a concrete problem. The selected logo requires final geometry, vector export and small-size checks; accessibility and responsive behavior require implementation testing. No generated design is automatically production-ready.

Approved creative decisions are captured here. Exact page copy, individual section layouts, detailed tokens and type scale, final logo artwork and future screen designs remain delegated or pending. Keep this document current as those decisions are accepted. The PRDs and API contracts remain authoritative for business behavior; design examples do not modify them.

# Make My Marriage engineering guide

- Use MongoDB Atlas Free (M0) and AWS Free Tier resources where available. Check quotas and expected usage before choosing infrastructure. Obtain approval before introducing paid services or provisioning cloud resources.

- Read the [Master PRD](docs/MASTER-PRD.md) and the release-specific PRD in `docs/` before implementing a feature. Start with [V0.1 Foundation](docs/PRD-V0.1-Foundation.md).
- Follow the [system architecture](docs/SYSTEM-ARCHITECTURE.md), [API contracts](docs/API-DESIGN.md), [database design](docs/DATABASE-DESIGN.md) and [design guidelines](docs/DESIGN.md). Raise open product decisions before implementing behavior that depends on them.
- Keep route entry points in `src/app`, feature code in `src/features` and shared UI in `src/components/ui`. Keep MongoDB and secrets on the server and enforce wedding and resource scope at protected server entry points and services.
- Follow the setup and validation commands in [README.md](README.md).

## Frontend code structure

Write modular, readable UI. Use `src/features/landing` as the reference layout.

```text
src/features/<feature>/
├── <feature>-page.tsx        # entry component: composes sections only
├── <feature>.module.css      # tokens and primitives shared across the feature
├── constants.ts              # shared ids, anchors and media queries
├── <content>.ts              # typed copy lists and sample data
├── components/               # pieces reused within the feature
└── <group>/                  # one folder per UI area, such as sections/ or previews/
    ├── <name>.tsx
    └── <name>.module.css
```

- Keep `src/app` route files thin. They export metadata and render one feature entry component.
- Put one component per file, named in kebab-case after the exported PascalCase component. Split a component when it mixes unrelated concerns or grows past roughly 150 lines. Keep folders one level deep inside a feature.
- Entry components compose sections. Do not write section markup inline in them.
- Turn repeated markup into a props-driven component instead of copying it.
- Keep lists of copy and sample data in typed `.ts` files, not inside JSX. Drive variations such as statuses and optional content from data fields, never from array positions like `index === 2`.
- Define each shared identifier once, such as element ids, anchors and breakpoints, in `constants.ts`. When CSS must repeat a value, add a comment on both sides naming the counterpart.
- Co-locate a CSS Module named after each component. Use the feature-level stylesheet only for tokens and primitives used by several components.
- Never style another component's internals from your stylesheet. Pass a `className` prop for placement, and avoid descendant and tag selectors that cross component boundaries.
- Use Tailwind utilities for one-off spacing and design tokens. When an arbitrary value repeats, add a variant to the shared primitive instead, such as a `Button` size.
- Combine classes with `cn()` from `@/lib/utils`, not template strings.
- Prefer explicit union props such as `intent="login"` over boolean flags that change several behaviors.
- Add `"use client"` only to the smallest component that needs state, effects or browser APIs. Keep static sections as server components.
- Put design-system primitives in `src/components/ui` and brand assets such as the logo in `src/components/brand`. Promote feature code to `src/components` only when a second feature needs it.
- For refactors that should not change the UI, verify with the e2e suite and a before-and-after screenshot comparison.

## Git workflow

- Keep `main` stable and ready for deployment.
- Use feature-based branches with lowercase, hyphenated names. Use one of these prefixes: `feat/`, `fix/`, `refactor/`, `chore/`, `docs/`, `test/`, `style/`, or `perf/`.
- Follow Conventional Commits for commit messages.
- Prefer small, meaningful changes within a feature branch. Keep related UI sections on the same branch.
- Run applicable validation checks before merging.
- Obtain explicit user approval before committing, pushing, merging, deleting branches, or modifying Git history.

## Commit conventions

Follow Conventional Commits using `<type>(<scope>): <description>`.

- Supported types are `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`, `perf`, `build`, `ci`, and `revert`.
- Use a meaningful feature or module scope such as `landing`, `auth`, `onboarding`, `dashboard`, `ui`, `db`, `api`, `deps`, or `config`.
- Write subjects in lowercase and use the imperative mood. Prefer subjects under 72 characters and omit the final period.
- Keep each commit focused on one logical change. Add a body when additional technical context is necessary.
- Suggest commit messages that describe the actual changes. Obtain explicit user approval before committing, pushing, or merging.

Example commit subject

```text
feat(landing): implement responsive hero section
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
